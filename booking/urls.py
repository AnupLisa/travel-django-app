from django.urls import path
from . import views

urlpatterns = [
    path('', views.home, name='home'),
    path('book/<int:trip_id>/', views.book_trip, name='book_trip'),
    path('confirm/<int:booking_id>/', views.booking_confirm, name='booking_confirm'),
]
