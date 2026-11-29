from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsStaffOrReadOnly(BasePermission):
    """
    Read (GET, HEAD, OPTIONS): any authenticated user.
    Write (POST, PUT, PATCH, DELETE): staff users only.
    Authentication itself is enforced by IsAuthenticated (combined in the view).
    """

    message = "Only staff members can modify this resource."

    def has_permission(self, request, view) -> bool:
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_staff)
