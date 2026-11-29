import logging
from smtplib import SMTPException

from celery import shared_task
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone

from .models import Order

logger = logging.getLogger(__name__)


@shared_task(
    bind=True,
    autoretry_for=(SMTPException, OSError),  # OSError = connection refused / timeout
    retry_backoff=True,  # 1s, 2s, 4s, 8s ...
    retry_backoff_max=300,
    retry_jitter=True,
    max_retries=5,
)
def send_order_confirmation_email(self, order_id: int) -> str:
    with transaction.atomic():
        try:
            # Lock the row: two copies of this task cannot both send
            order = (
                Order.objects.select_for_update()
                .select_related("user")
                .get(pk=order_id)
            )
        except Order.DoesNotExist:
            logger.warning("Order %s not found, skipping email", order_id)
            return "order not found"

        # Idempotency guard
        if order.confirmation_sent_at is not None:
            return "already sent"

        if not order.user.email:
            return "skipped: user has no email"

        lines = [
            f"- {item.quantity} x {item.product.name} ({item.product.sku}) "
            f"@ {item.unit_price} = {item.line_total}"
            for item in order.items.select_related("product")
        ]
        body = (
            f"Hi {order.user.username},\n\n"
            f"Thank you for your order #{order.pk}.\n\n"
            + "\n".join(lines)
            + f"\n\nTotal: {order.total}\n\nBizFlow ERP"
        )
        send_mail(
            subject=f"Order #{order.pk} received",
            message=body,
            from_email=None,  # -> DEFAULT_FROM_EMAIL
            recipient_list=[order.user.email],
        )

        order.confirmation_sent_at = timezone.now()
        order.save(update_fields=["confirmation_sent_at", "updated_at"])

    logger.info(
        "Confirmation email sent for order %s (attempt %s)",
        order_id,
        self.request.retries + 1,
    )
    return "sent"
