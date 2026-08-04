const MembershipPlan = require('../models/MembershipPlan');
const Subscription = require('../models/Subscription');
const moment = require('moment');

// Plans
exports.createPlan = async (req, res) => {
  try {
    const plan = await MembershipPlan.create(req.body);
    res.status(201).json({ plan });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getPlans = async (req, res) => {
  try {
    const plans = await MembershipPlan.find({ isActive: true }).sort({ price: 1 });
    res.json({ plans });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updatePlan = async (req, res) => {
  try {
    const plan = await MembershipPlan.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!plan) return res.status(404).json({ message: 'Plan not found' });
    res.json({ plan });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deletePlan = async (req, res) => {
  try {
    const plan = await MembershipPlan.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!plan) return res.status(404).json({ message: 'Plan not found' });
    res.json({ message: 'Plan deactivated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Subscriptions
exports.assignSubscription = async (req, res) => {
  try {
    const { userId, planId, startDate, paymentStatus } = req.body;

    const plan = await MembershipPlan.findById(planId);
    if (!plan || !plan.isActive) return res.status(404).json({ message: 'Plan not found or inactive' });

    const start = moment(startDate || new Date()).startOf('day');
    const end = start.clone().add(plan.durationDays, 'days');

    // Cancel any existing active subscription
    await Subscription.updateMany(
      { user: userId, status: 'active' },
      { status: 'cancelled' }
    );

    const subscription = await Subscription.create({
      user: userId,
      plan: planId,
      startDate: start.toDate(),
      endDate: end.toDate(),
      paymentStatus: paymentStatus || 'paid',
      status: 'active',
    });

    await subscription.populate('plan');
    res.status(201).json({ subscription });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getSubscriptions = async (req, res) => {
  try {
    const { userId, status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (userId) filter.user = userId;
    if (status) filter.status = status;

    const subscriptions = await Subscription.find(filter)
      .populate('user', 'name email')
      .populate('plan', 'name price durationDays')
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const total = await Subscription.countDocuments(filter);
    res.json({ subscriptions, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.cancelSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled' },
      { new: true }
    );
    if (!subscription) return res.status(404).json({ message: 'Subscription not found' });
    res.json({ subscription });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.checkSubscriptionStatus = async (req, res) => {
  try {
    const subscription = await Subscription.findOne({
      user: req.params.userId,
      status: 'active',
      endDate: { $gte: new Date() },
      paymentStatus: 'paid',
    }).populate('plan');

    res.json({ isActive: !!subscription, subscription: subscription || null });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
