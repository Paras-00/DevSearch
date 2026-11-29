"""
Phase 5 social views: likes, bookmarks, comments, unified search, community feed.
"""
from django.core.exceptions import ValidationError
from django.db.models import Q, Count, Prefetch
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly, AllowAny
from rest_framework.response import Response
from rest_framework import status
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiTypes

from projects.models import Project, ProjectLike, ProjectBookmark, ProjectComment, Tag
from users.models import Profile, Follow, Notification
from .consumers import push_ws_event
from .serializers import (
    ProjectSerializer, ProjectCommentSerializer, SimpleProfileSerializer, TagSerializer
)
from .pagination import StandardResultsPagination


# ─── Like ────────────────────────────────────────────────────────────────────

@extend_schema(
    summary="Toggle project like",
    tags=["Social"],
    request=None,
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def toggle_like(request, pk):
    try:
        project = Project.objects.get(pk=pk)
    except (Project.DoesNotExist, ValidationError, ValueError):
        return Response({'error': {'message': 'Project not found.'}}, status=status.HTTP_404_NOT_FOUND)

    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'error': {'message': 'Profile not found.'}}, status=status.HTTP_400_BAD_REQUEST)

    like_obj = ProjectLike.objects.filter(user=profile, project=project).first()
    if like_obj:
        like_obj.delete()
        liked = False
    else:
        ProjectLike.objects.create(user=profile, project=project)
        liked = True

    return Response({
        'liked': liked,
        'likes_count': project.likes.count()
    })


# ─── Bookmark ────────────────────────────────────────────────────────────────

@extend_schema(
    summary="Toggle project bookmark",
    tags=["Social"],
    request=None,
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def toggle_bookmark(request, pk):
    try:
        project = Project.objects.get(pk=pk)
    except (Project.DoesNotExist, ValidationError, ValueError):
        return Response({'error': {'message': 'Project not found.'}}, status=status.HTTP_404_NOT_FOUND)

    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'error': {'message': 'Profile not found.'}}, status=status.HTTP_400_BAD_REQUEST)

    bm_obj = ProjectBookmark.objects.filter(user=profile, project=project).first()
    if bm_obj:
        bm_obj.delete()
        bookmarked = False
    else:
        ProjectBookmark.objects.create(user=profile, project=project)
        bookmarked = True

    return Response({
        'bookmarked': bookmarked,
        'bookmarks_count': project.bookmarked_by.count()
    })


@extend_schema(summary="List user's bookmarked projects", tags=["Social"], responses={200: ProjectSerializer(many=True)})
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_bookmarks(request):
    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'results': []})

    bm_project_ids = ProjectBookmark.objects.filter(user=profile).values_list('project_id', flat=True)
    projects = Project.objects.filter(id__in=bm_project_ids).select_related(
        'owner', 'category'
    ).prefetch_related('tags', 'screenshots', 'likes', 'bookmarked_by')

    paginator = StandardResultsPagination()
    page = paginator.paginate_queryset(projects, request)
    serializer = ProjectSerializer(page, many=True, context={'request': request})
    return paginator.get_paginated_response(serializer.data)


# ─── Comments ─────────────────────────────────────────────────────────────────

@extend_schema(
    summary="List or create comments for a project",
    tags=["Social"],
    parameters=[OpenApiParameter('pk', OpenApiTypes.STR, location=OpenApiParameter.PATH)],
    responses={200: ProjectCommentSerializer(many=True), 201: ProjectCommentSerializer},
)
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticatedOrReadOnly])
def project_comments(request, pk):
    try:
        project = Project.objects.select_related('owner').get(pk=pk)
    except (Project.DoesNotExist, ValidationError, ValueError):
        return Response({'error': {'message': 'Project not found.'}}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        # Only top-level comments; replies are nested inside each
        comments = ProjectComment.objects.filter(
            project=project, parent__isnull=True
        ).select_related('author').prefetch_related(
            Prefetch('replies', queryset=ProjectComment.objects.select_related('author').order_by('created'))
        ).order_by('-created')

        paginator = StandardResultsPagination()
        page = paginator.paginate_queryset(comments, request)
        serializer = ProjectCommentSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

    # POST — create comment
    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'error': {'message': 'Profile not found.'}}, status=status.HTTP_400_BAD_REQUEST)

    body = request.data.get('body', '').strip()
    if not body:
        return Response({'error': {'message': 'Comment body cannot be empty.'}}, status=status.HTTP_400_BAD_REQUEST)

    parent_id = request.data.get('parent_id')
    parent = None
    if parent_id:
        try:
            parent = ProjectComment.objects.select_related('author').get(id=parent_id, project=project, parent__isnull=True)
        except (ProjectComment.DoesNotExist, ValidationError, ValueError):
            return Response({'error': {'message': 'Parent comment not found.'}}, status=status.HTTP_404_NOT_FOUND)

    comment = ProjectComment.objects.create(
        project=project,
        author=profile,
        parent=parent,
        body=body
    )

    # Notify project owner or parent author
    target_profile = parent.author if parent else project.owner
    if target_profile and target_profile != profile:
        notif = Notification.objects.create(
            recipient=target_profile,
            sender=profile,
            notification_type='comment',
            title=f"{profile.name or profile.username} {'replied to your comment' if parent else 'commented'} on {project.title}",
            description=body[:100],
            link=f"/projects/{project.id}"
        )
        push_ws_event(str(target_profile.id), 'notification', {'id': str(notif.id), 'title': notif.title})

    serializer = ProjectCommentSerializer(comment, context={'request': request})
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(summary="Edit or delete a specific comment", tags=["Social"], responses={200: ProjectCommentSerializer})
@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def comment_detail(request, comment_id):
    try:
        comment = ProjectComment.objects.select_related('author').get(id=comment_id)
    except (ProjectComment.DoesNotExist, ValidationError, ValueError):
        return Response({'error': {'message': 'Comment not found.'}}, status=status.HTTP_404_NOT_FOUND)

    profile = getattr(request.user, 'profile', None)
    if not profile or comment.author != profile:
        return Response({'error': {'message': 'Permission denied.'}}, status=status.HTTP_403_FORBIDDEN)

    if request.method == 'DELETE':
        comment.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    # PATCH
    body = request.data.get('body', '').strip()
    if not body:
        return Response({'error': {'message': 'Comment body cannot be empty.'}}, status=status.HTTP_400_BAD_REQUEST)
    comment.body = body
    comment.save()
    serializer = ProjectCommentSerializer(comment, context={'request': request})
    return Response(serializer.data)


# ─── Unified Search ───────────────────────────────────────────────────────────

@extend_schema(
    summary="Unified search across projects, developers, and tags",
    parameters=[
        OpenApiParameter('q', OpenApiTypes.STR, location=OpenApiParameter.QUERY, description="Search query"),
    ],
    responses={200: {"type": "object"}}
)
@api_view(['GET'])
@permission_classes([AllowAny])
def unified_search(request):
    q = request.query_params.get('q', '').strip()
    if not q or len(q) < 2:
        return Response({
            'query': q,
            'projects': [],
            'developers': [],
            'tags': [],
        })

    # Projects: search title, description, tags
    projects = Project.objects.filter(
        Q(title__icontains=q) |
        Q(description__icontains=q) |
        Q(tags__name__icontains=q)
    ).distinct().select_related('owner', 'category').prefetch_related(
        'tags', 'screenshots', 'likes', 'bookmarked_by'
    )[:20]

    # Developers: search name, username, short_intro, skills
    developers = Profile.objects.filter(
        Q(name__icontains=q) |
        Q(username__icontains=q) |
        Q(short_intro__icontains=q) |
        Q(skill__name__icontains=q)
    ).distinct()[:20]

    # Tags: exact/partial match
    tags = Tag.objects.filter(name__icontains=q).annotate(
        project_count=Count('project')
    )[:20]

    project_data = ProjectSerializer(projects, many=True, context={'request': request}).data
    developer_data = SimpleProfileSerializer(developers, many=True, context={'request': request}).data
    tag_data = TagSerializer(tags, many=True, context={'request': request}).data

    return Response({
        'query': q,
        'projects': project_data,
        'developers': developer_data,
        'tags': tag_data,
    })


# ─── Community Feed ───────────────────────────────────────────────────────────

@extend_schema(
    summary="Community feed — projects from followed developers or curated picks",
    tags=["Social"],
    responses={200: ProjectSerializer(many=True)},
    parameters=[
        OpenApiParameter('tab', OpenApiTypes.STR, location=OpenApiParameter.QUERY,
                         description="'following' | 'trending' | 'new' (default: following for auth, trending for anon)"),
    ]
)
@api_view(['GET'])
@permission_classes([AllowAny])
def community_feed(request):
    tab = request.query_params.get('tab', '').strip()
    profile = getattr(request.user, 'profile', None) if request.user.is_authenticated else None

    if tab == 'new' or (not tab and not profile):
        # Latest projects
        qs = Project.objects.order_by('-created')
    elif tab == 'trending':
        # Top voted / most liked
        qs = Project.objects.annotate(
            like_count=Count('likes')
        ).order_by('-vote_ratio', '-like_count', '-created')
    else:
        # 'following' or default for authenticated
        if profile:
            following_ids = Follow.objects.filter(follower=profile).values_list('following_id', flat=True)
            qs = Project.objects.filter(owner_id__in=following_ids).order_by('-created')
            if not qs.exists():
                # Fallback: featured + top-rated
                qs = Project.objects.filter(is_featured=True).order_by('-vote_ratio', '-created')
        else:
            qs = Project.objects.filter(is_featured=True).order_by('-vote_ratio', '-created')

    qs = qs.select_related('owner', 'category').prefetch_related(
        'tags', 'screenshots', 'likes', 'bookmarked_by'
    )

    paginator = StandardResultsPagination()
    page = paginator.paginate_queryset(qs, request)
    serializer = ProjectSerializer(page, many=True, context={'request': request})
    return paginator.get_paginated_response(serializer.data)
