from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """
    Custom user model for BizFlow.

    Intentionally empty for now: it behaves exactly like Django's default
    User, but because it is OUR model, we can add fields (e.g. role, phone)
    later with a normal migration instead of a painful database reset.
    """

    def __str__(self) -> str:
        return self.username
