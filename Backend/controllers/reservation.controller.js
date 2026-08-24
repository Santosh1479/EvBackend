const PortReservation = require('../models/portReservation.model');
const userModel = require('../models/user.models');
const ChargingStation = require('../models/chargingStation.model');

const CHARGER_AVAILABILITY = {
  type1: 2,
  type2: 3,
  ccs: 1,
  chademo: 1
};

const LOCK_DURATION_MS = 20 * 60 * 1000;

const pruneExpiredLocks = (station) => {
  const now = new Date();
  let changed = false;

  for (const typeKey of Object.keys(station.portTypes)) {
    const portType = station.portTypes[typeKey];
    if (!portType || !Array.isArray(portType.locks)) continue;

    const activeLocks = portType.locks.filter((lock) => lock.expiresAt > now);
    const expiredCount = portType.locks.length - activeLocks.length;
    if (expiredCount > 0) {
      portType.locks = activeLocks;
      portType.available = Math.min(portType.total, (portType.available || 0) + expiredCount);
      changed = true;
    }
  }

  if (changed) {
    station.portsAvailable = Object.values(station.portTypes).reduce(
      (sum, type) => sum + (type.available || 0),
      0
    );
  }
  return changed;
};

module.exports.reservePort = async (req, res) => {
  try {
    const { stationId, chargerType, reservedAt } = req.body;
    const userId = req.user?._id || null;

    console.log('📌 RESERVE REQUEST:', { stationId, chargerType, userId });

    // Validate input
    if (!userId) {
      return res.status(401).json({ message: 'Authentication required to reserve a port' });
    }

    if (!stationId || !chargerType) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    if (!CHARGER_AVAILABILITY[chargerType]) {
      return res.status(400).json({ message: 'Invalid charger type' });
    }

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const hasValidSubscription = user.subscription?.isSubscribed && user.subscription.expiryDate && new Date(user.subscription.expiryDate) > new Date();
    if (!hasValidSubscription) {
      return res.status(403).json({
        message: 'A valid subscription is required to reserve a charging port. Please subscribe from the app menu first.'
      });
    }

    if (user.reservation?.status === 'active' && user.reservation.expiresAt > new Date()) {
      return res.status(403).json({
        message: 'You already have an active reservation. Cancel it or wait until it expires before reserving another port.',
        reservation: user.reservation
      });
    }

    // Check if station exists
    const station = await ChargingStation.findById(stationId);
    if (!station) {
      return res.status(404).json({ message: 'Charging station not found' });
    }

    pruneExpiredLocks(station);

    const stationPort = station.portTypes?.[chargerType];
    if (!stationPort) {
      return res.status(400).json({ message: `Charger type ${chargerType} is not supported by the station` });
    }

    station.portTypes[chargerType].locks = station.portTypes[chargerType].locks || [];
    const usedPortNumbers = new Set(
      (station.portTypes[chargerType].locks || []).map((lock) => lock.portNumber)
    );

    let portNumber;
    if (chargerType === 'type2') {
      portNumber = 2;
      if (usedPortNumbers.has(portNumber)) {
        return res.status(409).json({
          message: 'Type 2 port 2 is already reserved',
          availablePorts: 0,
          chargerType
        });
      }
    } else {
      portNumber = 1;
      while (portNumber <= (stationPort.total || 0) && usedPortNumbers.has(portNumber)) {
        portNumber += 1;
      }

      if (portNumber > (stationPort.total || 0)) {
        return res.status(409).json({
          message: `No free ${chargerType} ports available at this station`,
          availablePorts: 0,
          chargerType
        });
      }
    }

    if (stationPort.available <= 0) {
      return res.status(409).json({
        message: `No ${chargerType} ports available at this station`,
        availablePorts: 0,
        chargerType
      });
    }

    const reservedAtDate = reservedAt ? new Date(reservedAt) : new Date();
    const expiresAt = new Date(reservedAtDate.getTime() + LOCK_DURATION_MS);

    // Create reservation and lock one port
    const reservation = new PortReservation({
      userId: user._id,
      stationId,
      chargerType,
      portNumber,
      reservedAt: reservedAtDate,
      expiresAt,
      status: 'active'
    });

    await reservation.save();
    console.log('✅ Reservation saved:', reservation._id);

    // Update user profile with active reservation
    user.reservation = {
      reservationId: reservation._id,
      stationId: reservation.stationId,
      chargerType: reservation.chargerType,
      portNumber: reservation.portNumber,
      reservedAt: reservation.reservedAt,
      expiresAt: reservation.expiresAt,
      status: 'active'
    };
    await user.save();
    console.log('✅ User profile updated with reservation');

    // Build lock object to push
    const lockObj = {
      reservationId: reservation._id,
      userId: user._id,
      portNumber,
      reservedAt: reservedAtDate,
      expiresAt,
      occupied: false,
      lastSeenAt: null
    };

    // Use an atomic update to push the lock into the correct nested array
    // and decrement the available count for that charger type. This avoids
    // accidental mutation of the wrong nested path and keeps DB consistent.
    const updateOps = {
      $push: {
        [`portTypes.${chargerType}.locks`]: lockObj
      },
      $inc: {
        [`portTypes.${chargerType}.available`]: -1
      },
      $set: {
        updatedAt: new Date()
      }
    };

    const updatedStation = await ChargingStation.findByIdAndUpdate(
      stationId,
      updateOps,
      { new: true }
    );

    if (!updatedStation) {
      throw new Error('Failed to update station with reservation lock');
    }

    // Recompute portsAvailable from authoritative data in DB to avoid drift
    updatedStation.portsAvailable = Object.values(updatedStation.portTypes).reduce(
      (sum, type) => sum + (type.available || 0),
      0
    );
    await updatedStation.save();

    console.log(`✅ Station ${stationId} updated and lock pushed into ${chargerType}`);
    console.log(`📊 Total ports available: ${updatedStation.portsAvailable}`);

    res.status(201).json({
      success: true,
      message: 'Port reserved and locked successfully',
      reservation: {
        reservationId: reservation._id,
        userId: reservation.userId,
        stationId: reservation.stationId,
        chargerType,
        portNumber: reservation.portNumber,
        reservedAt: reservation.reservedAt,
        expiresAt: reservation.expiresAt,
        status: 'active'
      }
    });
  } catch (error) {
    console.error('reservePort error', error);
    res.status(500).json({ message: 'Error reserving port', error: error.message });
  }
};

module.exports.getAvailablePorts = async (req, res) => {
  try {
    const { stationId } = req.query;

    if (!stationId) {
      return res.status(400).json({ message: 'Station ID required' });
    }

    const station = await ChargingStation.findById(stationId);
    if (!station) {
      return res.status(404).json({ message: 'Charging station not found' });
    }

    const changed = pruneExpiredLocks(station);
    if (changed) {
      station.markModified('portTypes');
      await station.save();
    }

    for (const chargerType of Object.keys(CHARGER_AVAILABILITY)) {
      const activeReservations = await PortReservation.countDocuments({
        stationId,
        chargerType,
        status: 'active',
        expiresAt: { $gt: new Date() }
      });

      const stationPort = station.portTypes?.[chargerType] || { total: 0, available: 0 };
      const available = stationPort.available;

      availablePorts[chargerType] = {
        total: stationPort.total,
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

module.exports.getStationReservations = async (req, res) => {
  try {
    const { stationId } = req.query;

    if (!stationId) {
      return res.status(400).json({ message: 'Station ID required' });
    }

    const station = await ChargingStation.findById(stationId);
    if (!station) {
      return res.status(404).json({ message: 'Charging station not found' });
    }

    const changed = pruneExpiredLocks(station);
    if (changed) {
      station.markModified('portTypes');
      await station.save();
    }

    const reservations = await PortReservation.find({
      stationId,
      status: 'active',
      expiresAt: { $gt: new Date() }
    }).sort({ reservedAt: -1 });

    res.status(200).json({
      success: true,
      stationId,
      activeReservations: reservations.map((reservation) => ({
        reservationId: reservation._id,
        chargerType: reservation.chargerType,
        portNumber: reservation.portNumber,
        reservedAt: reservation.reservedAt,
        expiresAt: reservation.expiresAt,
        userId: reservation.userId
      }))
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching station reservations', error: error.message });
  }
};

module.exports.updatePortUsage = async (req, res) => {
  try {
    const { stationId, chargerType, portNumber, occupied, reservationId } = req.body;

    if (!stationId || !chargerType || portNumber === undefined || occupied === undefined) {
      return res.status(400).json({ message: 'stationId, chargerType, portNumber, and occupied are required' });
    }

    const station = await ChargingStation.findById(stationId);
    if (!station) {
      return res.status(404).json({ message: 'Charging station not found' });
    }

    const changed = pruneExpiredLocks(station);
    if (changed) {
      station.markModified('portTypes');
      await station.save();
    }

    const portType = station.portTypes?.[chargerType];
    if (!portType) {
      return res.status(400).json({ message: `Charger type ${chargerType} is not supported by the station` });
    }

    const now = new Date();
    const lock = (reservationId
      ? portType.locks.find((lock) => lock.reservationId?.toString() === reservationId)
      : portType.locks.find((lock) => lock.portNumber === portNumber && lock.expiresAt > now)
    );

    if (!lock) {
      return res.status(404).json({ message: 'Locked port not found' });
    }

    lock.occupied = occupied;
    lock.lastSeenAt = now;

    if (!occupied && lock.expiresAt <= now) {
      const expiredIndex = portType.locks.findIndex((item) => item.reservationId?.toString() === lock.reservationId?.toString());
      if (expiredIndex >= 0) {
        portType.locks.splice(expiredIndex, 1);
        portType.available = Math.min(portType.total, (portType.available || 0) + 1);
      }
    }

    // Mark portTypes as modified so Mongoose saves the changes
    station.markModified('portTypes');

    station.portsAvailable = Object.values(station.portTypes).reduce(
      (sum, type) => sum + (type.available || 0),
      0
    );
    station.updatedAt = new Date();
    await station.save();

    res.status(200).json({
      success: true,
      message: 'Port occupancy updated',
      lock
    });
  } catch (error) {
    console.error('updatePortUsage error', error);
    res.status(500).json({ message: 'Error updating port usage', error: error.message });
  }
};

module.exports.cancelReservation = async (req, res) => {
  try {
    const userId = req.user?._id || null;
    const { reservationId } = req.body;

    console.log('🗑️ CANCEL REQUEST:', { reservationId, userId });

    if (!reservationId) {
      return res.status(400).json({ message: 'Reservation ID required' });
    }

    const reservation = await PortReservation.findById(reservationId);

    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found' });
    }

    if (userId && reservation.userId && reservation.userId.toString() !== userId.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (reservation.status !== 'active') {
      return res.status(400).json({ message: 'Reservation is not active' });
    }

    // Check if reservation has expired (cannot cancel after 20 minutes)
    const now = new Date();
    if (now > reservation.expiresAt) {
      return res.status(410).json({ message: 'Reservation has expired. Cancellation is no longer available.' });
    }

    reservation.status = 'cancelled';
    await reservation.save();
    console.log('✅ Reservation cancelled:', reservationId);

    // Clear reservation from user profile if user exists
    if (reservation.userId) {
      const user = await userModel.findById(reservation.userId);
      if (user && user.reservation) {
        const matchesReservationId = user.reservation.reservationId?.toString() === reservationId;
        const matchesStationAndPort = user.reservation.stationId?.toString() === reservation.stationId?.toString() &&
          user.reservation.portNumber === reservation.portNumber;

        if (matchesReservationId || matchesStationAndPort) {
          user.reservation = null;
          await user.save();
          console.log('✅ User profile cleared');
        }
      }
    }

    const station = await ChargingStation.findById(reservation.stationId);
    if (station) {
      const portType = station.portTypes?.[reservation.chargerType];
      if (portType && Array.isArray(portType.locks)) {
        const lockIndex = portType.locks.findIndex((lock) => lock.reservationId?.toString() === reservationId);
        if (lockIndex >= 0) {
          portType.locks.splice(lockIndex, 1);
          portType.available = Math.min(portType.total, (portType.available || 0) + 1);
          
          // Mark portTypes as modified so Mongoose saves the changes
          station.markModified('portTypes');
          
          station.portsAvailable = Object.values(station.portTypes).reduce(
            (sum, type) => sum + (type.available || 0),
            0
          );
          station.updatedAt = new Date();
          await station.save();
          console.log(`✅ Station ${reservation.stationId} database saved after cancellation`);
          console.log(`✅ Station ${reservation.stationId} updated - ${reservation.chargerType} now has ${portType.available}/${portType.total} available`);
        }
      }
    }

    res.status(200).json({
      success: true,
      message: 'Reservation cancelled successfully'
    });
  } catch (error) {
    console.error('❌ cancelReservation error', error);
    res.status(500).json({ message: 'Error cancelling reservation', error: error.message });
  }
};

module.exports.getUserReservations = async (req, res) => {
  try {
    const userId = req.user._id;

    const reservations = await PortReservation.find({
      userId,
      status: { $in: ['active', 'completed', 'expired', 'cancelled'] }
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

    await clearUserReservationForReservation(reservation);

    res.status(200).json({
      success: true,
      message: 'Reservation marked as completed'
    });
  } catch (error) {
    res.status(500).json({ message: 'Error completing reservation', error: error.message });
  }
};

const clearUserReservationForReservation = async (reservation) => {
  if (!reservation?.userId) return;

  const user = await userModel.findById(reservation.userId);
  if (!user || !user.reservation) return;

  const matchesReservationId = user.reservation.reservationId?.toString() === reservation._id?.toString();
  const matchesStationAndPort = user.reservation.stationId?.toString() === reservation.stationId?.toString() &&
    user.reservation.portNumber === reservation.portNumber;

  if (matchesReservationId || matchesStationAndPort) {
    user.reservation = null;
    await user.save();
    console.log('✅ User active reservation cleared after completion');
  }
};

module.exports.completeUserReservation = async (req, res) => {
  try {
    const userId = req.params.userId || req.params.user_id || req.body.userId;

    if (!userId) {
      return res.status(400).json({ message: 'User ID required' });
    }

    const reservations = await PortReservation.find({
      userId,
      status: 'active'
    }).sort({ reservedAt: -1 });

    if (!reservations.length) {
      return res.status(404).json({
        success: false,
        message: 'No active reservation found for this user.'
      });
    }

    const completedReservations = [];

    for (const reservation of reservations) {
      reservation.status = 'completed';
      await reservation.save();
      completedReservations.push(reservation._id);

      await clearUserReservationForReservation(reservation);

      const station = await ChargingStation.findById(reservation.stationId);
      if (station) {
        const portType = station.portTypes?.[reservation.chargerType];
        if (portType && Array.isArray(portType.locks)) {
          const lockIndex = portType.locks.findIndex(
            (lock) => lock.reservationId?.toString() === reservation._id.toString()
          );

          if (lockIndex >= 0) {
            portType.locks.splice(lockIndex, 1);
            portType.available = Math.min(portType.total, (portType.available || 0) + 1);
            station.markModified('portTypes');
            station.portsAvailable = Object.values(station.portTypes).reduce(
              (sum, type) => sum + (type.available || 0),
              0
            );
            station.updatedAt = new Date();
            await station.save();
          }
        }
      }
    }

    res.status(200).json({
      success: true,
      message: 'Reservation marked as completed successfully',
      completedReservations
    });
  } catch (error) {
    console.error('completeUserReservation error', error);
    res.status(500).json({ message: 'Error completing reservation', error: error.message });
  }
};
