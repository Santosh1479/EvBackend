const mapService = require('../services/maps.service');
const { validationResult } = require('express-validator');
const ChargingStation = require('../models/chargingStation.model');
const haversine = require('haversine-distance');

const normalizeStationPortTypes = (stationObj) => {
    if (!stationObj?.portTypes) return;
    const now = new Date();

    for (const [typeKey, portType] of Object.entries(stationObj.portTypes)) {
        if (!portType) continue;

        const locks = Array.isArray(portType.locks) ? portType.locks : [];
        const activeLocks = locks.filter(lock => lock && lock.expiresAt ? new Date(lock.expiresAt) > now : true);

        const fallbackAvailable = Math.max(0, (portType.total || 0) - activeLocks.length);

        // Preserve the actual availability sent by the ESP32/DB payload.
        // Only compute a fallback when the value is missing.
        portType.available =
            typeof portType.available === 'number'
                ? portType.available
                : fallbackAvailable;

        portType.locks = activeLocks;
    }
};

const getCalculatedPortsAvailable = (portTypes = {}) => Object.values(portTypes).reduce(
    (sum, type) => sum + (Number(type?.available) || 0),
    0
);

module.exports.getNearestLocations = async (req, res, next) => {
    try {
        const { origin } = req.query;
        const [originLat, originLng] = origin.split(',').map(Number);

        console.log(`Origin: ${originLat}, ${originLng}`);

        const stations = await ChargingStation.find();
        for (const station of stations) {
            await pruneExpiredLocksFromStation(station);
        }

        const distances = stations.map(station => {
            const distance = haversine(
                { latitude: originLat, longitude: originLng },
                { latitude: station.latitude, longitude: station.longitude }
            ) / 1000; // Convert to kilometers

            console.log(`Station: ${station.name}, Distance: ${distance}`);

            const stationObj = station.toObject();
            normalizeStationPortTypes(stationObj);
            
            // Calculate total available ports from portTypes
            const totalAvailable = getCalculatedPortsAvailable(stationObj.portTypes || {});

            return {
                ...stationObj,
                portsAvailable: totalAvailable,
                distance: parseFloat(distance.toFixed(2))
            };
        });

        distances.sort((a, b) => a.distance - b.distance);
        res.json(distances);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports.updateStation = async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { stationId, name, latitude, longitude, portsAvailable, portTypes } = req.body;

    try {
        console.log('\n📝 [DB UPDATE] Station Update Request');
        console.log(`📍 Timestamp: ${new Date().toISOString()}`);
        console.log(`🔑 Station ID: ${stationId}`);
        console.log(`📝 Name: ${name}`);
        console.log(`📌 Coordinates: ${latitude}, ${longitude}`);
        console.log(`🔌 Ports Available: ${portsAvailable}`);
        if (portTypes) {
            console.log(`🔋 Port Types Being Updated:`);
            Object.entries(portTypes).forEach(([type, data]) => {
                console.log(`   - ${type}: ${data.available}/${data.total} available`);
            });
        }

        const updateData = {
            name,
            latitude,
            longitude,
            portsAvailable
        };

        // Only update portTypes if provided
        if (portTypes) {
            updateData.portTypes = portTypes;
        }

        // Find by stationId (_id) and update
        const station = await ChargingStation.findByIdAndUpdate(
            stationId,
            updateData,
            { new: true, runValidators: true }
        );

        if (!station) {
            console.log(`❌ [DB ERROR] Station not found: ${stationId}`);
            return res.status(404).json({ message: 'Station not found' });
        }

        console.log(`✅ [DB SUCCESS] Station updated successfully`);
        console.log(`📊 Updated Data: ${JSON.stringify(station, null, 2)}\n`);
        res.status(200).json(station);
    } catch (err) {
        console.error(`❌ [DB ERROR] Station update failed:`, err);
        res.status(500).json({ message: 'Internal server error' });
    }
};

module.exports.getCoordinates = async (req, res, next) => {
    // Implementation here
};

module.exports.getDistanceTime = async (req, res, next) => {
    // Implementation here
};

module.exports.getAutoCompleteSuggestions = async (req, res, next) => {
    // Implementation here
};

module.exports.saveStation = async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { name, latitude, longitude, portsAvailable } = req.body;

    try {
        console.log('\n📝 [DB CREATE] New Station Creation Request');
        console.log(`📍 Timestamp: ${new Date().toISOString()}`);
        console.log(`📝 Name: ${name}`);
        console.log(`📌 Coordinates: ${latitude}, ${longitude}`);
        console.log(`🔌 Ports Available: ${portsAvailable}`);

        const station = new ChargingStation({
            name,
            latitude,
            longitude,
            portsAvailable
        });

        await station.save();
        console.log(`✅ [DB SUCCESS] New station created with ID: ${station._id}`);
        console.log(`📊 Station Data: ${JSON.stringify(station, null, 2)}\n`);
        res.status(201).json(station);
    } catch (err) {
        console.error(`❌ [DB ERROR] Station creation failed:`, err);
        res.status(500).json({ message: 'Internal server error' });
    }
};

module.exports.getStations = async (req, res, next) => {
    try {
        const stations = await ChargingStation.find();
        for (const station of stations) {
            await pruneExpiredLocksFromStation(station);
        }

        const stationsWithCalculated = stations.map(station => {
            const stationObj = station.toObject();
            normalizeStationPortTypes(stationObj);
            
            const totalAvailable = getCalculatedPortsAvailable(stationObj.portTypes || {});
            
            return {
                ...stationObj,
                portsAvailable: totalAvailable
            };
        });
        
        res.status(200).json(stationsWithCalculated);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
};

module.exports.updatePortAvailability = async (req, res, next) => {
    try {
        const { stationId, portTypes } = req.body;

        if (!stationId || !portTypes) {
            console.log(`⚠️  [DB VALIDATION] Missing required fields: stationId=${stationId}, portTypes=${portTypes}`);
            return res.status(400).json({ message: 'stationId and portTypes are required' });
        }

        console.log('\n📝 [DB UPDATE] Port Availability Update Request');
        console.log(`📍 Timestamp: ${new Date().toISOString()}`);
        console.log(`🔑 Station ID: ${stationId}`);
        console.log(`🔋 Updated Port Types:`);
        Object.entries(portTypes).forEach(([type, data]) => {
            console.log(`   - ${type}: ${data.available}/${data.total} available`);
            if (data.locks && data.locks.length > 0) {
                console.log(`     └─ Active locks: ${data.locks.length}`);
            }
        });

        // Update only the portTypes availability data
        const station = await ChargingStation.findByIdAndUpdate(
            stationId,
            { portTypes },
            { new: true }
        );

        if (!station) {
            console.log(`❌ [DB ERROR] Station not found for update: ${stationId}`);
            return res.status(404).json({ message: 'Station not found' });
        }

        console.log(`✅ [DB SUCCESS] Port availability updated successfully`);
        console.log(`📊 Total Available Ports: ${Object.values(portTypes).reduce((sum, t) => sum + (t.available || 0), 0)}\n`);
        res.status(200).json({ 
            success: true, 
            message: 'Port availability updated',
            station 
        });
    } catch (err) {
        console.error(`❌ [DB ERROR] Port availability update failed:`, err);
        res.status(500).json({ message: 'Internal server error' });
    }
};

module.exports.getStationById = async (req, res, next) => {
    try {
        const { stationId } = req.params;

        const station = await ChargingStation.findById(stationId);

        if (!station) {
            return res.status(404).json({ message: 'Station not found' });
        }

        await pruneExpiredLocksFromStation(station);

        const stationObj = station.toObject();
        normalizeStationPortTypes(stationObj);
        
        const totalAvailable = getCalculatedPortsAvailable(stationObj.portTypes || {});

        const responsePayload = {
            ...stationObj,
            portsAvailable: totalAvailable
        };

        console.log('GET /maps/get-station response:', JSON.stringify(responsePayload, null, 2));

        res.status(200).json(responsePayload);
    } catch (err) {
        console.error('Error fetching station by ID:', err);
        res.status(500).json({ message: 'Internal server error' });
    }
};

const pruneExpiredLocksFromStation = async (station) => {
    if (!station?.portTypes) return false;

    const now = new Date();
    let changed = false;

    for (const typeKey of Object.keys(station.portTypes)) {
        const portType = station.portTypes[typeKey];
        if (!portType || !Array.isArray(portType.locks)) continue;

        const activeLocks = portType.locks.filter(lock => lock && lock.expiresAt && new Date(lock.expiresAt) > now);
        if (activeLocks.length !== portType.locks.length) {
            portType.locks = activeLocks;
            portType.available = Math.max(0, (portType.total || 0) - activeLocks.length);
            changed = true;
        }
    }

    if (changed) {
        station.portsAvailable = Object.values(station.portTypes).reduce(
            (sum, type) => sum + (Number(type?.available) || 0),
            0
        );
        await station.save();
    }

    return changed;
};