from rest_framework import mixins, status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Order
from .serializers import OrderCreateSerializer, OrderSerializer
from .services import OrderError, create_order


class OrderViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    GET  /api/orders/       -> my orders (staff: all orders)
    POST /api/orders/       -> {"items": [{"product": 1, "quantity": 2}]}
    GET  /api/orders/{id}/  -> order detail (404 if not mine)
    """

    permission_classes = [IsAuthenticated]
    ordering_fields = ["created_at", "total"]
    ordering = ["-created_at"]

    def get_queryset(self):
        queryset = Order.objects.select_related("user").prefetch_related("items__product")
        if not self.request.user.is_staff:
            queryset = queryset.filter(user=self.request.user)
        return queryset

    def get_serializer_class(self):
        if self.action == "create":
            return OrderCreateSerializer
        return OrderSerializer

    def create(self, request, *args, **kwargs):
        input_serializer = OrderCreateSerializer(data=request.data)
        input_serializer.is_valid(raise_exception=True)
        try:
            order = create_order(
                user=request.user, items=input_serializer.validated_data["items"]
            )
        except OrderError as exc:
            raise ValidationError({"items": exc.errors})

        order = self.get_queryset().get(pk=order.pk)  # re-fetch with prefetch
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)
