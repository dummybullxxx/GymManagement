const Attendance = require('../models/Attendance');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const { verifyDynamicQrToken } = require('../utils/qrToken');

// Covers both UTC YYYY-MM-DD bookings (from ISO date strings) and local-timezone midnight bookings
const getTodayBookingWindow = () => {
  const now = new Date();
  const localStart = new Date(now);
  localStart.setHours(0, 0, 0, 0);
  const localEnd = new Date(localStart);
  localEnd.setDate(localEnd.getDate() + 1);

  const utcStart = new Date(now.toISOString().slice(0, 10));
  const utcEnd = new Date(utcStart);
  utcEnd.setUTCDate(utcEnd.getUTCDate() + 1);

  return {
    $gte: new Date(Math.min(localStart.getTime(), utcStart.getTime())),
    $lt: new Date(Math.max(localEnd.getTime(), utcEnd.getTime())),
  };
};

// QR check-in: athlete scans their QR code at the gym (or coach scans on their behalf)
// Supports both Anti-Fraud Dynamic TOTP tokens and legacy static tokens
exports.qrCheckIn = async (req, res) => {
  try {
    const { qrToken, classId } = req.body;
    if (!qrToken) {
      return res.status(400).json({ message: 'QR token is required' });
    }

    let user = null;
    let verificationType = 'static';
    let tokenAgeSeconds = null;

    // 1. Check for Anti-Fraud Dynamic QR token
    if (qrToken.startsWith('gym_totp_v1.')) {
      const result = verifyDynamicQrToken(qrToken);
      if (!result.isValid) {
        return res.status(400).json({
          message: result.reason || 'Invalid or expired dynamic QR token',
          antiFraudFailed: true,
        });
      }
      user = await User.findById(result.userId);
      verificationType = 'dynamic_totp';
      tokenAgeSeconds = result.ageSeconds;
    } else {
      // 2. Fallback to legacy static token
      user = await User.findOne({ qrToken });
    }

    if (!user || !user.isActive) {
      return res.status(404).json({ message: 'Invalid or unrecognized QR token' });
    }

    // Verify active subscription
    const activeSub = await Subscription.findOne({
      user: user._id,
      status: 'active',
      endDate: { $gte: new Date() },
      paymentStatus: 'paid',
    });
    if (!activeSub) {
      return res.status(403).json({ message: `${user.name} does not have an active subscription` });
    }

    let booking = null;
    if (classId) {
      booking = await Booking.findOne({
        user: user._id,
        class: classId,
        classDate: getTodayBookingWindow(),
        status: 'confirmed',
      });

      if (!booking) {
        return res.status(404).json({ message: `No confirmed booking found for ${user.name} in this class today` });
      }
    }

    const attendance = await Attendance.create({
      user: user._id,
      class: classId || undefined,
      booking: booking?._id,
      checkInMethod: 'qr',
      checkedInBy: req.user._id,
      notes: verificationType === 'dynamic_totp'
        ? `Anti-Fraud Verified (Live Dynamic TOTP, age: ${tokenAgeSeconds}s)`
        : 'Legacy Static QR check-in',
    });

    if (booking) {
      booking.status = 'attended';
      await booking.save();
    }

    await attendance.populate('user', 'name email');
    res.status(201).json({
      message: `${user.name} checked in successfully (${verificationType === 'dynamic_totp' ? 'Anti-Fraud Dynamic QR' : 'Static QR'})`,
      attendance,
      verificationType,
      tokenAgeSeconds,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Manual check-in by coach/admin
exports.manualCheckIn = async (req, res) => {
  try {
    const { userId, classId, notes } = req.body;

    const user = await User.findById(userId);
    if (!user || !user.isActive) return res.status(404).json({ message: 'User not found' });

    const activeSub = await Subscription.findOne({
      user: userId,
      status: 'active',
      endDate: { $gte: new Date() },
      paymentStatus: 'paid',
    });
    if (!activeSub) {
      return res.status(403).json({ message: `${user.name} does not have an active subscription` });
    }

    let booking = null;
    if (classId) {
      booking = await Booking.findOneAndUpdate(
        { user: userId, class: classId, classDate: getTodayBookingWindow(), status: 'confirmed' },
        { status: 'attended' },
        { new: true }
      );
    }

    const attendance = await Attendance.create({
      user: userId,
      class: classId || undefined,
      booking: booking?._id,
      checkInMethod: 'manual',
      checkedInBy: req.user._id,
      notes,
    });

    await attendance.populate('user', 'name email');
    res.status(201).json({ attendance });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAttendanceHistory = async (req, res) => {
  try {
    const { userId, classId, from, to, page = 1, limit = 30 } = req.query;
    const filter = {};

    if (userId) filter.user = userId;
    if (classId) filter.class = classId;
    if (from || to) {
      filter.checkInTime = {};
      if (from) filter.checkInTime.$gte = new Date(from);
      if (to) filter.checkInTime.$lte = new Date(to);
    }

    const records = await Attendance.find(filter)
      .populate('user', 'name email')
      .populate('class', 'name sport')
      .populate('checkedInBy', 'name')
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort({ checkInTime: -1 });

    const total = await Attendance.countDocuments(filter);
    res.json({ records, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getMyAttendance = async (req, res) => {
  try {
    const { from, to, page = 1, limit = 30 } = req.query;
    const filter = { user: req.user._id };

    if (from || to) {
      filter.checkInTime = {};
      if (from) filter.checkInTime.$gte = new Date(from);
      if (to) filter.checkInTime.$lte = new Date(to);
    }

    const records = await Attendance.find(filter)
      .populate('class', 'name sport')
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort({ checkInTime: -1 });

    const total = await Attendance.countDocuments(filter);
    res.json({ records, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
