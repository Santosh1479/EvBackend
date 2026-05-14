const PortReservation = require('../models/portReservation.model');
const userModel = require('../models/user.models');
const ChargingStation = require('../models/chargingStation.model');

const CHARGER_AVAILABILITY = {
  type1: 2,
  type2: 3,
  ccs: 1,
  chademo: 1
};

module.exports.reservePort = async (req, res) => {
  try {
    const userId = req.user._id;
    const { stationId, chargerType } = req.body;

    // Validate input
    if (!stationId || !chargerType) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    if (!CHARGER_AVAILABILITY[chargerType]) {
      return res.status(400).json({ message: 'Invalid charger type' });
    }

    // Check if user exists and get subscription status
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if user is subscribed
    if (!user.subscription || !user.subscription.isSubscribed) {
      return res.status(403).json({
        message: 'You must have an active subscription to reserve a port',
        requiresSubscription: true
      });
    }

    // Check if subscription has expired
    if (user.subscription.expiryDate < new Date()) {
      return res.status(403).json({
        message: 'Your subscription has expired',
        requiresSubscription: true
      });
    }

    // Check if station exists
    const station = await ChargingStation.findById(stationId);
    if (!station) {
      return res.status(404).json({ message: 'Charging station not found' });
    }

    // Check availability - count active reservations for this charger type
    const activeReservations = await PortReservation.countDocuments({
      stationId,
      chargerType,
      status: 'active',
      expiresAt: { $gt: new Date() }
    });

    const availablePorts = CHARGER_AVAILABILITY[chargerType];

    if (activeReservations >= availablePorts) {
      return res.status(409).json({
        message: `No ${chargerType} ports available at this station`,
        availablePorts: 0,
        chargerType
      });
    }

    // Create reservation
    const portNumber = activeReservations + 1;
    const reservation = new PortReservation({
      userId,
      stationId,
      chargerType,
      portNumber,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1 hour reservation
    });

    await reservation.save();

    res.status(201).json({
      success: true,
      message: 'Port reserved successfully',
      reservation: {
        reservationId: reservation._id,
        chargerType,
        portNumber,
        reservedAt: reservation.reservedAt,
        expiresAt: reservation.expiresAt
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error reserving port', error: error.message });
  }
};

module.exports.getAvailablePorts = async (req, res) => {
  try {
    const { stationId } = req.query;

    if (!stationId) {
      return res.status(400).json({ message: 'Station ID required' });
    }

    const availablePorts = {};

    for (const chargerType of Object.keys(CHARGER_AVAILABILITY)) {
      const activeReservations = await PortReservation.countDocuments({
        stationId,
        chargerType,
        status: 'active',
        expiresAt: { $gt: new Date() }
      });

      const total = CHARGER_AVAILABILITY[chargerType];
      const available = total - activeReservations;

      availablePorts[chargerType] = {
        total,
        reserved: activeReservations,
        available: Math.max(0, available)
      };
    }

    res.status(200).json({
      success: true,
      availablePorts
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching available ports', error: error.message });
  }
};

module.exports.cancelReservation = async (req, res) => {
  try {
    const userId = req.user._id;
    const { reservationId } = req.body;

    if (!reservationId) {
      return res.status(400).json({ message: 'Reservation ID required' });
    }

    const reservation = await PortReservation.findById(reservationId);

    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found' });
    }

    // Check if user owns the reservation
    if (reservation.userId.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    reservation.status = 'cancelled';
    await reservation.save();

    res.status(200).json({
      success: true,
      message: 'Reservation cancelled successfully'
    });
  } catch (error) {
    res.status(500).json({ message: 'Error cancelling reservation', error: error.message });
  }
};

module.exports.getUserReservations = async (req, res) => {
  try {
    const userId = req.user._id;

    const reservations = await PortReservation.find({
      userId,
      status: 'active',
      expiresAt: { $gt: new Date() }
    })
      .populate('stationId')
      .sort({ reservedAt: -1 });

    res.status(200).json({
      success: true,
      reservations
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching reservations', error: error.message });
  }
};

module.exports.completeReservation = async (req, res) => {
  try {
    const userId = req.user._id;
    const { reservationId } = req.body;

    if (!reservationId) {
      return res.status(400).json({ message: 'Reservation ID required' });
    }

    const reservation = await PortReservation.findById(reservationId);

    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found' });
    }

    // Check if user owns the reservation
    if (reservation.userId.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    reservation.status = 'completed';
    await reservation.save();

    res.status(200).json({
      success: true,
      message: 'Reservation marked as completed'
    });
  } catch (error) {
    res.status(500).json({ message: 'Error completing reservation', error: error.message });
  }
};
