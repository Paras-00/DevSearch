from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from django.db.models import Q
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiTypes

from .serializers import ProjectSerializer, VoteInputSerializer
from projects.models import Project, Review, Tag


@extend_schema(summary="List available API route endpoints", tags=["Core"], responses={200: OpenApiTypes.OBJECT})
@api_view(['GET'])
def getRoutes(request):
    routes = [
        {'GET': '/api/schema/', 'description': 'OpenAPI 3.0 Schema'},
        {'GET': '/api/docs/', 'description': 'Swagger UI Documentation'},
        {'GET': '/api/redoc/', 'description': 'ReDoc Documentation'},

        {'POST': '/api/users/token/', 'description': 'Obtain JWT token pair'},
        {'POST': '/api/users/token/refresh/', 'description': 'Refresh JWT access token'},

        {'POST': '/api/v1/auth/register/', 'description': 'Register developer account'},
        {'POST': '/api/v1/auth/verify-email/', 'description': 'Verify email address'},
        {'POST': '/api/v1/auth/password-reset/', 'description': 'Request password reset email'},
        {'POST': '/api/v1/auth/password-reset-confirm/', 'description': 'Confirm password reset'},

        {'GET/PATCH': '/api/v1/users/me/', 'description': 'Current developer profile'},
        {'GET': '/api/v1/users/profiles/', 'description': 'List & search developer profiles'},
        {'GET': '/api/v1/users/profiles/<pk>/', 'description': 'Developer profile details'},
        {'POST': '/api/v1/users/profiles/<pk>/follow/', 'description': 'Follow/unfollow developer'},
        {'GET/POST': '/api/v1/users/skills/', 'description': 'Manage skills'},
        {'GET/POST': '/api/v1/users/experiences/', 'description': 'Manage work experience'},
        {'GET/POST': '/api/v1/users/educations/', 'description': 'Manage education'},

        {'GET': '/api/v1/categories/', 'description': 'List project categories'},
        {'GET/POST': '/api/v1/projects/', 'description': 'List or create portfolio projects'},
        {'GET/PATCH/DELETE': '/api/v1/projects/<pk>/', 'description': 'Manage single project'},
        {'POST': '/api/v1/projects/<pk>/screenshots/', 'description': 'Upload project screenshots'},

        {'POST': '/api/v1/projects/<pk>/like/', 'description': 'Toggle like on project'},
        {'POST': '/api/v1/projects/<pk>/bookmark/', 'description': 'Toggle bookmark on project'},
        {'GET/POST': '/api/v1/projects/<pk>/comments/', 'description': 'List or post project comments'},
        {'GET': '/api/v1/feed/', 'description': 'Community activity feed'},
        {'GET': '/api/v1/search/', 'description': 'Unified global search'},
        {'GET': '/api/v1/users/profiles/<pk>/github/', 'description': 'GitHub repositories showcase'},

        {'GET/POST': '/api/v1/collaborations/', 'description': 'Collaboration opportunities hub'},
        {'POST': '/api/v1/collaborations/<pk>/apply/', 'description': 'Apply to collaboration opportunity'},
        {'GET/POST': '/api/v1/messages/', 'description': 'Direct developer messaging'},
        {'GET': '/api/v1/notifications/', 'description': 'Developer notifications'},
        {'GET': '/api/v1/analytics/me/', 'description': 'Developer analytics dashboard'},

        {'GET': '/api/projects/', 'description': 'Legacy projects endpoint'},
        {'GET': '/api/projects/<pk>/', 'description': 'Legacy project detail'},
        {'POST': '/api/projects/<pk>/vote/', 'description': 'Cast upvote or downvote'},
        {'DELETE': '/api/remove-tag/', 'description': 'Remove tag from project'},
    ]
    return Response(routes)


@extend_schema(
    summary="List all projects (Legacy)",
    tags=["Projects"],
    responses={200: ProjectSerializer(many=True)},
    parameters=[
        OpenApiParameter(name="search_query", description="Search projects by title, description, or owner", required=False, type=str)
    ],
)
@api_view(['GET'])
def getProjects(request):
    search_query = request.GET.get('search_query', '').strip()
    projects = (
        Project.objects.all()
        .select_related('owner', 'category')
        .prefetch_related('tags', 'screenshots', 'review_set__owner', 'likes', 'bookmarked_by')
    )

    if search_query:
        tags = Tag.objects.filter(name__icontains=search_query)
        projects = projects.filter(
            Q(title__icontains=search_query) |
            Q(description__icontains=search_query) |
            Q(owner__name__icontains=search_query) |
            Q(tags__in=tags)
        ).distinct()

    serializer = ProjectSerializer(projects, many=True, context={'request': request})
    return Response(serializer.data)


@extend_schema(summary="Retrieve project details (Legacy)", tags=["Projects"], responses={200: ProjectSerializer})
@api_view(['GET'])
def getProject(request, pk):
    project = get_object_or_404(
        Project.objects.select_related('owner', 'category')
        .prefetch_related('tags', 'screenshots', 'review_set__owner', 'likes', 'bookmarked_by'),
        id=pk,
    )
    serializer = ProjectSerializer(project, many=False, context={'request': request})
    return Response(serializer.data)


@extend_schema(
    summary="Cast vote on a project",
    tags=["Projects"],
    request=VoteInputSerializer,
    responses={200: ProjectSerializer},
)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def projectVote(request, pk):
    project = get_object_or_404(Project, id=pk)
    user = request.user.profile

    vote_serializer = VoteInputSerializer(data=request.data)
    vote_serializer.is_valid(raise_exception=True)

    review, _ = Review.objects.get_or_create(
        owner=user,
        project=project,
    )
    review.value = vote_serializer.validated_data['value']
    if vote_serializer.validated_data.get('body'):
        review.body = vote_serializer.validated_data['body']
    review.save()
    project.getVoteCount

    project = (
        Project.objects.select_related('owner', 'category')
        .prefetch_related('tags', 'screenshots', 'review_set__owner', 'likes', 'bookmarked_by')
        .get(id=pk)
    )
    serializer = ProjectSerializer(project, many=False, context={'request': request})
    return Response(serializer.data)


@extend_schema(summary="Remove tag from project", tags=["Projects"], responses={200: OpenApiTypes.OBJECT})
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def removeTag(request):
    tag_id = request.data.get('tag')
    project_id = request.data.get('project')

    project = get_object_or_404(Project, id=project_id)
    tag = get_object_or_404(Tag, id=tag_id)

    if project.owner != request.user.profile and not request.user.is_staff:
        return Response({'detail': 'Not authorized to modify this project.'}, status=status.HTTP_403_FORBIDDEN)

    project.tags.remove(tag)
    return Response({'message': 'Tag was deleted!'}, status=status.HTTP_200_OK)
