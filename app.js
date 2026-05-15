const express = require('express');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Mock data
const mockData = {
  cities: [
    { id: 1, name: 'Delhi', code: 'DEL' },
    { id: 2, name: 'Jaipur', code: 'JAI' },
    { id: 3, name: 'Agra', code: 'AGR' },
    { id: 4, name: 'Mumbai', code: 'BOM' },
    { id: 5, name: 'Chandigarh', code: 'CDG' },
  ],
  operators: [
    { id: 1, name: 'RedBus Express', rating: 4.8 },
    { id: 2, name: 'Skyline Travels', rating: 4.6 },
    { id: 3, name: 'CityLink', rating: 4.5 },
  ],
  trips: [
    {
      id: 1,
      operator_id: 1,
      from_city_id: 1,
      to_city_id: 2,
      from_city_name: 'Delhi',
      to_city_name: 'Jaipur',
      operator_name: 'RedBus Express',
      operator_rating: 4.8,
      departure_time: '08:00:00',
      arrival_time: '13:30:00',
      trip_date: new Date(Date.now() + 86400000),
      duration: '5h 30m',
      price: 799.0,
      available_seats: 15,
      bus_type: 'AC',
    },
    {
      id: 2,
      operator_id: 2,
      from_city_id: 1,
      to_city_id: 3,
      from_city_name: 'Delhi',
      to_city_name: 'Agra',
      operator_name: 'Skyline Travels',
      operator_rating: 4.6,
      departure_time: '09:30:00',
      arrival_time: '12:30:00',
      trip_date: new Date(Date.now() + 86400000),
      duration: '3h 0m',
      price: 499.0,
      available_seats: 12,
      bus_type: 'SEMI-SLEEPER',
    },
    {
      id: 3,
      operator_id: 3,
      from_city_id: 2,
      to_city_id: 5,
      from_city_name: 'Jaipur',
      to_city_name: 'Chandigarh',
      operator_name: 'CityLink',
      operator_rating: 4.5,
      departure_time: '16:00:00',
      arrival_time: '23:00:00',
      trip_date: new Date(Date.now() + 172800000),
      duration: '7h 0m',
      price: 1299.0,
      available_seats: 20,
      bus_type: 'SLEEPER',
    },
  ],
  bookings: [],
};

let nextBookingId = 1;

// Routes
app.get('/', (req, res) => {
  const fromCity = (req.query.from_city || '').toLowerCase();
  const toCity = (req.query.to_city || '').toLowerCase();
  const date = req.query.date || '';

  let trips = mockData.trips;

  if (fromCity) {
    trips = trips.filter((t) => t.from_city_name.toLowerCase().includes(fromCity));
  }
  if (toCity) {
    trips = trips.filter((t) => t.to_city_name.toLowerCase().includes(toCity));
  }
  if (date) {
    trips = trips.filter((t) => t.trip_date.toISOString().slice(0, 10) === date);
  }

  res.render('home', {
    trips,
    search: { from_city: req.query.from_city || '', to_city: req.query.to_city || '', date },
  });
});

app.get('/book/:id', (req, res) => {
  const trip = mockData.trips.find((t) => t.id === parseInt(req.params.id));
  if (!trip) {
    return res.status(404).send('Trip not found');
  }
  res.render('booking_confirm', { trip, booking: null, errors: [], confirm: false, form: {} });
});

app.post('/book/:id', (req, res) => {
  const { passenger_name, email, phone, seats_booked } = req.body;
  const errors = [];
  const seats = parseInt(seats_booked, 10) || 1;

  const trip = mockData.trips.find((t) => t.id === parseInt(req.params.id));
  if (!trip) {
    return res.status(404).send('Trip not found');
  }

  if (!passenger_name) errors.push('Passenger name is required.');
  if (!email) errors.push('Email is required.');
  if (!phone) errors.push('Phone number is required.');
  if (seats < 1) errors.push('At least one seat must be booked.');
  if (seats > trip.available_seats) errors.push('Not enough seats available.');

  if (errors.length) {
    return res.render('booking_confirm', {
      trip,
      booking: null,
      errors,
      confirm: false,
      form: { passenger_name, email, phone, seats_booked: seats },
    });
  }

  const booking = {
    id: nextBookingId++,
    trip_id: trip.id,
    passenger_name,
    email,
    phone,
    seats_booked: seats,
    from_city_name: trip.from_city_name,
    to_city_name: trip.to_city_name,
    trip_date: trip.trip_date,
    departure_time: trip.departure_time,
    price: trip.price,
    bus_type: trip.bus_type,
  };

  mockData.bookings.push(booking);
  trip.available_seats -= seats;

  res.redirect(`/confirm/${booking.id}`);
});

app.get('/confirm/:id', (req, res) => {
  const booking = mockData.bookings.find((b) => b.id === parseInt(req.params.id));
  if (!booking) {
    return res.status(404).send('Booking not found');
  }
  res.render('booking_confirm', { trip: booking, booking, errors: [], confirm: true });
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
