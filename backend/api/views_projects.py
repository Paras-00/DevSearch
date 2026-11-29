import json
import uuid
from django.db.models import Q, Count
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiTypes

from projects.models import Project, Tag, Category, ProjectScreenshot
from .permissions import IsNotSuspended
from .serializers import (
    ProjectSerializer,
    ProjectCreateUpdateSerializer,
    CategorySerializer,
    ProjectScreenshotSerializer,
)


def _extract_project_payload(request):
    """Normalize multipart FormData and JSON request data cleanly."""
    if hasattr(request.data, 'getlist'):
        data = {}
        for key in request.data.keys():
            if key == 'tag_names':
                raw_list = request.data.getlist('tag_names')
                parsed = []
                for item in raw_list:
                    item_str = str(item).strip()
                    if item_str.startswith('['):
                        try:
                            parsed.extend(json.loads(item_str))
                            continue
                        except json.JSONDecodeError:
                            pass
                    if ',' in item_str:
                        parsed.extend([t.strip() for t in item_str.split(',') if t.strip()])
                    elif item_str:
                        parsed.append(item_str)
                data['tag_names'] = parsed
            else:
                data[key] = request.data.get(key)
        return data
    return request.data


@extend_schema(summary="List all project categories", tags=["Projects"], responses={200: CategorySerializer(many=True)})
@api_view(['GET'])
def categories_list(request):
    categories = Category.objects.all()
    serializer = CategorySerializer(categories, many=True)
    return Response(serializer.data)


@extend_schema(
    summary="List projects or publish a new portfolio project",
    tags=["Projects"],
    request=ProjectCreateUpdateSerializer,
    responses={200: ProjectSerializer(many=True), 201: ProjectSerializer},
    parameters=[
        OpenApiParameter(name="search", description="Search title, description, tags, or owner", required=False, type=str),
        OpenApiParameter(name="category", description="Filter by category slug or ID", required=False, type=str),
        OpenApiParameter(name="tag", description="Filter by technology tag name", required=False, type=str),
        OpenApiParameter(name="featured", description="Filter featured projects only (true/false)", required=False, type=bool),
        OpenApiParameter(name="owner", description="Filter by owner UUID or username", required=False, type=str),
        OpenApiParameter(name="ordering", description="Sort projects: '-vote_total', '-created', '-likes', or default", required=False, type=str),
    ],
)
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticatedOrReadOnly, IsNotSuspended])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def projects_list_create(request):
    if request.method == 'GET':
        qs = (
            Project.objects.all()
            .select_related('owner', 'category')
            .prefetch_related('tags', 'screenshots', 'review_set__owner', 'likes', 'bookmarked_by')
        )

        search = request.GET.get('search', '').strip()
        category = request.GET.get('category', '').strip()
        tag = request.GET.get('tag', '').strip()
        featured = request.GET.get('featured')
        owner = request.GET.get('owner', '').strip()

        if search:
            qs = qs.filter(
                Q(title__icontains=search) |
                Q(description__icontains=search) |
                Q(owner__name__icontains=search) |
                Q(owner__username__icontains=search) |
                Q(tags__name__icontains=search)
            ).distinct()

        if category:
            try:
                uuid.UUID(category)
                qs = qs.filter(Q(category__slug=category) | Q(category__id=category))
            except ValueError:
                qs = qs.filter(category__slug=category)

        if tag:
            qs = qs.filter(tags__name__iexact=tag).distinct()

        if featured is not None and featured.lower() in ('true', '1'):
            qs = qs.filter(is_featured=True)

        if owner:
            if owner.lower() == 'me':
                profile = getattr(request.user, 'profile', None) if request.user.is_authenticated else None
                qs = qs.filter(owner=profile) if profile else qs.none()
            else:
                try:
                    uuid.UUID(owner)
                    qs = qs.filter(Q(owner__username__iexact=owner) | Q(owner__id=owner))
                except ValueError:
                    qs = qs.filter(owner__username__iexact=owner)

        ordering = request.GET.get('ordering', '').strip()
        if ordering == '-vote_total':
            qs = qs.order_by('-vote_ratio', '-vote_total', '-created')
        elif ordering == '-created':
            qs = qs.order_by('-created')
        elif ordering == '-likes':
            qs = qs.annotate(_likes_count=Count('likes', distinct=True)).order_by('-_likes_count', '-vote_total', '-created')

        serializer = ProjectSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data)

    # POST: Create project
    payload = _extract_project_payload(request)
    serializer = ProjectCreateUpdateSerializer(data=payload)
    serializer.is_valid(raise_exception=True)
    project = serializer.save(owner=request.user.profile)

    full_project = (
        Project.objects.select_related('owner', 'category')
        .prefetch_related('tags', 'screenshots', 'review_set__owner', 'likes', 'bookmarked_by')
        .get(id=project.id)
    )
    return Response(ProjectSerializer(full_project, context={'request': request}).data, status=status.HTTP_201_CREATED)


@extend_schema(
    summary="Retrieve, update, or delete a portfolio project",
    tags=["Projects"],
    request=ProjectCreateUpdateSerializer,
    responses={200: ProjectSerializer},
)
@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticatedOrReadOnly, IsNotSuspended])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def project_detail_update_delete(request, pk):
    project = get_object_or_404(
        Project.objects.select_related('owner', 'category')
        .prefetch_related('tags', 'screenshots', 'review_set__owner', 'likes', 'bookmarked_by'),
        id=pk,
    )

    if request.method == 'GET':
        serializer = ProjectSerializer(project, context={'request': request})
        return Response(serializer.data)

    # Write actions require ownership or staff
    if project.owner != request.user.profile and not request.user.is_staff:
        return Response(
            {'detail': 'You do not have permission to modify this project.'},
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == 'DELETE':
        project.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    payload = _extract_project_payload(request)
    serializer = ProjectCreateUpdateSerializer(project, data=payload, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()

    updated = (
        Project.objects.select_related('owner', 'category')
        .prefetch_related('tags', 'screenshots', 'review_set__owner', 'likes', 'bookmarked_by')
        .get(id=project.id)
    )
    return Response(ProjectSerializer(updated, context={'request': request}).data)


@extend_schema(
    summary="Upload screenshot(s) to a project",
    tags=["Projects"],
    request=ProjectScreenshotSerializer,
    responses={201: ProjectScreenshotSerializer(many=True)},
)
@api_view(['POST'])
@permission_classes([IsAuthenticated, IsNotSuspended])
@parser_classes([MultiPartParser, FormParser])
def project_screenshots_upload(request, pk):
    project = get_object_or_404(Project, id=pk)
    if project.owner != request.user.profile and not request.user.is_staff:
        return Response({'detail': 'Not authorized to upload screenshots to this project.'}, status=status.HTTP_403_FORBIDDEN)

    files = request.FILES.getlist('images') or request.FILES.getlist('image')
    if not files:
        return Response({'detail': 'No image files provided.'}, status=status.HTTP_400_BAD_REQUEST)

    caption = request.data.get('caption', '')
    created_screenshots = []
    start_order = project.screenshots.count()

    for idx, img_file in enumerate(files):
        sc_serializer = ProjectScreenshotSerializer(data={
            'image': img_file,
            'caption': caption,
            'order': start_order + idx,
        })
        sc_serializer.is_valid(raise_exception=True)
        sc_serializer.save(project=project)
        created_screenshots.append(sc_serializer.data)

    return Response(created_screenshots, status=status.HTTP_201_CREATED)


@extend_schema(summary="Delete a project screenshot", tags=["Projects"], responses={204: OpenApiTypes.NONE})
@api_view(['DELETE'])
@permission_classes([IsAuthenticated, IsNotSuspended])
def project_screenshot_delete(request, pk, screenshot_id):
    project = get_object_or_404(Project, id=pk)
    if project.owner != request.user.profile and not request.user.is_staff:
        return Response({'detail': 'Not authorized.'}, status=status.HTTP_403_FORBIDDEN)

    screenshot = get_object_or_404(ProjectScreenshot, id=screenshot_id, project=project)
    screenshot.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(summary="Toggle featured status for a project", tags=["Projects"], request=None, responses={200: OpenApiTypes.OBJECT})
@api_view(['POST'])
@permission_classes([IsAuthenticated, IsNotSuspended])
def project_toggle_feature(request, pk):
    project = get_object_or_404(Project, id=pk)
    if project.owner != request.user.profile and not request.user.is_staff:
        return Response({'detail': 'Not authorized.'}, status=status.HTTP_403_FORBIDDEN)

    project.is_featured = not project.is_featured
    project.save(update_fields=['is_featured'])
    return Response({'id': str(project.id), 'is_featured': project.is_featured})
