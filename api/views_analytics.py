from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Sum, Avg
from drf_spectacular.utils import extend_schema, OpenApiTypes

from projects.models import Project, ProjectLike, ProjectBookmark, ProjectComment, Review
from users.models import Follow


@extend_schema(
    summary="Get developer analytics dashboard metrics",
    tags=["Analytics"],
    description="Retrieve comprehensive engagement, portfolio performance, and profile completion analytics.",
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def developer_analytics(request):
    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'detail': 'User profile not found.'}, status=status.HTTP_400_BAD_REQUEST)

    user_projects = Project.objects.filter(owner=profile)
    total_projects = user_projects.count()

    # Aggregates across projects
    project_stats = user_projects.aggregate(
        total_votes=Sum('vote_total'),
        avg_ratio=Avg('vote_ratio'),
    )
    total_votes = project_stats['total_votes'] or 0
    avg_vote_ratio = round(project_stats['avg_ratio'] or 0, 1)

    total_likes = ProjectLike.objects.filter(project__owner=profile).count()
    total_bookmarks = ProjectBookmark.objects.filter(project__owner=profile).count()
    total_comments = ProjectComment.objects.filter(project__owner=profile).count()
    total_reviews = Review.objects.filter(project__owner=profile).count()

    # Followers / Following
    followers_count = profile.follower_set.count()
    following_count = profile.following_set.count()

    # Per-project detailed breakdown
    projects_breakdown = []
    for proj in user_projects.order_by('-vote_total', '-created'):
        projects_breakdown.append({
            'id': str(proj.id),
            'title': proj.title,
            'is_featured': proj.is_featured,
            'vote_total': proj.vote_total or 0,
            'vote_ratio': proj.vote_ratio or 0,
            'likes_count': proj.likes.count(),
            'bookmarks_count': proj.bookmarked_by.count(),
            'comments_count': proj.comments.count(),
            'created': proj.created.strftime('%Y-%m-%d'),
        })

    # Recent interactions / activity stream
    recent_likes = ProjectLike.objects.filter(project__owner=profile).select_related('user', 'project').order_by('-created')[:5]
    recent_comments = ProjectComment.objects.filter(project__owner=profile).select_related('author', 'project').order_by('-created')[:5]
    recent_followers = Follow.objects.filter(following=profile).select_related('follower').order_by('-created')[:5]

    activity_stream = []
    for lk in recent_likes:
        activity_stream.append({
            'type': 'like',
            'actor_name': lk.user.name or lk.user.username,
            'actor_id': str(lk.user.id),
            'actor_image': lk.user.imageURL,
            'target_title': lk.project.title,
            'target_id': str(lk.project.id),
            'timestamp': lk.created,
            'message': f"liked your project '{lk.project.title}'"
        })
    for cm in recent_comments:
        activity_stream.append({
            'type': 'comment',
            'actor_name': cm.author.name or cm.author.username,
            'actor_id': str(cm.author.id),
            'actor_image': cm.author.imageURL,
            'target_title': cm.project.title,
            'target_id': str(cm.project.id),
            'timestamp': cm.created,
            'message': f"commented on '{cm.project.title}': \"{cm.body[:50]}\""
        })
    for fl in recent_followers:
        activity_stream.append({
            'type': 'follow',
            'actor_name': fl.follower.name or fl.follower.username,
            'actor_id': str(fl.follower.id),
            'actor_image': fl.follower.imageURL,
            'target_title': 'Profile',
            'target_id': str(fl.follower.id),
            'timestamp': fl.created,
            'message': "started following your developer profile"
        })

    # Sort activity stream by timestamp descending
    activity_stream.sort(key=lambda x: x['timestamp'], reverse=True)
    activity_stream = activity_stream[:10]

    return Response({
        'profile': {
            'id': str(profile.id),
            'name': profile.name,
            'username': profile.username,
            'completion_percentage': profile.completion_percentage,
            'completion_checklist': profile.completion_checklist,
        },
        'overview': {
            'total_projects': total_projects,
            'total_votes': total_votes,
            'avg_vote_ratio': avg_vote_ratio,
            'total_likes': total_likes,
            'total_bookmarks': total_bookmarks,
            'total_comments': total_comments,
            'total_reviews': total_reviews,
            'followers_count': followers_count,
            'following_count': following_count,
        },
        'projects_breakdown': projects_breakdown,
        'activity_stream': activity_stream,
    })
