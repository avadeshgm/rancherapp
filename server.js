// server.js
const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const rateLimit = require('express-rate-limit');

const app = express();
const port = process.env.PORT || 3000;

// Validate required environment variables
const requiredEnv = ['PG_USER', 'PG_PASSWORD', 'PG_DATABASE', 'MY_SECRET'];
requiredEnv.forEach((envVar) => {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
});

const mySecret = process.env.MY_SECRET;

// Middleware
app.use(express.json());

// Rate limiter for authentication endpoint
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});
app.use('/api/authenticate', authLimiter);

// PostgreSQL pool
const pool = new Pool({
  user: process.env.PG_USER,
  host: process.env.PG_HOST || '10.82.253.13',
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT || 5432,
});

bcrypt.hash('1-zIOfX7zg92kYrfk037', 10).then(console.log);

// Test DB connection on startup
pool.connect()
  .then(() => console.log('✅ Connected to PostgreSQL'))
  .catch(err => {
    console.error('❌ Database connection failed:', err);
    process.exit(1);
  });

// Authenticate user route
app.post('/api/authenticate', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  try {
    const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    const user = result.rows[0];

    if (user && await compare(password, user.password)) {
      return res.status(200).json({ message: 'Authentication successful' });
    } else {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
  } catch (err) {
    console.error('Error during authentication:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Health check
app.get('/healthz', (req, res) => {
  res.status(200).send('OK');
});

// Kubernetes secret test
app.get('/', (req, res) => {
  res.send(`Hello! Secret from Kubernetes Secret is: ${mySecret}`);
});

app.listen(port, () => {
  console.log(`🚀 Server running on http://localhost:${port}`);
});

