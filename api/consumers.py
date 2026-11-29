import json
from urllib.parse import parse_qs
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer


@database_sync_to_async
def _get_profile_from_token(token_str):
    if not token_str:
        return None
    try:
        from rest_framework_simplejwt.tokens import AccessToken
        from django.contrib.auth.models import User
        token = AccessToken(token_str)
        user_id = token.get('user_id')
        user = User.objects.select_related('profile').filter(id=user_id).first()
        if user and hasattr(user, 'profile'):
            return str(user.profile.id)
    except Exception:
        return None
    return None


class NotificationConsumer(AsyncWebsocketConsumer):
    """WebSocket consumer for real-time notifications and messaging alerts."""

    async def connect(self):
        query_string = self.scope.get('query_string', b'').decode('utf-8')
        params = parse_qs(query_string)
        token = params.get('token', [None])[0]

        profile_id = await _get_profile_from_token(token)
        if not profile_id:
            await self.close(code=4001)
            return

        self.profile_id = profile_id
        self.group_name = f"user_{profile_id}"

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive(self, text_data=None, bytes_data=None):
        if text_data == 'ping':
            await self.send(text_data=json.dumps({'type': 'pong'}))

    async def notify_event(self, event):
        await self.send(text_data=json.dumps(event.get('payload', {})))


def push_ws_event(profile_id, event_type, data=None):
    """Safely broadcast an event to a user's WebSocket group if channels are configured."""
    if not profile_id:
        return
    try:
        channel_layer = get_channel_layer()
        if channel_layer is None:
            return
        async_to_sync(channel_layer.group_send)(
            f"user_{profile_id}",
            {
                'type': 'notify_event',
                'payload': {
                    'type': event_type,
                    'data': data or {},
                },
            },
        )
    except Exception:
        # Never allow WebSocket broadcast failures to disrupt REST responses
        pass
