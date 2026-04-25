const express    = require('express');
const cors       = require('cors');
const dotenv     = require('dotenv');
const http       = require('http');
const { Server } = require('socket.io');
const connectDB  = require('./config/db');

dotenv.config();
connectDB();

const app    = express();
const server = http.createServer(app);   // wrap express in http server

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: [
      'http://localhost:5173',
      process.env.CLIENT_URL
    ],
    methods: ['GET', 'POST']
  }
});

// Make io accessible in controllers via req.app.get('io')
app.set('io', io);

app.use(cors({
  origin: [
    'http://localhost:5173',
    process.env.CLIENT_URL   // your Vercel URL (we'll add this later)
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));
app.use(express.json());

// ── Socket.io Connection Handler ──────────────────────────────
io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  // Customer joins a turf's slot room when viewing a booking page
  // Room name = "turf:<turfId>:<date>"
  socket.on('join_turf_date', ({ turfId, date }) => {
    const room = `turf:${turfId}:${date}`;
    socket.join(room);
    console.log(`📅 ${socket.id} joined room: ${room}`);
  });

  // Customer leaves room when they navigate away
  socket.on('leave_turf_date', ({ turfId, date }) => {
    const room = `turf:${turfId}:${date}`;
    socket.leave(room);
    console.log(`🚪 ${socket.id} left room: ${room}`);
  });

  socket.on('disconnect', () => {
    console.log(`❌ Client disconnected: ${socket.id}`);
  });
});

// ── Routes ────────────────────────────────────────────────────
app.use('/api/auth',     require('./routes/authRoutes'));
app.use('/api/admin',    require('./routes/adminRoutes'));
app.use('/api/manager',  require('./routes/managerRoutes'));
app.use('/api/customer', require('./routes/customerRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/reviews',  require('./routes/reviewRoutes'));

app.get('/', (req, res) => res.send('🟢 Turf Booking API is running'));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));