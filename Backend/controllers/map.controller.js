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
        const activeLocks = locks.filter(lock => lock.expiresAt ? new Date(lock.expiresAt) > now : true);
        portType.available = Math.max(0, (portType.total || 0) - activeLocks.length);
    }
};

module.exports.getNearestLocations = async (req, res, next) => {
    try {
        const { origin } = req.query;
        const [originLat, originLng] = origin.split(',').map(Number);

        console.log(`Origin: ${originLat}, ${originLng}`);

        const stations = await ChargingStation.find();
        const distances = stations.map(station => {
            const distance = haversine(
                { latitude: originLat, longitude: originLng },
                { latitude: station.latitude, longitude: station.longitude }
            ) / 1000; // Convert to kilometers

            console.log(`Station: ${station.name}, Distance: ${distance}`);

            const stationObj = station.toObject();
            normalizeStationPortTypes(stationObj);
            
            // Calculate total available ports from portTypes
            const totalAvailable = Object.values(stationObj.portTypes || {}).reduce(
                (sum, type) => sum + (type.available || 0),
                0
            );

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

    const { name, latitude, longitude, portsAvailable } = req.body;

    try {
        const station = await ChargingStation.findOneAndUpdate(
            { name },
            { latitude, longitude, portsAvailable },
            { new: true, upsert: true } // Create the document if it doesn't exist
        );

        res.status(200).json(station);
    } catch (err) {
        console.error(err);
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
        const station = new ChargingStation({
            name,
            latitude,
            longitude,
            portsAvailable
        });

        await station.save();
        res.status(201).json(station);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal server error' });
    }
};

module.exports.getStations = async (req, res, next) => {
    try {
        const stations = await ChargingStation.find();
        
        const stationsWithCalculated = stations.map(station => {
            const stationObj = station.toObject();
            normalizeStationPortTypes(stationObj);
            
            // Calculate total available ports from portTypes
            const totalAvailable = Object.values(stationObj.portTypes || {}).reduce(
                (sum, type) => sum + (type.available || 0),
                0
            );
            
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
            return res.status(400).json({ message: 'stationId and portTypes are required' });
        }

        // Update only the portTypes availability data
        const station = await ChargingStation.findByIdAndUpdate(
            stationId,
            { portTypes },
            { new: true }
        );

        if (!station) {
            return res.status(404).json({ message: 'Station not found' });
        }

        res.status(200).json({ 
            success: true, 
            message: 'Port availability updated',
            station 
        });
    } catch (err) {
        console.error('Error updating port availability:', err);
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

        const stationObj = station.toObject();
        normalizeStationPortTypes(stationObj);
        
        // Calculate total available ports from portTypes
        const totalAvailable = Object.values(stationObj.portTypes || {}).reduce(
            (sum, type) => sum + (type.available || 0),
            0
        );

        res.status(200).json({
            ...stationObj,
            portsAvailable: totalAvailable
        });
    } catch (err) {
        console.error('Error fetching station by ID:', err);
        res.status(500).json({ message: 'Internal server error' });
    }
};