const express = require('express');
const cors = require('cors');
const app = express();
const cookieParser = require('cookie-parser');
const connecttoDB = require('./db/db');
const userRoutes = require('./routes/user.routes');
const mapRoutes = require('./routes/maps.routes');
const carRoutes = require('./routes/car.routes');
const subscriptionRoutes = require('./routes/subscription.routes');
const reservationRoutes = require('./routes/reservation.routes');
connecttoDB();


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get('/', (req, res) => {
  res.send('Hello World!');
});

// Health check endpoint for mobile app connectivity testing
app.get('/health', (req, res) => {
  console.log('[HEALTH] 🏥 Health check request from:', req.ip);
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    message: 'Backend is running and reachable'
  });
});

app.get('/page', (req, res) => {
  res.render('page.jsx');
});
app.use('/users', userRoutes);
app.use('/maps', mapRoutes);
app.use('/cars', carRoutes);
app.use('/subscription', subscriptionRoutes);
app.use('/reservation', reservationRoutes);

module.exports = app;