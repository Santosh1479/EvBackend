const mongoose = require('mongoose');

const chargingStationSchema = new mongoose.Schema({
  name: { type: String, required: true },
  address: { type: String },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  distance: { type: Number },
  portTypes: {
    type1: {
      total: { type: Number, default: 0 },
      available: { type: Number, default: 0 },
      locks: [
        {
          reservationId: { type: mongoose.Schema.Types.ObjectId, ref: 'PortReservation' },
          userId: { type: mongoose.Schema.Types.ObjectId, ref: 'user' },
          portNumber: Number,
          reservedAt: Date,
          expiresAt: Date,
          occupied: { type: Boolean, default: false },
          lastSeenAt: Date
        }
      ]
    },
    type2: {
      total: { type: Number, default: 0 },
      available: { type: Number, default: 0 },
      locks: [
        {
          reservationId: { type: mongoose.Schema.Types.ObjectId, ref: 'PortReservation' },
          userId: { type: mongoose.Schema.Types.ObjectId, ref: 'user' },
          portNumber: Number,
          reservedAt: Date,
          expiresAt: Date,
          occupied: { type: Boolean, default: false },
          lastSeenAt: Date
        }
      ]
    },
    ccs: {
      total: { type: Number, default: 0 },
      available: { type: Number, default: 0 },
      locks: [
        {
          reservationId: { type: mongoose.Schema.Types.ObjectId, ref: 'PortReservation' },
          userId: { type: mongoose.Schema.Types.ObjectId, ref: 'user' },
          portNumber: Number,
          reservedAt: Date,
          expiresAt: Date,
          occupied: { type: Boolean, default: false },
          lastSeenAt: Date
        }
      ]
    },
    chademo: {
      total: { type: Number, default: 0 },
      available: { type: Number, default: 0 },
      locks: [
        {
          reservationId: { type: mongoose.Schema.Types.ObjectId, ref: 'PortReservation' },
          userId: { type: mongoose.Schema.Types.ObjectId, ref: 'user' },
          portNumber: Number,
          reservedAt: Date,
          expiresAt: Date,
          occupied: { type: Boolean, default: false },
          lastSeenAt: Date
        }
      ]
    }
  },
  portsAvailable: {
    type: Number,
    get: function() {
      // Calculate total available ports across all types
      return Object.values(this.portTypes).reduce((sum, type) => sum + (type.available || 0), 0);
    }
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { toJSON: { getters: true }, toObject: { getters: true } });

module.exports = mongoose.model('ChargingStation', chargingStationSchema);