"""
ASGI config for devsearch project.
Configured for Django Channels and WebSockets.
"""

import os
from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'devsearch.settings')
django_asgi_app = get_asgi_application()

from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack

# Import websocket url patterns dynamically if present
websocket_urlpatterns = []
try:
    from api.routing import websocket_urlpatterns as api_ws_patterns
    websocket_urlpatterns += api_ws_patterns
except ImportError:
    pass

application = ProtocolTypeRouter({
    "http": django_asgi_app,
    "websocket": AuthMiddlewareStack(
        URLRouter(websocket_urlpatterns)
    ),
})
