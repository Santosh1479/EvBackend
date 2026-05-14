const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscription.controller');
const authMiddleware = require('../middlewares/auth.middleware');

// Get all subscription plans (public)
router.get('/plans', subscriptionController.getSubscriptionPlans);

// Subscribe to a plan (public for now, but should be authenticated)
router.post('/subscribe', subscriptionController.subscribe);

// Get subscription status (authenticated)
router.get('/status', authMiddleware.authUser, subscriptionController.getSubscriptionStatus);

// Upgrade subscription (authenticated)
router.put('/upgrade', authMiddleware.authUser, subscriptionController.upgradeSubscription);

// Cancel subscription (authenticated)
router.delete('/cancel', authMiddleware.authUser, subscriptionController.cancelSubscription);

module.exports = router;
