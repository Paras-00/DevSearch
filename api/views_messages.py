import uuid
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from django.http import Http404
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiTypes

from users.models import Profile, Message, Notification
from .serializers import (
    MessageSerializer,
    MessageCreateSerializer,
    NotificationSerializer,
)
from .pagination import StandardResultsSetPagination
from .consumers import push_ws_event


def _get_valid_uuid_or_404(model_cls, pk, **filter_kwargs):
    try:
        uuid.UUID(str(pk))
    except ValueError:
        raise Http404("Invalid identifier.")
    return get_object_or_404(model_cls, pk=pk, **filter_kwargs)


@extend_schema(
    summary="List or send messages",
    tags=["Messaging"],
    description="Retrieve inbox or sent messages, or send a new direct message to another developer.",
    request=MessageCreateSerializer,
    responses={200: MessageSerializer(many=True), 201: MessageSerializer},
    parameters=[
        OpenApiParameter(name="box", type=str, description="Filter by box ('inbox' or 'sent', defaults to 'inbox')"),
        OpenApiParameter(name="unread", type=bool, description="Filter only unread messages in inbox"),
    ]
)
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def messages_list_create(request):
    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'detail': 'User profile not found.'}, status=status.HTTP_400_BAD_REQUEST)

    if request.method == 'GET':
        box = request.query_params.get('box', 'inbox')
        unread = request.query_params.get('unread')

        if box == 'sent':
            queryset = Message.objects.filter(sender=profile).select_related('sender', 'recipient').order_by('-created')
        else:
            queryset = Message.objects.filter(recipient=profile).select_related('sender', 'recipient').order_by('-created')
            if unread in ['true', 'True', '1']:
                queryset = queryset.filter(is_read=False)

        paginator = StandardResultsSetPagination()
        page = paginator.paginate_queryset(queryset, request)
        serializer = MessageSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

    elif request.method == 'POST':
        serializer = MessageCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        recipient_id = serializer.validated_data['recipient_id']
        recipient = get_object_or_404(Profile, pk=recipient_id)

        if recipient == profile:
            return Response({'detail': 'You cannot send a message to yourself.'},
                            status=status.HTTP_400_BAD_REQUEST)

        message = Message.objects.create(
            sender=profile,
            recipient=recipient,
            name=profile.name or profile.username,
            email=profile.email,
            subject=serializer.validated_data.get('subject', ''),
            body=serializer.validated_data['body'],
            is_read=False
        )

        # Generate notification for recipient
        notif = Notification.objects.create(
            recipient=recipient,
            sender=profile,
            notification_type='message',
            title=f"New message from {profile.name or profile.username}",
            description=message.subject or message.body[:80],
            link="/messages"
        )

        read_serializer = MessageSerializer(message, context={'request': request})
        push_ws_event(str(recipient.id), 'new_message', read_serializer.data)
        push_ws_event(str(recipient.id), 'notification', {'id': str(notif.id), 'title': notif.title})

        return Response(read_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    summary="Read or delete a message",
    tags=["Messaging"],
    responses={200: MessageSerializer, 204: OpenApiTypes.NONE},
)
@api_view(['GET', 'DELETE'])
@permission_classes([IsAuthenticated])
def message_detail_delete(request, pk):
    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'detail': 'User profile not found.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        uuid.UUID(str(pk))
    except ValueError:
        return Response({'detail': 'Message not found.'}, status=status.HTTP_404_NOT_FOUND)

    message = get_object_or_404(Message.objects.select_related('sender', 'recipient'), pk=pk)

    if message.recipient != profile and message.sender != profile:
        return Response({'detail': 'You do not have permission to access this message.'},
                        status=status.HTTP_403_FORBIDDEN)

    if request.method == 'GET':
        if message.recipient == profile and not message.is_read:
            message.is_read = True
            message.save(update_fields=['is_read'])
        serializer = MessageSerializer(message, context={'request': request})
        return Response(serializer.data)

    elif request.method == 'DELETE':
        message.delete()
        return Response({'detail': 'Message deleted successfully.'}, status=status.HTTP_204_NO_CONTENT)


@extend_schema(
    summary="Get unread messages count",
    tags=["Messaging"],
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def unread_messages_count(request):
    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'unread_count': 0})
    count = Message.objects.filter(recipient=profile, is_read=False).count()
    return Response({'unread_count': count})


# ─── Notifications Endpoints ─────────────────────────────────────────────────

@extend_schema(
    summary="List current user notifications",
    tags=["Notifications"],
    responses={200: NotificationSerializer(many=True)},
)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def notifications_list(request):
    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'detail': 'Profile not found.'}, status=status.HTTP_400_BAD_REQUEST)

    queryset = Notification.objects.filter(recipient=profile).select_related('sender')
    paginator = StandardResultsSetPagination()
    page = paginator.paginate_queryset(queryset, request)
    serializer = NotificationSerializer(page, many=True, context={'request': request})
    return paginator.get_paginated_response(serializer.data)


@extend_schema(
    summary="Mark single notification as read",
    tags=["Notifications"],
    request=None,
    responses={200: NotificationSerializer},
)
@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def mark_notification_read(request, pk):
    profile = getattr(request.user, 'profile', None)
    notification = _get_valid_uuid_or_404(Notification, pk, recipient=profile)
    notification.is_read = True
    notification.save(update_fields=['is_read'])
    return Response(NotificationSerializer(notification, context={'request': request}).data)


@extend_schema(
    summary="Mark all notifications as read",
    tags=["Notifications"],
    request=None,
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_notifications_read(request):
    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'detail': 'Profile not found.'}, status=status.HTTP_400_BAD_REQUEST)
    updated_count = Notification.objects.filter(recipient=profile, is_read=False).update(is_read=True)
    return Response({'detail': f'{updated_count} notifications marked as read.'})


@extend_schema(
    summary="Get unread notifications count",
    tags=["Notifications"],
    responses={200: OpenApiTypes.OBJECT},
)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def unread_notifications_count(request):
    profile = getattr(request.user, 'profile', None)
    if not profile:
        return Response({'unread_count': 0})
    count = Notification.objects.filter(recipient=profile, is_read=False).count()
    return Response({'unread_count': count})
