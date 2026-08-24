const userModel = require('../models/user.models');

// Subscription plans with details
const SUBSCRIPTION_PLANS = {
  basic: {
    name: 'Basic',
    price: 99,
    duration: 30, // days
    features: [
      'Basic charging station access',
      'Limited live tracking',
      'Email support'
    ]
  },
  premium: {
    name: 'Premium',
    price: 299,
    duration: 30, // days
    features: [
      'Unlimited charging station access',
      'Real-time live tracking',
      'Priority support',
      'Route optimization',
      'Charging history analytics'
    ]
  }
};

module.exports.getSubscriptionPlans = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      plans: SUBSCRIPTION_PLANS
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching plans', error: error.message });
  }
};

module.exports.subscribe = async (req, res) => {
  try {
    const userId = req.user?._id || req.body.userId;
    const { plan } = req.body;

    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    if (!plan || !SUBSCRIPTION_PLANS[plan]) {
      return res.status(400).json({ message: 'Invalid subscription plan' });
    }

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const planDetails = SUBSCRIPTION_PLANS[plan];
    const subscriptionDate = new Date();
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + planDetails.duration);

    user.subscription = {
      isSubscribed: true,
      plan: plan,
      subscriptionDate: subscriptionDate,
      expiryDate: expiryDate,
      autoRenew: true
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: `Successfully subscribed to ${planDetails.name} plan`,
      subscription: user.subscription
    });
  } catch (error) {
    res.status(500).json({ message: 'Error subscribing', error: error.message });
  }
};

module.exports.cancelSubscription = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.subscription = {
      isSubscribed: false,
      plan: 'free',
      subscriptionDate: null,
      expiryDate: null,
      autoRenew: false
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Subscription cancelled successfully',
      subscription: user.subscription
    });
  } catch (error) {
    res.status(500).json({ message: 'Error cancelling subscription', error: error.message });
  }
};

module.exports.getSubscriptionStatus = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if subscription has expired
    if (user.subscription.isSubscribed && user.subscription.expiryDate < new Date()) {
      user.subscription.isSubscribed = false;
      user.subscription.plan = 'free';
      await user.save();
    }

    res.status(200).json({
      success: true,
      subscription: user.subscription
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching subscription status', error: error.message });
  }
};

module.exports.upgradeSubscription = async (req, res) => {
  try {
    const userId = req.user._id;
    const { plan } = req.body;

    if (!plan || !SUBSCRIPTION_PLANS[plan]) {
      return res.status(400).json({ message: 'Invalid subscription plan' });
    }

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const planDetails = SUBSCRIPTION_PLANS[plan];
    const subscriptionDate = new Date();
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + planDetails.duration);

    user.subscription = {
      isSubscribed: true,
      plan: plan,
      subscriptionDate: subscriptionDate,
      expiryDate: expiryDate,
      autoRenew: true
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: `Successfully upgraded to ${planDetails.name} plan`,
      subscription: user.subscription
    });
  } catch (error) {
    res.status(500).json({ message: 'Error upgrading subscription', error: error.message });
  }
};
