from rest_framework import generics

from .serializers import UserSerializer


class MeView(generics.RetrieveAPIView):
    """GET /api/auth/me/ -> the currently authenticated user."""

    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user
