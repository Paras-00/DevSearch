from rest_framework import permissions


class IsOwnerOrReadOnly(permissions.BasePermission):
    """Allow safe methods for all users, but restrict edits/deletes to the owning Profile."""

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff:
            return True
        profile = getattr(request.user, 'profile', None)
        return profile is not None and getattr(obj, 'owner', None) == profile


class IsNotSuspended(permissions.BasePermission):
    """Block suspended developer profiles from performing write operations."""
    message = 'Your account has been suspended. Please contact support.'

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        if not request.user or not request.user.is_authenticated:
            return True
        profile = getattr(request.user, 'profile', None)
        if profile and profile.is_suspended:
            return False
        return True
