from django.db.models import Q, Count
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiTypes

from users.models import Profile, Skill, Experience, Education, Follow, Notification
from .permissions import IsNotSuspended
from .consumers import push_ws_event
from .serializers import (
    ProfileSerializer,
    ProfileUpdateSerializer,
    SimpleProfileSerializer,
    SkillSerializer,
    ExperienceSerializer,
    EducationSerializer,
)


def _find_profile(pk):
    """Lookup profile safely by UUID or username."""
    import uuid
    try:
        uuid.UUID(str(pk))
        return Profile.objects.filter(id=pk).first()
    except ValueError:
        return Profile.objects.filter(username__iexact=str(pk)).first()


@extend_schema(
    summary="Get or update current authenticated developer profile",
    tags=["Users"],
    request=ProfileUpdateSerializer,
    responses={200: ProfileSerializer},
)
@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated, IsNotSuspended])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def current_user(request):
    profile = get_object_or_404(
        Profile.objects.select_related('user').prefetch_related(
            'skill_set', 'experiences', 'educations', 'project_set__tags'
        ),
        user=request.user,
    )

    if request.method == 'GET':
        serializer = ProfileSerializer(profile, context={'request': request})
        return Response(serializer.data)

    serializer = ProfileUpdateSerializer(profile, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()

    # Re-fetch with prefetched relations
    profile.refresh_from_db()
    out_serializer = ProfileSerializer(profile, context={'request': request})
    return Response(out_serializer.data)


@extend_schema(
    summary="List and search developer profiles",
    tags=["Users"],
    responses={200: ProfileSerializer(many=True)},
    parameters=[
        OpenApiParameter(name="search", description="Search by name, intro, bio, location, or skills", required=False, type=str),
        OpenApiParameter(name="open_to_collaborate", description="Filter by collaboration availability", required=False, type=bool),
        OpenApiParameter(name="ordering", description="Sort profiles: '-followers', '-projects', '-created', or default featured builders", required=False, type=str),
    ],
)
@api_view(['GET'])
def get_profiles(request):
    search_query = request.GET.get('search', '').strip()
    collab_filter = request.GET.get('open_to_collaborate')
    ordering = request.GET.get('ordering', '').strip()

    profiles = (
        Profile.objects.filter(is_suspended=False)
        .select_related('user')
        .prefetch_related(
            'skill_set', 'experiences', 'educations',
            'project_set__tags', 'project_set__category', 'project_set__likes', 'project_set__comments'
        )
        .annotate(
            _followers_count=Count('follower_set', distinct=True),
            _following_count=Count('following_set', distinct=True),
            _projects_count=Count('project', distinct=True),
        )
    )

    if collab_filter is not None:
        if collab_filter.lower() in ('true', '1'):
            profiles = profiles.filter(open_to_collaborate=True)
        elif collab_filter.lower() in ('false', '0'):
            profiles = profiles.filter(open_to_collaborate=False)

    if search_query:
        profiles = profiles.filter(
            Q(name__icontains=search_query) |
            Q(username__icontains=search_query) |
            Q(short_intro__icontains=search_query) |
            Q(bio__icontains=search_query) |
            Q(location__icontains=search_query) |
            Q(skill__name__icontains=search_query)
        ).distinct()

    if ordering == '-followers':
        profiles = profiles.order_by('-_followers_count', '-_projects_count', 'created')
    elif ordering == '-projects':
        profiles = profiles.order_by('-_projects_count', '-_followers_count', 'created')
    elif ordering == '-created':
        profiles = profiles.order_by('-created')
    else:
        profiles = profiles.order_by('-is_email_verified', '-_projects_count', '-_followers_count', 'created')

    serializer = ProfileSerializer(profiles, many=True, context={'request': request})
    return Response(serializer.data)


@extend_schema(summary="Retrieve developer profile details by UUID or username", tags=["Users"], responses={200: ProfileSerializer})
@api_view(['GET'])
def get_profile(request, pk):
    profile = _find_profile(pk)
    if not profile or profile.is_suspended:
        return Response({'detail': 'Developer profile not found.'}, status=status.HTTP_404_NOT_FOUND)

    profile = (
        Profile.objects.select_related('user')
        .prefetch_related(
            'skill_set', 'experiences', 'educations',
            'project_set__tags', 'project_set__category', 'project_set__likes', 'project_set__comments'
        )
        .annotate(
            _followers_count=Count('follower_set', distinct=True),
            _following_count=Count('following_set', distinct=True),
        )
        .get(id=profile.id)
    )
    serializer = ProfileSerializer(profile, context={'request': request})
    return Response(serializer.data)


@extend_schema(
    summary="Follow or unfollow a developer",
    tags=["Users"],
    request=None,
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['POST'])
@permission_classes([IsAuthenticated, IsNotSuspended])
def toggle_follow(request, pk):
    target = _find_profile(pk)
    if not target:
        return Response({'detail': 'Developer profile not found.'}, status=status.HTTP_404_NOT_FOUND)

    me = request.user.profile
    if me == target:
        return Response({'detail': 'You cannot follow yourself.'}, status=status.HTTP_400_BAD_REQUEST)

    existing = Follow.objects.filter(follower=me, following=target).first()
    if existing:
        existing.delete()
        following = False
    else:
        Follow.objects.create(follower=me, following=target)
        following = True
        Notification.objects.create(
            recipient=target,
            sender=me,
            notification_type='follow',
            title=f"{me.name or me.username} started following you",
            description="Check out their developer profile and latest projects.",
            link=f"/profile/{me.id}"
        )
        push_ws_event(str(target.id), 'notification', {'title': f"{me.name or me.username} started following you"})

    return Response({
        'following': following,
        'followers_count': target.follower_set.count(),
    }, status=status.HTTP_200_OK)


@extend_schema(summary="List a developer's followers", tags=["Users"], responses={200: SimpleProfileSerializer(many=True)})
@api_view(['GET'])
def profile_followers(request, pk):
    target = _find_profile(pk)
    if not target:
        return Response({'detail': 'Developer profile not found.'}, status=status.HTTP_404_NOT_FOUND)

    follower_profiles = Profile.objects.filter(following_set__following=target)
    serializer = SimpleProfileSerializer(follower_profiles, many=True, context={'request': request})
    return Response(serializer.data)


@extend_schema(summary="List developers followed by a user", tags=["Users"], responses={200: SimpleProfileSerializer(many=True)})
@api_view(['GET'])
def profile_following(request, pk):
    target = _find_profile(pk)
    if not target:
        return Response({'detail': 'Developer profile not found.'}, status=status.HTTP_404_NOT_FOUND)

    following_profiles = Profile.objects.filter(follower_set__follower=target)
    serializer = SimpleProfileSerializer(following_profiles, many=True, context={'request': request})
    return Response(serializer.data)


# --- Skills CRUD ---

@extend_schema(
    summary="List or add skills for current developer",
    tags=["Profile Background"],
    request=SkillSerializer,
    responses={200: SkillSerializer(many=True), 201: SkillSerializer},
)
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated, IsNotSuspended])
def skills_list_create(request):
    profile = request.user.profile
    if request.method == 'GET':
        serializer = SkillSerializer(profile.skill_set.all(), many=True)
        return Response(serializer.data)

    serializer = SkillSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save(owner=profile)
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    summary="Update or delete a skill",
    tags=["Profile Background"],
    request=SkillSerializer,
    responses={200: SkillSerializer},
)
@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAuthenticated, IsNotSuspended])
def skill_detail(request, pk):
    skill = get_object_or_404(Skill, id=pk, owner=request.user.profile)
    if request.method == 'DELETE':
        skill.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = SkillSerializer(skill, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)


# --- Experience CRUD ---

@extend_schema(
    summary="List or add work experiences for current developer",
    tags=["Profile Background"],
    request=ExperienceSerializer,
    responses={200: ExperienceSerializer(many=True), 201: ExperienceSerializer},
)
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated, IsNotSuspended])
def experiences_list_create(request):
    profile = request.user.profile
    if request.method == 'GET':
        serializer = ExperienceSerializer(profile.experiences.all(), many=True)
        return Response(serializer.data)

    serializer = ExperienceSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save(owner=profile)
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    summary="Update or delete a work experience",
    tags=["Profile Background"],
    request=ExperienceSerializer,
    responses={200: ExperienceSerializer},
)
@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAuthenticated, IsNotSuspended])
def experience_detail(request, pk):
    exp = get_object_or_404(Experience, id=pk, owner=request.user.profile)
    if request.method == 'DELETE':
        exp.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = ExperienceSerializer(exp, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)


# --- Education CRUD ---

@extend_schema(
    summary="List or add education records for current developer",
    tags=["Profile Background"],
    request=EducationSerializer,
    responses={200: EducationSerializer(many=True), 201: EducationSerializer},
)
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated, IsNotSuspended])
def educations_list_create(request):
    profile = request.user.profile
    if request.method == 'GET':
        serializer = EducationSerializer(profile.educations.all(), many=True)
        return Response(serializer.data)

    serializer = EducationSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save(owner=profile)
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    summary="Update or delete an education record",
    tags=["Profile Background"],
    request=EducationSerializer,
    responses={200: EducationSerializer},
)
@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAuthenticated, IsNotSuspended])
def education_detail(request, pk):
    edu = get_object_or_404(Education, id=pk, owner=request.user.profile)
    if request.method == 'DELETE':
        edu.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = EducationSerializer(edu, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)
