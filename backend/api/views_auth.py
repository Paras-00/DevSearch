import secrets
from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from drf_spectacular.utils import extend_schema, OpenApiTypes

from users.models import Profile
from .serializers import (
    RegisterSerializer,
    ProfileSerializer,
    VerifyEmailSerializer,
    PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer,
    ChangePasswordSerializer,
)


def _send_verification_email(profile):
    if not profile.email:
        return
    token = secrets.token_urlsafe(32)
    profile.email_verification_token = token
    profile.save(update_fields=['email_verification_token'])

    frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
    verify_url = f"{frontend_url}/verify-email?token={token}"
    from_email = getattr(settings, 'EMAIL_HOST_USER', None) or 'noreply@devsearch.com'

    send_mail(
        subject='Verify your DevSearch 2.0 Email Address',
        message=(
            f"Hi {profile.name or profile.username},\n\n"
            f"Please verify your email address by visiting:\n{verify_url}\n\n"
            f"Verification Token: {token}\n"
        ),
        from_email=from_email,
        recipient_list=[profile.email],
        fail_silently=True,
    )


@extend_schema(
    summary="Register a new developer",
    tags=["Authentication"],
    request=RegisterSerializer,
    responses={201: OpenApiTypes.OBJECT},
)
@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    user = User.objects.create_user(
        username=data['username'],
        email=data['email'],
        password=data['password'],
        first_name=data.get('name', ''),
    )

    profile = Profile.objects.filter(user=user).first()
    if not profile:
        profile = Profile.objects.create(
            user=user,
            username=user.username,
            email=user.email,
            name=user.first_name,
        )

    _send_verification_email(profile)

    refresh = RefreshToken.for_user(user)
    profile_data = ProfileSerializer(profile, context={'request': request}).data

    return Response({
        'user': profile_data,
        'tokens': {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        },
        'message': 'Account created. Please check your email to verify your address.',
    }, status=status.HTTP_201_CREATED)


@extend_schema(
    summary="Verify developer email address using verification token",
    tags=["Authentication"],
    request=VerifyEmailSerializer,
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['POST'])
@permission_classes([AllowAny])
def verify_email(request):
    serializer = VerifyEmailSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    token = serializer.validated_data['token'].strip()

    profile = Profile.objects.filter(email_verification_token=token).first()
    if not profile:
        return Response(
            {'detail': 'Invalid or expired verification token.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    profile.is_email_verified = True
    profile.email_verification_token = None
    profile.save(update_fields=['is_email_verified', 'email_verification_token'])

    return Response({
        'verified': True,
        'message': 'Email address verified successfully.',
    }, status=status.HTTP_200_OK)


@extend_schema(
    summary="Resend email verification link",
    tags=["Authentication"],
    request=None,
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def resend_verification(request):
    profile = request.user.profile
    if profile.is_email_verified:
        return Response({'message': 'Email is already verified.'}, status=status.HTTP_200_OK)

    _send_verification_email(profile)
    return Response(
        {'message': 'Verification email sent. Please check your inbox.'},
        status=status.HTTP_200_OK,
    )


@extend_schema(
    summary="Request password reset email",
    tags=["Authentication"],
    request=PasswordResetRequestSerializer,
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['POST'])
@permission_classes([AllowAny])
def request_password_reset(request):
    serializer = PasswordResetRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    email = serializer.validated_data['email'].lower().strip()

    user = User.objects.filter(email__iexact=email).first()
    if user:
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
        reset_url = f"{frontend_url}/reset-password/{uid}/{token}"
        from_email = getattr(settings, 'EMAIL_HOST_USER', None) or 'noreply@devsearch.com'

        send_mail(
            subject='Reset your DevSearch 2.0 Password',
            message=(
                f"Hi {user.first_name or user.username},\n\n"
                f"Click the link below to reset your password:\n{reset_url}\n\n"
                f"If you did not request this, please ignore this email.\n"
            ),
            from_email=from_email,
            recipient_list=[user.email],
            fail_silently=True,
        )

    return Response({
        'message': 'If an account with that email exists, password reset instructions have been sent.'
    }, status=status.HTTP_200_OK)


@extend_schema(
    summary="Confirm password reset with UID and token",
    tags=["Authentication"],
    request=PasswordResetConfirmSerializer,
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['POST'])
@permission_classes([AllowAny])
def confirm_password_reset(request):
    serializer = PasswordResetConfirmSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    uid = serializer.validated_data['uid']
    token = serializer.validated_data['token']
    new_password = serializer.validated_data['new_password']

    try:
        user_id = force_str(urlsafe_base64_decode(uid))
        user = User.objects.get(pk=user_id)
    except Exception:
        return Response({'detail': 'Invalid reset link.'}, status=status.HTTP_400_BAD_REQUEST)

    if not default_token_generator.check_token(user, token):
        return Response({'detail': 'Invalid or expired reset token.'}, status=status.HTTP_400_BAD_REQUEST)

    user.set_password(new_password)
    user.save()

    return Response({'message': 'Password has been reset successfully.'}, status=status.HTTP_200_OK)


@extend_schema(
    summary="Change authenticated user's password",
    tags=["Authentication"],
    request=ChangePasswordSerializer,
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password(request):
    serializer = ChangePasswordSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    if not request.user.check_password(serializer.validated_data['current_password']):
        return Response({'detail': 'Current password is incorrect.'}, status=status.HTTP_400_BAD_REQUEST)

    request.user.set_password(serializer.validated_data['new_password'])
    request.user.save()

    return Response({'message': 'Password changed successfully.'}, status=status.HTTP_200_OK)
