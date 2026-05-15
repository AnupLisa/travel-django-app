const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: '127.0.0.1',
  user: 'root',
  password: 'YourMySQLPassword',
  database: 'busbooking',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

async function initialize() {
  const createCityTable = `
    CREATE TABLE IF NOT EXISTS cities (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      code VARCHAR(10) NOT NULL UNIQUE
    ) ENGINE=InnoDB;
  `;

  const createOperatorTable = `
    CREATE TABLE IF NOT EXISTS operators (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      rating DECIMAL(3,1) NOT NULL DEFAULT 4.5,
      logo_url VARCHAR(255)
    ) ENGINE=InnoDB;
  `;

  const createTripTable = `
    CREATE TABLE IF NOT EXISTS trips (
      id INT AUTO_INCREMENT PRIMARY KEY,
      operator_id INT NOT NULL,
      from_city_id INT NOT NULL,
      to_city_id INT NOT NULL,
      departure_time TIME NOT NULL,
      arrival_time TIME NOT NULL,
      trip_date DATE NOT NULL,
      duration VARCHAR(50) NOT NULL,
      price DECIMAL(8,2) NOT NULL,
      available_seats INT NOT NULL DEFAULT 20,
      bus_type VARCHAR(30) NOT NULL DEFAULT 'AC',
      FOREIGN KEY (operator_id) REFERENCES operators(id),
      FOREIGN KEY (from_city_id) REFERENCES cities(id),
      FOREIGN KEY (to_city_id) REFERENCES cities(id)
    ) ENGINE=InnoDB;
  `;

  const createBookingTable = `
    CREATE TABLE IF NOT EXISTS bookings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      trip_id INT NOT NULL,
      passenger_name VARCHAR(200) NOT NULL,
      email VARCHAR(255) NOT NULL,
      phone VARCHAR(50) NOT NULL,
      seats_booked INT NOT NULL DEFAULT 1,
      booked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (trip_id) REFERENCES trips(id)
    ) ENGINE=InnoDB;
  `;

  const connection = await pool.getConnection();
  try {
    await connection.query(createCityTable);
    await connection.query(createOperatorTable);
    await connection.query(createTripTable);
    await connection.query(createBookingTable);

    const [cities] = await connection.query('SELECT id FROM cities LIMIT 1');
    if (cities.length === 0) {
      await connection.query(
        'INSERT INTO cities (name, code) VALUES (?, ?), (?, ?), (?, ?), (?, ?), (?, ?)',
        ['Delhi', 'DEL', 'Jaipur', 'JAI', 'Agra', 'AGR', 'Mumbai', 'BOM', 'Chandigarh', 'CDG']
      );
    }

    const [operators] = await connection.query('SELECT id FROM operators LIMIT 1');
    if (operators.length === 0) {
      await connection.query(
        'INSERT INTO operators (name, rating) VALUES (?, ?), (?, ?), (?, ?)',
        ['RedBus Express', 4.8, 'Skyline Travels', 4.6, 'CityLink', 4.5]
      );
    }

    const [trips] = await connection.query('SELECT id FROM trips LIMIT 1');
    if (trips.length === 0) {
      const [cityRows] = await connection.query('SELECT id, name FROM cities');
      const [operatorRows] = await connection.query('SELECT id, name FROM operators');

      const cityMap = cityRows.reduce((obj, row) => ({ ...obj, [row.name]: row.id }), {});
      const operatorMap = operatorRows.reduce((obj, row) => ({ ...obj, [row.name]: row.id }), {});

      await connection.query(
        `INSERT INTO trips (operator_id, from_city_id, to_city_id, departure_time, arrival_time, trip_date, duration, price, available_seats, bus_type)
         VALUES (?, ?, ?, ?, ?, DATE_ADD(CURDATE(), INTERVAL 1 DAY), ?, ?, ?, ?),
                (?, ?, ?, ?, ?, DATE_ADD(CURDATE(), INTERVAL 1 DAY), ?, ?, ?, ?),
                (?, ?, ?, ?, ?, DATE_ADD(CURDATE(), INTERVAL 2 DAY), ?, ?, ?, ?)`,
        [
          operatorMap['RedBus Express'], cityMap['Delhi'], cityMap['Jaipur'], '08:00:00', '13:30:00', '5h 30m', 799.0, 15, 'AC',
          operatorMap['Skyline Travels'], cityMap['Delhi'], cityMap['Agra'], '09:30:00', '12:30:00', '3h 0m', 499.0, 12, 'SEMI-SLEEPER',
          operatorMap['CityLink'], cityMap['Jaipur'], cityMap['Chandigarh'], '16:00:00', '23:00:00', '7h 0m', 1299.0, 20, 'SLEEPER',
        ]
      );
    }
  } finally {
    connection.release();
  }
}

module.exports = { pool, initialize };
