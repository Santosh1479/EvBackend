const mongoose = require('mongoose');

const portReservationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: false
  },
  stationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChargingStation',
    required: true
  },
  chargerType: {
    type: String,
    enum: ['type1', 'type2', 'ccs', 'chademo'],
    required: true
  },
  portNumber: {
    type: Number,
    required: true
  },
  reservedAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 60 * 60 * 1000) // 1 hour from now
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled'],
    default: 'active'
  },
  notes: String
});

const PortReservation = mongoose.model('PortReservation', portReservationSchema);

module.exports = PortReservation;
