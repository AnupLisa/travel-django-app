const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');

router.get('/', async (req, res, next) => {
  try {
    const fromCity = req.query.from_city || '';
    const toCity = req.query.to_city || '';
    const date = req.query.date || '';

    let sql = `
      SELECT trips.*, operators.name AS operator_name, operators.rating AS operator_rating,
             fc.name AS from_city_name, tc.name AS to_city_name
      FROM trips
      JOIN operators ON operators.id = trips.operator_id
      JOIN cities AS fc ON fc.id = trips.from_city_id
      JOIN cities AS tc ON tc.id = trips.to_city_id
      WHERE 1 = 1
    `;
    const params = [];

    if (fromCity) {
      sql += ' AND fc.name LIKE ?';
      params.push(`%${fromCity}%`);
    }
    if (toCity) {
      sql += ' AND tc.name LIKE ?';
      params.push(`%${toCity}%`);
    }
    if (date) {
      sql += ' AND trip_date = ?';
      params.push(date);
    }

    sql += ' ORDER BY trip_date, departure_time LIMIT 50';

    const [trips] = await pool.query(sql, params);
    res.render('home', {
      trips,
      search: { from_city: fromCity, to_city: toCity, date },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/book/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT trips.*, operators.name AS operator_name, operators.rating AS operator_rating,
              fc.name AS from_city_name, tc.name AS to_city_name
        FROM trips
        JOIN operators ON operators.id = trips.operator_id
        JOIN cities AS fc ON fc.id = trips.from_city_id
        JOIN cities AS tc ON tc.id = trips.to_city_id
        WHERE trips.id = ?`,
      [req.params.id]
    );

    if (!rows.length) {
      return res.status(404).send('Trip not found');
    }
    res.render('booking_confirm', { trip: rows[0], booking: null, errors: [], confirm: false, form: {} });
  } catch (err) {
    next(err);
  }
});

router.post('/book/:id', async (req, res, next) => {
  const { passenger_name, email, phone, seats_booked } = req.body;
  const errors = [];
  const seats = parseInt(seats_booked, 10) || 1;

  if (!passenger_name) errors.push('Passenger name is required.');
  if (!email) errors.push('Email is required.');
  if (!phone) errors.push('Phone number is required.');
  if (seats < 1) errors.push('At least one seat must be booked.');

  try {
    const [rows] = await pool.query('SELECT * FROM trips WHERE id = ?', [req.params.id]);
    if (!rows.length) {
      return res.status(404).send('Trip not found');
    }
    const trip = rows[0];
    if (seats > trip.available_seats) {
      errors.push('Not enough seats available.');
    }

    if (errors.length) {
      return res.render('booking_confirm', {
        trip,
        booking: null,
        errors,
        confirm: false,
        form: { passenger_name, email, phone, seats_booked: seats },
      });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.query(
        'INSERT INTO bookings (trip_id, passenger_name, email, phone, seats_booked) VALUES (?, ?, ?, ?, ?)',
        [trip.id, passenger_name, email, phone, seats]
      );
      await connection.query(
        'UPDATE trips SET available_seats = available_seats - ? WHERE id = ?',
        [seats, trip.id]
      );
      await connection.commit();
      res.redirect(`/confirm/${result.insertId}`);
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (err) {
    next(err);
  }
});

router.get('/confirm/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT bookings.*, trips.price, trips.trip_date, trips.departure_time, trips.duration,
              trips.bus_type, fc.name AS from_city_name, tc.name AS to_city_name
        FROM bookings
        JOIN trips ON trips.id = bookings.trip_id
        JOIN cities AS fc ON fc.id = trips.from_city_id
        JOIN cities AS tc ON tc.id = trips.to_city_id
        WHERE bookings.id = ?`,
      [req.params.id]
    );

    if (!rows.length) {
      return res.status(404).send('Booking not found');
    }

    res.render('booking_confirm', { trip: rows[0], booking: rows[0], errors: [], confirm: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
