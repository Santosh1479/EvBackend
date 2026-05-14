const mongoose = require('mongoose');

const chargingStationSchema = new mongoose.Schema({
  name: { type: String, required: true },
  address: { type: String },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  distance: { type: Number },
  portTypes: {
    type1: { total: { type: Number, default: 0 }, available: { type: Number, default: 0 } },
    type2: { total: { type: Number, default: 0 }, available: { type: Number, default: 0 } },
    ccs: { total: { type: Number, default: 0 }, available: { type: Number, default: 0 } },
    chademo: { total: { type: Number, default: 0 }, available: { type: Number, default: 0 } }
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