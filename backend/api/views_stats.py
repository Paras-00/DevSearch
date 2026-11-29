"""
Platform statistics endpoint — public, no auth required.
Returns aggregate counts for the homepage hero section.
"""
from django.db.models import Count, Avg
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from projects.models import Project, ProjectLike, ProjectBookmark, ProjectComment, Tag, CollaborationOpportunity
from users.models import Profile, Follow


@extend_schema(
    summary="Platform-wide public statistics",
    tags=["Meta"],
    responses={200: {"type": "object"}},
)
@api_view(["GET"])
@permission_classes([AllowAny])
def platform_stats(request):
    """Return aggregate platform metrics for the homepage."""
    total_projects = Project.objects.count()
    total_developers = Profile.objects.count()
    total_tags = Tag.objects.count()
    total_likes = ProjectLike.objects.count()
    total_bookmarks = ProjectBookmark.objects.count()
    total_comments = ProjectComment.objects.count()
    total_follows = Follow.objects.count()
    open_collabs = CollaborationOpportunity.objects.filter(status="open").count()
    featured_projects = Project.objects.filter(is_featured=True).count()

    # Average vote ratio for projects with votes
    avg_quality = (
        Project.objects.filter(vote_total__gt=0)
        .aggregate(avg=Avg("vote_ratio"))
        .get("avg") or 0
    )

    # Top tags by usage
    top_tags = list(
        Tag.objects.annotate(usage=Count("project"))
        .order_by("-usage")
        .values("name", "usage")[:12]
    )

    return Response(
        {
            "total_projects": total_projects,
            "total_developers": total_developers,
            "total_tags": total_tags,
            "total_likes": total_likes,
            "total_bookmarks": total_bookmarks,
            "total_comments": total_comments,
            "total_follows": total_follows,
            "open_collaborations": open_collabs,
            "featured_projects": featured_projects,
            "avg_vote_quality": round(avg_quality, 1),
            "top_tags": top_tags,
        }
    )
