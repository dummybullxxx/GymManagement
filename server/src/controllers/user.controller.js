const crypto = require('crypto');
const User = require('../models/User');
const Subscription = require('../models/Subscription');

exports.getAllUsers = async (req, res) => {
  try {
    const { role, isActive, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const users = await User.find(filter)
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(filter);
    res.json({ users, total, page: Number(page), totalPages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const allowed = ['name', 'phone', 'dateOfBirth', 'sports', 'profilePicture'];
    if (req.user.role === 'admin') allowed.push('role', 'isActive');

    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deactivateUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User deactivated', user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getUserQr = async (req, res) => {
  try {
    const targetId = req.params.id || req.user._id;
    // Athletes can only get their own QR
    if (req.user.role === 'athlete' && String(req.user._id) !== String(targetId)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const user = await User.findById(targetId).select('qrToken name');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ qrToken: user.qrToken, userId: user._id, name: user.name });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.regenerateQr = async (req, res) => {
  try {
    const qrToken = crypto.randomBytes(32).toString('hex');
    const user = await User.findByIdAndUpdate(req.params.id, { qrToken }, { new: true }).select('qrToken name');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ qrToken: user.qrToken, userId: user._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getUserSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findOne({
      user: req.params.id,
      status: 'active',
      endDate: { $gte: new Date() },
    }).populate('plan');
    res.json({ subscription: subscription || null });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
