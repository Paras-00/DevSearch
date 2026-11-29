import re
import requests
from django.core.cache import cache
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiTypes

from users.models import Profile
from .views_users import _find_profile


def _extract_github_username(profile):
    """Derive GitHub username from github_username field or social_github URL."""
    if profile.github_username and profile.github_username.strip():
        return profile.github_username.strip().lstrip('@')

    if profile.social_github:
        url = profile.social_github.strip()
        match = re.search(r'github\.com/([a-zA-Z0-9_\-]+)', url, re.IGNORECASE)
        if match:
            return match.group(1)
        if not url.startswith('http') and not url.startswith('#') and len(url) < 40:
            return url.lstrip('@')
    return None


@extend_schema(
    summary="Fetch synced public GitHub profile and repositories for a developer",
    tags=["GitHub"],
    responses={200: OpenApiTypes.OBJECT},
    parameters=[
        OpenApiParameter('pk', OpenApiTypes.STR, location=OpenApiParameter.PATH, description="Developer UUID or username"),
    ]
)
@api_view(['GET'])
@permission_classes([AllowAny])
def developer_github_overview(request, pk):
    profile = _find_profile(pk)
    if not profile or profile.is_suspended:
        return Response({'detail': 'Developer profile not found.'}, status=status.HTTP_404_NOT_FOUND)

    github_user = _extract_github_username(profile)
    if not github_user:
        return Response({
            'connected': False,
            'username': None,
            'message': 'No GitHub username or link associated with this profile.'
        }, status=status.HTTP_200_OK)

    cache_key = f"github_data_{github_user.lower()}"
    cached_data = cache.get(cache_key)
    if cached_data:
        return Response(cached_data, status=status.HTTP_200_OK)

    headers = {
        'User-Agent': 'DevSearch-2.0-Platform',
        'Accept': 'application/vnd.github.v3+json'
    }

    try:
        user_res = requests.get(
            f"https://api.github.com/users/{github_user}",
            headers=headers,
            timeout=5
        )

        if user_res.status_code == 404:
            return Response({
                'connected': False,
                'username': github_user,
                'message': f"GitHub user '{github_user}' not found."
            }, status=status.HTTP_200_OK)

        if user_res.status_code == 200:
            user_json = user_res.json()
            repos_res = requests.get(
                f"https://api.github.com/users/{github_user}/repos?sort=updated&per_page=6",
                headers=headers,
                timeout=5
            )
            repos_json = repos_res.json() if repos_res.status_code == 200 else []

            formatted_repos = []
            if isinstance(repos_json, list):
                for r in repos_json:
                    formatted_repos.append({
                        'id': r.get('id'),
                        'name': r.get('name'),
                        'full_name': r.get('full_name'),
                        'html_url': r.get('html_url'),
                        'description': r.get('description'),
                        'stars': r.get('stargazers_count', 0),
                        'forks': r.get('forks_count', 0),
                        'language': r.get('language'),
                        'updated_at': r.get('updated_at'),
                        'homepage': r.get('homepage'),
                    })

            result = {
                'connected': True,
                'username': github_user,
                'github_profile': {
                    'name': user_json.get('name'),
                    'avatar_url': user_json.get('avatar_url'),
                    'html_url': user_json.get('html_url'),
                    'bio': user_json.get('bio'),
                    'public_repos': user_json.get('public_repos', 0),
                    'followers': user_json.get('followers', 0),
                    'following': user_json.get('following', 0),
                    'created_at': user_json.get('created_at'),
                },
                'repos': formatted_repos,
            }
            # Cache for 1 hour
            cache.set(cache_key, result, 3600)
            return Response(result, status=status.HTTP_200_OK)

        # Rate limited or other upstream status
        return Response({
            'connected': True,
            'username': github_user,
            'rate_limited': user_res.status_code == 403,
            'github_profile': {
                'name': profile.name or github_user,
                'html_url': f"https://github.com/{github_user}",
                'public_repos': None,
            },
            'repos': [],
            'message': 'GitHub API temporarily unavailable or rate limited.'
        }, status=status.HTTP_200_OK)

    except requests.RequestException:
        # Fallback offline mode
        return Response({
            'connected': True,
            'username': github_user,
            'offline': True,
            'github_profile': {
                'name': profile.name or github_user,
                'html_url': f"https://github.com/{github_user}",
            },
            'repos': [],
            'message': 'Network timeout fetching GitHub profile.'
        }, status=status.HTTP_200_OK)
