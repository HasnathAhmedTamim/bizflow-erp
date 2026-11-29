from django.contrib import admin

from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("product", "quantity", "unit_price")
    can_delete = False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "status", "total", "confirmation_sent_at", "created_at")
    list_filter = ("status",)
    search_fields = ("user__username",)
    readonly_fields = ("user", "total", "confirmation_sent_at", "created_at", "updated_at")
    inlines = [OrderItemInline]
    list_select_related = ("user",)
