from smtplib import SMTPException
from unittest.mock import patch

import pytest
from django.urls import reverse

from apps.orders.services import create_order
from apps.orders.tasks import send_order_confirmation_email

pytestmark = pytest.mark.django_db


@pytest.fixture
def order(user, laptop):
    return create_order(user=user, items=[{"product": laptop.pk, "quantity": 2}])


def test_order_creation_sends_email_after_commit(
    auth_client, laptop, mailoutbox, django_capture_on_commit_callbacks
):
    with django_capture_on_commit_callbacks(execute=True) as callbacks:
        res = auth_client.post(
            reverse("order-list"),
            {"items": [{"product": laptop.pk, "quantity": 1}]},
            format="json",
        )

    assert res.status_code == 201
    assert len(callbacks) == 1
    assert len(mailoutbox) == 1
    assert mailoutbox[0].subject == f"Order #{res.data['id']} received"
    assert mailoutbox[0].to == ["alice@example.com"]


def test_failed_order_queues_no_email(
    auth_client, laptop, mailoutbox, django_capture_on_commit_callbacks
):
    with django_capture_on_commit_callbacks(execute=True) as callbacks:
        auth_client.post(
            reverse("order-list"),
            {"items": [{"product": laptop.pk, "quantity": 999}]},
            format="json",
        )
    assert callbacks == []
    assert mailoutbox == []


def test_task_sends_email_and_marks_order(order, mailoutbox):
    assert send_order_confirmation_email(order.pk) == "sent"
    order.refresh_from_db()
    assert order.confirmation_sent_at is not None
    assert "Total: 1799.98" in mailoutbox[0].body


def test_task_is_idempotent(order, mailoutbox):
    send_order_confirmation_email(order.pk)
    assert send_order_confirmation_email(order.pk) == "already sent"
    assert len(mailoutbox) == 1


def test_task_skips_user_without_email(order, user, mailoutbox):
    user.email = ""
    user.save()
    assert send_order_confirmation_email(order.pk) == "skipped: user has no email"
    assert mailoutbox == []


def test_task_handles_missing_order(db):
    assert send_order_confirmation_email(999999) == "order not found"


def test_task_retries_on_smtp_failure(order):
    with patch("apps.orders.tasks.send_mail", side_effect=SMTPException("down")) as mocked:
        result = send_order_confirmation_email.apply(args=[order.pk])

    assert result.failed()
    assert mocked.call_count == 6  # 1 try + 5 retries (max_retries=5)
    order.refresh_from_db()
    assert order.confirmation_sent_at is None  # not marked as sent
