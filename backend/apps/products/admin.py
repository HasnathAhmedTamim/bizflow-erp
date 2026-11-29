from django.contrib import admin

from .models import Product


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("sku", "name", "price", "stock_quantity", "is_active", "updated_at")
    list_filter = ("is_active",)
    search_fields = ("sku", "name")
    list_editable = ("price", "stock_quantity", "is_active")
    readonly_fields = ("created_at", "updated_at")
    ordering = ("name",)
