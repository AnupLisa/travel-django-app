from django.db import models


class City(models.Model):
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=10, unique=True)

    def __str__(self):
        return self.name


class BusOperator(models.Model):
    name = models.CharField(max_length=150)
    rating = models.DecimalField(max_digits=3, decimal_places=1, default=4.5)
    logo_url = models.URLField(blank=True, null=True)

    def __str__(self):
        return self.name


class Trip(models.Model):
    BUS_TYPES = [
        ('AC', 'AC'),
        ('NON-AC', 'Non-AC'),
        ('SEMI-SLEEPER', 'Semi Sleeper'),
        ('SLEEPER', 'Sleeper'),
    ]

    operator = models.ForeignKey(BusOperator, on_delete=models.CASCADE)
    from_city = models.ForeignKey(City, on_delete=models.CASCADE, related_name='departures')
    to_city = models.ForeignKey(City, on_delete=models.CASCADE, related_name='arrivals')
    departure_time = models.TimeField()
    arrival_time = models.TimeField()
    date = models.DateField()
    duration = models.CharField(max_length=50)
    price = models.DecimalField(max_digits=8, decimal_places=2)
    available_seats = models.PositiveIntegerField(default=20)
    bus_type = models.CharField(max_length=20, choices=BUS_TYPES, default='AC')

    def __str__(self):
        return f"{self.from_city} to {self.to_city} on {self.date}"


class Booking(models.Model):
    trip = models.ForeignKey(Trip, on_delete=models.CASCADE)
    passenger_name = models.CharField(max_length=200)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    seats_booked = models.PositiveIntegerField(default=1)
    booked_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.passenger_name} - {self.trip}"
