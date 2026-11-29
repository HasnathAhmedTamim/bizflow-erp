from rest_framework import serializers

from .models import Product


class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            "id",
            "sku",
            "name",
            "description",
            "price",
            "stock_quantity",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_sku(self, value: str) -> str:
        """Normalize SKUs and enforce case-insensitive uniqueness.

        DRF's UniqueValidator runs BEFORE this method, on the raw value, so
        'lap-001' passed it and then crashed on the DB unique constraint (500).
        """
        value = value.strip().upper()
        duplicates = Product.objects.filter(sku=value)
        if self.instance is not None:
            duplicates = duplicates.exclude(pk=self.instance.pk)
        if duplicates.exists():
            raise serializers.ValidationError("A product with this SKU already exists.")
        return value
