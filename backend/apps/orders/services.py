from collections import defaultdict
from decimal import Decimal

from django.db import transaction
from django.db.models import F

from apps.products.models import Product

from .models import Order, OrderItem
from .tasks import send_order_confirmation_email


class OrderError(Exception):
    """Business-rule violation while creating an order."""

    def __init__(self, errors: list[str]):
        self.errors = errors
        super().__init__("; ".join(errors))


@transaction.atomic
def create_order(*, user, items: list[dict]) -> Order:
    """
    Create an order atomically.

    items: [{"product": <product_id>, "quantity": <int>}, ...]
    Steps (all inside ONE transaction):
      1. merge duplicate product lines
      2. lock product rows (SELECT ... FOR UPDATE), in id order
      3. validate existence, active status and stock
      4. create order + items with price snapshot
      5. decrease stock, compute total
    Any exception -> full rollback.
    """
    # 1. Merge duplicates: [{1, 2}, {1, 3}] -> {1: 5}
    quantities: dict[int, int] = defaultdict(int)
    for item in items:
        quantities[item["product"]] += item["quantity"]

    # 2. Lock rows in a consistent order to avoid deadlocks
    products = {
        p.id: p
        for p in Product.objects.select_for_update()
        .filter(id__in=quantities.keys())
        .order_by("id")
    }

    # 3. Validate everything first, collect ALL errors
    errors: list[str] = []
    for product_id, qty in quantities.items():
        product = products.get(product_id)
        if product is None:
            errors.append(f"Product {product_id} does not exist.")
        elif not product.is_active:
            errors.append(f"{product.sku} is not available.")
        elif product.stock_quantity < qty:
            errors.append(
                f"Insufficient stock for {product.sku}: "
                f"requested {qty}, available {product.stock_quantity}."
            )
    if errors:
        raise OrderError(errors)

    # 4. Create order + items (price snapshot)
    order = Order.objects.create(user=user)
    total = Decimal("0.00")
    order_items = []
    for product_id in sorted(quantities):
        product = products[product_id]
        qty = quantities[product_id]
        order_items.append(
            OrderItem(order=order, product=product, quantity=qty, unit_price=product.price)
        )
        total += product.price * qty
        # 5. Decrease stock at DB level (F expression = no read-modify-write race)
        Product.objects.filter(pk=product_id).update(
            stock_quantity=F("stock_quantity") - qty
        )
    OrderItem.objects.bulk_create(order_items)

    order.total = total
    order.save(update_fields=["total", "updated_at"])

    # Queue the email ONLY after the transaction commits.
    # robust=True: if Redis is down, log the error instead of failing the request.
    transaction.on_commit(
        lambda: send_order_confirmation_email.delay(order.pk), robust=True
    )
    return order
