const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// In-memory data structure to store seat information
const seats = {};
const seatLocks = {};
const bookings = {};

// Initialize seats (10 rows x 10 columns)
for (let row = 1; row <= 10; row++) {
  for (let col = 1; col <= 10; col++) {
    const seatId = `${row}-${col}`;
    seats[seatId] = {
      id: seatId,
      row,
      col,
      status: 'available', // available, locked, booked
      lockedBy: null,
      lockedAt: null,
      bookedBy: null,
      bookedAt: null
    };
  }
}

// Logger to keep track of all actions
const logs = [];

// Function to add logs
function addLog(message) {
  const timestamp = new Date().toISOString();
  const logEntry = { timestamp, message };
  logs.push(logEntry);
  
  // Emit log to all connected clients
  io.emit('log', logEntry);
  
  // Keep only last 100 logs
  if (logs.length > 100) {
    logs.shift();
  }
}

// Function to check and release expired locks
function checkExpiredLocks() {
  const now = Date.now();
  const lockTimeout = 60 * 1000; // 1 minute
  
  for (const seatId in seatLocks) {
    const lockInfo = seatLocks[seatId];
    if (now - lockInfo.lockedAt > lockTimeout) {
      // Lock has expired
      seats[seatId].status = 'available';
      seats[seatId].lockedBy = null;
      seats[seatId].lockedAt = null;
      delete seatLocks[seatId];
      addLog(`Lock expired for seat ${seatId}`);
    }
  }
}

// Run check for expired locks every 10 seconds
setInterval(checkExpiredLocks, 10000);

// Routes
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

// Get all seats
app.get('/api/seats', (req, res) => {
  const seatsArray = Object.values(seats);
  res.json(seatsArray);
});

// Get seat by ID
app.get('/api/seats/:id', (req, res) => {
  const seatId = req.params.id;
  const seat = seats[seatId];
  
  if (!seat) {
    return res.status(404).json({ error: 'Seat not found' });
  }
  
  res.json(seat);
});

// Lock a seat
app.post('/api/seats/:id/lock', (req, res) => {
  const seatId = req.params.id;
  const { userId } = req.body;
  
  // Check if seat exists
  const seat = seats[seatId];
  if (!seat) {
    return res.status(404).json({ error: 'Seat not found' });
  }
  
  // Check if seat is available
  if (seat.status !== 'available') {
    addLog(`User ${userId} failed to lock seat ${seatId} - Seat not available`);
    return res.status(400).json({ 
      error: 'Seat is not available', 
      status: seat.status,
      message: seat.status === 'locked' 
        ? `Seat is currently locked by user ${seat.lockedBy}` 
        : 'Seat is already booked'
    });
  }
  
  // Lock the seat
  seat.status = 'locked';
  seat.lockedBy = userId;
  seat.lockedAt = Date.now();
  seatLocks[seatId] = {
    lockedBy: userId,
    lockedAt: seat.lockedAt
  };
  
  addLog(`User ${userId} locked seat ${seatId}`);
  res.json({ 
    message: 'Seat locked successfully', 
    seat 
  });
});

// Confirm booking
app.post('/api/seats/:id/confirm', (req, res) => {
  const seatId = req.params.id;
  const { userId } = req.body;
  
  // Check if seat exists
  const seat = seats[seatId];
  if (!seat) {
    return res.status(404).json({ error: 'Seat not found' });
  }
  
  // Check if seat is locked
  if (seat.status !== 'locked') {
    addLog(`User ${userId} failed to confirm seat ${seatId} - Seat not locked`);
    return res.status(400).json({ 
      error: 'Seat is not locked', 
      status: seat.status,
      message: seat.status === 'available' 
        ? 'Seat is not locked by any user' 
        : 'Seat is already booked'
    });
  }
  
  // Check if the same user is confirming
  if (seat.lockedBy !== userId) {
    addLog(`User ${userId} failed to confirm seat ${seatId} - Not locked by this user`);
    return res.status(403).json({ 
      error: 'Seat is locked by another user', 
      lockedBy: seat.lockedBy
    });
  }
  
  // Check if lock has expired
  const now = Date.now();
  const lockTimeout = 60 * 1000; // 1 minute
  if (now - seat.lockedAt > lockTimeout) {
    // Lock has expired, make seat available again
    seat.status = 'available';
    seat.lockedBy = null;
    seat.lockedAt = null;
    delete seatLocks[seatId];
    addLog(`User ${userId} failed to confirm seat ${seatId} - Lock expired`);
    return res.status(400).json({ 
      error: 'Seat lock has expired', 
      message: 'Please lock the seat again'
    });
  }
  
  // Confirm the booking
  seat.status = 'booked';
  seat.bookedBy = userId;
  seat.bookedAt = now;
  seat.lockedBy = null;
  seat.lockedAt = null;
  
  bookings[seatId] = {
    bookedBy: userId,
    bookedAt: now
  };
  
  delete seatLocks[seatId];
  
  addLog(`User ${userId} confirmed booking for seat ${seatId}`);
  res.json({ 
    message: 'Booking confirmed successfully', 
    seat 
  });
});

// Get logs
app.get('/api/logs', (req, res) => {
  res.json(logs);
});

// Reset all seats (for testing purposes)
app.post('/api/reset', (req, res) => {
  for (const seatId in seats) {
    seats[seatId].status = 'available';
    seats[seatId].lockedBy = null;
    seats[seatId].lockedAt = null;
    seats[seatId].bookedBy = null;
    seats[seatId].bookedAt = null;
  }
  
  // Clear locks and bookings
  for (const seatId in seatLocks) {
    delete seatLocks[seatId];
  }
  
  for (const seatId in bookings) {
    delete bookings[seatId];
  }
  
  addLog('All seats reset to available');
  res.json({ message: 'All seats reset to available' });
});

// Handle socket connections
io.on('connection', (socket) => {
  console.log('A user connected');
  
  // Send initial logs
  socket.emit('initialLogs', logs);
  
  // Send initial seat data
  socket.emit('seatsUpdate', Object.values(seats));
  
  socket.on('disconnect', () => {
    console.log('A user disconnected');
  });
});

// Emit seat updates every 2 seconds
setInterval(() => {
  io.emit('seatsUpdate', Object.values(seats));
}, 2000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  addLog(`Server started on port ${PORT}`);
});