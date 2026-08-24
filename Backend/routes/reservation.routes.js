const express = require('express');
const router = express.Router();
const reservationController = require('../controllers/reservation.controller');
const authMiddleware = require('../middlewares/auth.middleware');

// Reserve a port (authenticated)
router.post('/reserve', authMiddleware.authUser, reservationController.reservePort);

// Get available ports for a station (public)
router.get('/available', reservationController.getAvailablePorts);

// Get user's active reservations (authenticated)
router.get('/my-reservations', authMiddleware.authUser, reservationController.getUserReservations);

// Cancel a reservation (authenticated)
router.post('/cancel', authMiddleware.authUser, reservationController.cancelReservation);

// Complete a reservation (authenticated)
router.post('/complete', authMiddleware.authUser, reservationController.completeReservation);

// ESP success callback: mark the user's active reservation as complete
router.post('/success/:userId', reservationController.completeUserReservation);
router.post('/success/:user_id', reservationController.completeUserReservation);

// ESP polling endpoint: active station reservations (open, no auth required)
router.get('/esp', reservationController.getStationReservations);
router.get('/esp-data', reservationController.getStationReservations);

// ESP occupancy update endpoint (open, no auth required)
router.post('/esp-update', reservationController.updatePortUsage);

module.exports = router;
