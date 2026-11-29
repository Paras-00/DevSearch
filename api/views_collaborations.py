import uuid
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.http import Http404
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiTypes

from projects.models import CollaborationOpportunity, CollaborationApplication
from .serializers import (
    CollaborationOpportunitySerializer,
    CollaborationOpportunityCreateSerializer,
    CollaborationApplicationSerializer,
)
from .pagination import StandardResultsSetPagination
from .consumers import push_ws_event


def _get_valid_uuid_or_404(model_cls, pk, queryset=None):
    try:
        uuid.UUID(str(pk))
    except ValueError:
        raise Http404("Invalid identifier.")
    target = queryset if queryset is not None else model_cls
    return get_object_or_404(target, pk=pk)


@extend_schema(
    summary="List or create collaboration opportunities",
    tags=["Collaborations"],
    description="Browse open collaboration positions or post a new opportunity.",
    request=CollaborationOpportunityCreateSerializer,
    responses={200: CollaborationOpportunitySerializer(many=True), 201: CollaborationOpportunitySerializer},
    parameters=[
        OpenApiParameter(name="role", type=str, description="Filter by role choice"),
        OpenApiParameter(name="status", type=str, description="Filter by status (open, in_progress, closed)"),
        OpenApiParameter(name="search", type=str, description="Search keyword in title, description, skills"),
    ]
)
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticatedOrReadOnly])
def opportunities_list_create(request):
    if request.method == 'GET':
        queryset = CollaborationOpportunity.objects.select_related('creator', 'project').all()

        role = request.query_params.get('role')
        if role:
            queryset = queryset.filter(role=role)

        opp_status = request.query_params.get('status')
        if opp_status:
            queryset = queryset.filter(status=opp_status)

        search = request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search) |
                Q(description__icontains=search) |
                Q(skills_required__icontains=search)
            )

        paginator = StandardResultsSetPagination()
        page = paginator.paginate_queryset(queryset, request)
        serializer = CollaborationOpportunitySerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

    elif request.method == 'POST':
        profile = getattr(request.user, 'profile', None)
        if not profile:
            return Response({'detail': 'User profile not found.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = CollaborationOpportunityCreateSerializer(data=request.data)
        if serializer.is_valid():
            opportunity = serializer.save(creator=profile)
            read_serializer = CollaborationOpportunitySerializer(opportunity, context={'request': request})
            return Response(read_serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@extend_schema(
    summary="Retrieve, update or delete a collaboration opportunity",
    tags=["Collaborations"],
    request=CollaborationOpportunityCreateSerializer,
    responses={200: CollaborationOpportunitySerializer, 204: OpenApiTypes.NONE},
)
@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticatedOrReadOnly])
def opportunity_detail(request, pk):
    opportunity = _get_valid_uuid_or_404(
        CollaborationOpportunity,
        pk,
        queryset=CollaborationOpportunity.objects.select_related('creator', 'project')
    )

    if request.method == 'GET':
        serializer = CollaborationOpportunitySerializer(opportunity, context={'request': request})
        return Response(serializer.data)

    profile = getattr(request.user, 'profile', None)
    if not profile or opportunity.creator != profile:
        return Response({'detail': 'Only the creator can edit or delete this opportunity.'},
                        status=status.HTTP_403_FORBIDDEN)

    if request.method == 'PATCH':
        serializer = CollaborationOpportunityCreateSerializer(opportunity, data=request.data, partial=True)
        if serializer.is_valid():
            updated_opp = serializer.save()
            return Response(CollaborationOpportunitySerializer(updated_opp, context={'request': request}).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    elif request.method == 'DELETE':
        opportunity.delete()
        return Response({'detail': 'Opportunity deleted successfully.'}, status=status.HTTP_204_NO_CONTENT)


@extend_schema(
    summary="Apply to a collaboration opportunity",
    tags=["Collaborations"],
    description="Submit an application with a pitch message to join a project.",
    request=OpenApiTypes.OBJECT,
    responses={201: CollaborationApplicationSerializer},
)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def apply_to_opportunity(request, pk):
    opportunity = _get_valid_uuid_or_404(CollaborationOpportunity, pk)
    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'detail': 'Profile not found.'}, status=status.HTTP_400_BAD_REQUEST)

    if opportunity.creator == profile:
        return Response({'detail': 'You cannot apply to your own collaboration opportunity.'},
                        status=status.HTTP_400_BAD_REQUEST)

    if opportunity.status != 'open':
        return Response({'detail': 'This collaboration opportunity is no longer open.'},
                        status=status.HTTP_400_BAD_REQUEST)

    if CollaborationApplication.objects.filter(opportunity=opportunity, applicant=profile).exists():
        return Response({'detail': 'You have already applied for this opportunity.'},
                        status=status.HTTP_400_BAD_REQUEST)

    message = request.data.get('message', '').strip()
    if not message:
        return Response({'message': ['Application message is required.']}, status=status.HTTP_400_BAD_REQUEST)

    application = CollaborationApplication.objects.create(
        opportunity=opportunity,
        applicant=profile,
        message=message,
        status='pending'
    )

    try:
        from users.models import Notification
        notif = Notification.objects.create(
            recipient=opportunity.creator,
            sender=profile,
            notification_type='application',
            title=f"New application for {opportunity.title}",
            description=f"{profile.name or profile.username} applied: {message[:100]}",
            link="/collaborations"
        )
        push_ws_event(str(opportunity.creator.id), 'notification', {'id': str(notif.id), 'title': notif.title})
    except Exception:
        pass

    serializer = CollaborationApplicationSerializer(application, context={'request': request})
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    summary="List applications for an opportunity (creator only)",
    tags=["Collaborations"],
    responses={200: CollaborationApplicationSerializer(many=True)},
)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def opportunity_applications(request, pk):
    opportunity = _get_valid_uuid_or_404(CollaborationOpportunity, pk)
    profile = getattr(request.user, 'profile', None)

    if not profile or opportunity.creator != profile:
        return Response({'detail': 'Only the creator can view applications.'},
                        status=status.HTTP_403_FORBIDDEN)

    applications = opportunity.applications.select_related('applicant', 'opportunity__creator').all()
    serializer = CollaborationApplicationSerializer(applications, many=True, context={'request': request})
    return Response(serializer.data)


@extend_schema(
    summary="Accept or decline an application",
    tags=["Collaborations"],
    request=OpenApiTypes.OBJECT,
    responses={200: CollaborationApplicationSerializer},
)
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def application_decision(request, application_id):
    application = _get_valid_uuid_or_404(
        CollaborationApplication,
        application_id,
        queryset=CollaborationApplication.objects.select_related('opportunity__creator', 'applicant')
    )
    profile = getattr(request.user, 'profile', None)

    if not profile or application.opportunity.creator != profile:
        return Response({'detail': 'Only the opportunity creator can update application status.'},
                        status=status.HTTP_403_FORBIDDEN)

    new_status = request.data.get('status')
    if new_status not in ['accepted', 'rejected', 'pending']:
        return Response({'status': ["Status must be 'accepted', 'rejected', or 'pending'."]},
                        status=status.HTTP_400_BAD_REQUEST)

    application.status = new_status
    application.save()

    try:
        from users.models import Notification
        notif = Notification.objects.create(
            recipient=application.applicant,
            sender=profile,
            notification_type='application_status',
            title=f"Application {new_status.title()}: {application.opportunity.title}",
            description=f"Your application was marked as {new_status} by {profile.name or profile.username}.",
            link="/collaborations"
        )
        push_ws_event(str(application.applicant.id), 'notification', {'id': str(notif.id), 'title': notif.title})
    except Exception:
        pass

    serializer = CollaborationApplicationSerializer(application, context={'request': request})
    return Response(serializer.data)


@extend_schema(
    summary="List current user's collaborations and applications",
    tags=["Collaborations"],
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_collaborations(request):
    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'detail': 'Profile not found.'}, status=status.HTTP_400_BAD_REQUEST)

    my_opportunities = CollaborationOpportunity.objects.filter(creator=profile).select_related('project', 'creator')
    my_applications = CollaborationApplication.objects.filter(applicant=profile).select_related('opportunity__creator', 'opportunity__project', 'applicant')

    return Response({
        'posted_opportunities': CollaborationOpportunitySerializer(my_opportunities, many=True, context={'request': request}).data,
        'submitted_applications': CollaborationApplicationSerializer(my_applications, many=True, context={'request': request}).data
    })
