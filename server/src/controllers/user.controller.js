const crypto = require('crypto');
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const Attendance = require('../models/Attendance');
const { generateDynamicQrToken, CLIENT_ROTATION_INTERVAL_SECONDS } = require('../utils/qrToken');

exports.getAllUsers = async (req, res) => {
  try {
    const { role, isActive, search, q, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    // Coaches can only access athlete profiles for privacy and safety
    if (req.user?.role === 'coach') {
      filter.role = 'athlete';
    }

    const term = (search || q || '').trim();
    if (term) {
      filter.$or = [
        { name: { $regex: term, $options: 'i' } },
        { email: { $regex: term, $options: 'i' } },
        { phone: { $regex: term, $options: 'i' } },
        { passportId: { $regex: term, $options: 'i' } },
      ];
    }

    const users = await User.find(filter)
      .select('-password')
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
    // Only admins or the account owner can update
    if (req.user.role !== 'admin' && String(req.user._id) !== String(req.params.id)) {
      return res.status(403).json({ message: 'Access denied: You can only edit your own profile' });
    }

    if (String(req.user._id) === String(req.params.id) && req.body.isActive === false) {
      return res.status(400).json({ message: 'You cannot deactivate your own account' });
    }

    const allowed = [
      'name', 'phone', 'dateOfBirth', 'gender', 'sports', 'profilePicture',
      'height', 'weight', 'weightClass', 'bloodType', 'bio', 'trainingTime',
      'beltRanks', 'emergencyContact'
    ];
    if (req.user.role === 'admin') allowed.push('role', 'isActive');

    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    Object.assign(user, updates);
    await user.save();

    res.json({ message: 'User updated successfully', user });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

/**
 * Retrieves the full Athlete Passport dossier with subscription & attendance context.
 */
exports.getMyPassport = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Ensure passportId exists
    if (!user.passportId) {
      user.passportId = `ATH-${user._id.toString().slice(-6).toUpperCase()}`;
      await user.save();
    }

    const [subscription, totalSessions] = await Promise.all([
      Subscription.findOne({
        user: user._id,
        status: 'active',
        endDate: { $gte: new Date() },
      }).populate('plan'),
      Attendance.countDocuments({ user: user._id }),
    ]);

    res.json({
      passport: user,
      subscription: subscription || null,
      stats: {
        totalSessions,
        age: user.age,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Updates the athlete's own passport details.
 */
exports.updateMyPassport = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const allowed = [
      'name', 'phone', 'dateOfBirth', 'gender', 'sports', 'profilePicture',
      'height', 'weight', 'weightClass', 'bloodType', 'bio', 'trainingTime',
      'beltRanks', 'emergencyContact'
    ];

    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    });

    await user.save();

    res.json({
      message: "Athlete Passport updated successfully",
      passport: user,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deactivateUser = async (req, res) => {
  try {
    if (String(req.user._id) === String(req.params.id)) {
      return res.status(400).json({ message: 'You cannot deactivate your own account' });
    }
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

/**
 * Generates an anti-fraud dynamic rotating QR token (TOTP / ephemeral HMAC token).
 * Rotates every 30s to prevent screenshot fraud / unauthorized entry sharing.
 */
exports.getDynamicQr = async (req, res) => {
  try {
    const targetId = req.params.id || req.user._id;
    if (req.user.role === 'athlete' && String(req.user._id) !== String(targetId)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const user = await User.findById(targetId).select('name qrToken');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const dynamicData = generateDynamicQrToken(user._id);

    res.json({
      name: user.name,
      userId: user._id,
      qrToken: dynamicData.token,
      expiresIn: dynamicData.expiresIn,
      maxValiditySeconds: dynamicData.maxValiditySeconds,
      generatedAt: dynamicData.generatedAt,
      isDynamic: true,
      staticFallbackToken: user.qrToken,
    });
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
