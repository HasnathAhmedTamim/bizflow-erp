from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from apps.accounts.permissions import IsStaffOrReadOnly

from .models import Product
from .serializers import ProductSerializer


class ProductViewSet(viewsets.ModelViewSet):
    """
    /api/products/        GET (list), POST (create)
    /api/products/{id}/   GET, PUT, PATCH, DELETE

    Query params:
      ?search=mouse            -> sku / name / description
      ?ordering=-price         -> name, price, stock_quantity, created_at
      ?is_active=true|false    -> filter by status
      ?page=2                  -> pagination
    """

    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated, IsStaffOrReadOnly]
    search_fields = ["sku", "name", "description"]
    ordering_fields = ["name", "price", "stock_quantity", "created_at"]
    ordering = ["name"]

    def get_queryset(self):
        queryset = Product.objects.all()
        is_active = self.request.query_params.get("is_active")
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active.lower() == "true")
        return queryset
