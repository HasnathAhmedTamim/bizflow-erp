from decimal import Decimal

import pytest
from django.urls import reverse

from apps.orders.models import Order

pytestmark = pytest.mark.django_db

ORDERS_URL = reverse("order-list")


def place(client, *lines):
    items = [{"product": p.pk, "quantity": q} for p, q in lines]
    return client.post(ORDERS_URL, {"items": items}, format="json")


def test_create_order_computes_total_and_reduces_stock(auth_client, laptop, mouse):
    res = place(auth_client, (laptop, 1), (mouse, 1), (mouse, 1))  # mouse twice -> merged

    assert res.status_code == 201
    assert res.data["total"] == "950.99"
    assert res.data["status"] == "PENDING"
    assert len(res.data["items"]) == 2
    laptop.refresh_from_db()
    mouse.refresh_from_db()
    assert (laptop.stock_quantity, mouse.stock_quantity) == (9, 98)


def test_insufficient_stock_rolls_back_everything(auth_client, laptop, mouse):
    res = place(auth_client, (mouse, 1), (laptop, 999))

    assert res.status_code == 400
    assert "Insufficient stock for LAP-001" in res.data["items"][0]
    assert Order.objects.count() == 0
    mouse.refresh_from_db()
    assert mouse.stock_quantity == 100  # valid line was NOT applied


def test_inactive_product_is_rejected(auth_client, laptop):
    laptop.is_active = False
    laptop.save()
    res = place(auth_client, (laptop, 1))
    assert res.status_code == 400
    assert res.data["items"] == ["LAP-001 is not available."]


@pytest.mark.parametrize(
    "payload",
    [{"items": []}, {"items": [{"product": 1, "quantity": 0}]}, {}],
)
def test_invalid_payload_is_400(auth_client, payload):
    assert auth_client.post(ORDERS_URL, payload, format="json").status_code == 400


def test_client_cannot_set_price(auth_client, laptop):
    res = auth_client.post(
        ORDERS_URL,
        {
            "items": [{"product": laptop.pk, "quantity": 1, "unit_price": "0.01"}],
            "total": "0.01",
        },
        format="json",
    )
    assert res.status_code == 201
    assert res.data["total"] == "899.99"


def test_price_snapshot_survives_price_change(auth_client, laptop):
    order_id = place(auth_client, (laptop, 1)).data["id"]
    laptop.price = Decimal("1.00")
    laptop.save()

    res = auth_client.get(reverse("order-detail", args=[order_id]))
    assert res.data["items"][0]["unit_price"] == "899.99"
    assert res.data["total"] == "899.99"


def test_users_see_only_their_orders_staff_sees_all(
    auth_client, other_client, staff_client, laptop
):
    mine = place(auth_client, (laptop, 1)).data["id"]
    theirs = place(other_client, (laptop, 1)).data["id"]

    assert auth_client.get(ORDERS_URL).data["count"] == 1
    assert staff_client.get(ORDERS_URL).data["count"] == 2
    assert auth_client.get(reverse("order-detail", args=[mine])).status_code == 200
    assert auth_client.get(reverse("order-detail", args=[theirs])).status_code == 404


def test_orders_require_authentication(api_client):
    assert api_client.get(ORDERS_URL).status_code == 401


def test_order_list_query_count_is_constant(
    auth_client, laptop, mouse, django_assert_max_num_queries
):
    for _ in range(5):
        place(auth_client, (laptop, 1), (mouse, 1))
    with django_assert_max_num_queries(5):  # count + orders + items + products (no N+1)
        auth_client.get(ORDERS_URL)
