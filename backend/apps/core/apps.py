from django.apps import AppConfig


class CoreConfig(AppConfig):
    """Shared building blocks (abstract models, helpers). Has no tables of its own."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.core"
    label = "core"
