const express = require('express');
const router = express.Router();
const mapController = require('../controllers/map.controller');
const { query, body } = require('express-validator');

// Logging middleware for all map routes
router.use((req, res, next) => {
    console.log(`\n📡 [API REQUEST] ${req.method} ${req.originalUrl}`);
    console.log(`⏰ Timestamp: ${new Date().toISOString()}`);
    if (Object.keys(req.query).length > 0) {
        console.log(`📋 Query Params:`, req.query);
    }
    if (Object.keys(req.body).length > 0) {
        console.log(`📦 Body:`, JSON.stringify(req.body, null, 2));
    }
    next();
});

router.get('/get-coordinates',
    query('address').isString().isLength({ min: 3 }),
    mapController.getCoordinates
);

router.get('/get-distance-time',
    query('origin').isString().isLength({ min: 3 }),
    query('destination').isString().isLength({ min: 3 }),
    mapController.getDistanceTime
);

router.get('/get-suggestions',
    query('input').isString().isLength({ min: 3 }),
    mapController.getAutoCompleteSuggestions
);

router.get('/get-nearest-locations',
    query('origin').isString().isLength({ min: 3 }),
    mapController.getNearestLocations
);

router.post('/save-station',
    body('name').isString().isLength({ min: 1 }),
    body('latitude').isFloat(),
    body('longitude').isFloat(),
    body('portsAvailable').isInt(),
    mapController.saveStation
);

router.get('/get-stations',
    mapController.getStations
);

router.post('/update-station',
    body('stationId').isString().notEmpty(),
    body('name').isString().isLength({ min: 1 }),
    body('latitude').isFloat(),
    body('longitude').isFloat(),
    body('portsAvailable').isInt(),
    body('portTypes').isObject().notEmpty(),
    mapController.updateStation
);

router.post('/update-stations',
    body('stationId').isString().notEmpty(),
    body('name').isString().isLength({ min: 1 }),
    body('latitude').isFloat(),
    body('longitude').isFloat(),
    body('portsAvailable').isInt(),
    body('portTypes').isObject().notEmpty(),
    mapController.updateStation
);

router.post('/update-port-availability',
    body('stationId').isString(),
    body('portTypes').isObject(),
    mapController.updatePortAvailability
);

router.get('/get-station/:stationId',
    mapController.getStationById
);

module.exports = router;