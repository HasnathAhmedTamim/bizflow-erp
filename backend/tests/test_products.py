from decimal import Decimal

import pytest
from django.db import IntegrityError, transaction
from django.urls import reverse

from apps.products.models import Product

pytestmark = pytest.mark.django_db

NEW_PRODUCT = {"sku": " web-001 ", "name": "Webcam", "price": "59.90", "stock_quantity": 5}


def test_customer_can_list_products(auth_client, laptop, mouse):
    res = auth_client.get(reverse("product-list"))
    assert res.status_code == 200
    assert res.data["count"] == 2
    assert res.data["results"][0]["price"] == "899.99"  # Decimal -> string


def test_customer_sees_only_active_products(auth_client, staff_client, laptop, mouse):
    mouse.is_active = False
    mouse.save()

    res = auth_client.get(reverse("product-list"))
    assert [p["sku"] for p in res.data["results"]] == ["LAP-001"]
    detail = auth_client.get(reverse("product-detail", args=[mouse.pk]))
    assert detail.status_code == 404
    assert staff_client.get(reverse("product-list")).data["count"] == 2


def test_customer_cannot_create_product(auth_client):
    res = auth_client.post(reverse("product-list"), NEW_PRODUCT, format="json")
    assert res.status_code == 403


def test_staff_can_create_product_and_sku_is_normalized(staff_client):
    res = staff_client.post(reverse("product-list"), NEW_PRODUCT, format="json")
    assert res.status_code == 201
    assert res.data["sku"] == "WEB-001"


def test_negative_price_is_400(staff_client):
    res = staff_client.post(
        reverse("product-list"), {**NEW_PRODUCT, "price": "-1.00"}, format="json"
    )
    assert res.status_code == 400
    assert "price" in res.data


@pytest.mark.parametrize("sku", ["LAP-001", "lap-001", " Lap-001 "])
def test_duplicate_sku_is_400_in_any_case(staff_client, laptop, sku):
    res = staff_client.post(reverse("product-list"), {**NEW_PRODUCT, "sku": sku}, format="json")
    assert res.status_code == 400
    assert "sku" in res.data


def test_staff_can_update_product_keeping_own_sku(staff_client, laptop):
    url = reverse("product-detail", args=[laptop.pk])
    res = staff_client.patch(url, {"sku": "lap-001", "price": "799.00"}, format="json")
    assert res.status_code == 200
    assert res.data["price"] == "799.00"


def test_search_by_name(auth_client, laptop, mouse):
    res = auth_client.get(reverse("product-list"), {"search": "mouse"})
    assert [p["sku"] for p in res.data["results"]] == ["MOU-001"]


def test_db_constraint_blocks_negative_price(db):
    with pytest.raises(IntegrityError), transaction.atomic():
        Product.objects.create(sku="BAD-001", name="Bad", price=Decimal("-1.00"))
