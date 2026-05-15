from django.contrib import admin
from .models import City, BusOperator, Trip, Booking

@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    list_display = ('name', 'code')

@admin.register(BusOperator)
class BusOperatorAdmin(admin.ModelAdmin):
    list_display = ('name', 'rating')

@admin.register(Trip)
class TripAdmin(admin.ModelAdmin):
    list_display = ('operator', 'from_city', 'to_city', 'departure_time', 'arrival_time', 'price', 'available_seats', 'date')
    list_filter = ('operator', 'from_city', 'to_city', 'date', 'bus_type')
    search_fields = ('operator__name', 'from_city__name', 'to_city__name')

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('passenger_name', 'trip', 'seats_booked', 'booked_at')
    readonly_fields = ('booked_at',)
