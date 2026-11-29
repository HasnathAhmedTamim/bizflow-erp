from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.products.models import Product
from config.celery import app as celery_app

PASSWORD = "pass12345"


@pytest.fixture(autouse=True)
def celery_eager():
    """Run Celery tasks inline: no worker, no Redis needed in tests."""
    celery_app.conf.task_always_eager = True
    yield
    celery_app.conf.task_always_eager = False


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def user(db):
    return User.objects.create_user("alice", "alice@example.com", PASSWORD)


@pytest.fixture
def other_user(db):
    return User.objects.create_user("bob", "bob@example.com", PASSWORD)


@pytest.fixture
def staff_user(db):
    return User.objects.create_user("boss", "boss@example.com", PASSWORD, is_staff=True)


def _client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def auth_client(user):
    return _client_for(user)


@pytest.fixture
def other_client(other_user):
    return _client_for(other_user)


@pytest.fixture
def staff_client(staff_user):
    return _client_for(staff_user)


@pytest.fixture
def laptop(db):
    return Product.objects.create(
        sku="LAP-001", name="Laptop", price=Decimal("899.99"), stock_quantity=10
    )


@pytest.fixture
def mouse(db):
    return Product.objects.create(
        sku="MOU-001", name="Wireless Mouse", price=Decimal("25.50"), stock_quantity=100
    )
