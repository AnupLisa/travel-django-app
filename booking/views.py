from datetime import date, timedelta
from django.shortcuts import render, get_object_or_404, redirect
from django.urls import reverse

from .forms import SearchForm, BookingForm
from .models import City, BusOperator, Trip, Booking


def _create_sample_data():
    if Trip.objects.exists():
        return

    cities = {
        'Delhi': City.objects.create(name='Delhi', code='DEL'),
        'Jaipur': City.objects.create(name='Jaipur', code='JAI'),
        'Agra': City.objects.create(name='Agra', code='AGR'),
        'Mumbai': City.objects.create(name='Mumbai', code='BOM'),
        'Chandigarh': City.objects.create(name='Chandigarh', code='CDG'),
    }

    operators = {
        'RedBus Express': BusOperator.objects.create(name='RedBus Express', rating=4.8),
        'Skyline Travels': BusOperator.objects.create(name='Skyline Travels', rating=4.6),
        'CityLink': BusOperator.objects.create(name='CityLink', rating=4.5),
    }

    today = date.today()
    Trip.objects.bulk_create([
        Trip(
            operator=operators['RedBus Express'],
            from_city=cities['Delhi'],
            to_city=cities['Jaipur'],
            departure_time='08:00',
            arrival_time='13:30',
            date=today + timedelta(days=1),
            duration='5h 30m',
            price=799.00,
            available_seats=15,
            bus_type='AC',
        ),
        Trip(
            operator=operators['Skyline Travels'],
            from_city=cities['Delhi'],
            to_city=cities['Agra'],
            departure_time='09:30',
            arrival_time='12:30',
            date=today + timedelta(days=1),
            duration='3h 0m',
            price=499.00,
            available_seats=12,
            bus_type='SEMI-SLEEPER',
        ),
        Trip(
            operator=operators['CityLink'],
            from_city=cities['Jaipur'],
            to_city=cities['Chandigarh'],
            departure_time='16:00',
            arrival_time='23:00',
            date=today + timedelta(days=2),
            duration='7h 0m',
            price=1299.00,
            available_seats=20,
            bus_type='SLEEPER',
        ),
    ])


def home(request):
    _create_sample_data()
    form = SearchForm(request.GET or None)
    trips = Trip.objects.select_related('operator', 'from_city', 'to_city').order_by('date', 'departure_time')

    if form.is_valid():
        from_city = form.cleaned_data.get('from_city')
        to_city = form.cleaned_data.get('to_city')
        travel_date = form.cleaned_data.get('date')

        if from_city:
            trips = trips.filter(from_city__name__icontains=from_city)
        if to_city:
            trips = trips.filter(to_city__name__icontains=to_city)
        if travel_date:
            trips = trips.filter(date=travel_date)

    context = {
        'form': form,
        'trips': trips,
    }
    return render(request, 'booking/home.html', context)


def book_trip(request, trip_id):
    trip = get_object_or_404(Trip, pk=trip_id)
    if request.method == 'POST':
        form = BookingForm(request.POST)
        if form.is_valid():
            booking = form.save(commit=False)
            booking.trip = trip
            booking.save()
            trip.available_seats = max(0, trip.available_seats - booking.seats_booked)
            trip.save()
            return redirect(reverse('booking_confirm', args=[booking.id]))
    else:
        form = BookingForm()

    return render(request, 'booking/booking_confirm.html', {'trip': trip, 'form': form, 'confirm': False})


def booking_confirm(request, booking_id):
    booking = get_object_or_404(Booking, pk=booking_id)
    return render(request, 'booking/booking_confirm.html', {'booking': booking, 'confirm': True})
