require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('../frontend'));

// Database connection
const pool = new Pool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

// Test database connection
app.get('/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ status: 'ok', timestamp: result.rows[0] });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Track all connected players
const connectedPlayers = {};

// Socket.io connection
io.on('connection', (socket) => {
  console.log('New player connected:', socket.id);

  // Store player position
  connectedPlayers[socket.id] = { x: 400, y: 300 };

  // Send existing players to new player
  socket.emit('existingPlayers', connectedPlayers);

  // Tell everyone about the new player
  socket.broadcast.emit('playerJoined', {
    playerId: socket.id,
    x: connectedPlayers[socket.id].x,
    y: connectedPlayers[socket.id].y
  });

  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);
    delete connectedPlayers[socket.id];
    io.emit('playerLeft', { playerId: socket.id });
  });

  socket.on('playerMove', (data) => {
    connectedPlayers[socket.id] = { x: data.x, y: data.y };
    io.emit('playerMoved', {
      playerId: socket.id,
      x: data.x,
      y: data.y
    });
  });
});

// Start server
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});