const Booking = require('../models/Booking');
const Class = require('../models/Class');
const Subscription = require('../models/Subscription');

const getDateRange = (dateStr) => {
  const date = new Date(dateStr);
  const next = new Date(date);
  next.setDate(next.getDate() + 1);
  return { $gte: date, $lt: next };
};

exports.createBooking = async (req, res) => {
  try {
    const { classId, classDate } = req.body;
    const userId = req.user._id;

    // Verify active subscription
    const activeSub = await Subscription.findOne({
      user: userId,
      status: 'active',
      endDate: { $gte: new Date() },
      paymentStatus: 'paid',
    });
    if (!activeSub) {
      return res.status(403).json({ message: 'Active subscription required to book a class' });
    }

    const gymClass = await Class.findById(classId);
    if (!gymClass || !gymClass.isActive) {
      return res.status(404).json({ message: 'Class not found or inactive' });
    }

    const classDateObj = new Date(classDate);

    // Check capacity
    const bookedCount = await Booking.countDocuments({
      class: classId,
      classDate: getDateRange(classDate),
      status: { $in: ['confirmed', 'attended'] },
    });

    if (bookedCount >= gymClass.maxCapacity) {
      return res.status(409).json({ message: 'Class is full, no available slots' });
    }

    const booking = await Booking.create({
      class: classId,
      user: userId,
      classDate: classDateObj,
    });

    await booking.populate([{ path: 'class', select: 'name sport maxCapacity' }, { path: 'user', select: 'name email' }]);
    res.status(201).json({ booking });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'You already have a booking for this class on this date' });
    res.status(400).json({ message: err.message });
  }
};

exports.getUserBookings = async (req, res) => {
  try {
    const userId = req.params.userId || req.user._id;
    const { status, from, to, page = 1, limit = 20 } = req.query;

    const filter = { user: userId };
    if (status) filter.status = status;
    if (from || to) {
      filter.classDate = {};
      if (from) filter.classDate.$gte = new Date(from);
      if (to) filter.classDate.$lte = new Date(to);
    }

    const bookings = await Booking.find(filter)
      .populate('class', 'name sport location')
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort({ classDate: -1 });

    const total = await Booking.countDocuments(filter);
    res.json({ bookings, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getClassBookings = async (req, res) => {
  try {
    const { date, status } = req.query;
    const filter = { class: req.params.classId };
    if (date) filter.classDate = getDateRange(date);
    if (status) filter.status = status;

    const bookings = await Booking.find(filter)
      .populate('user', 'name email phone')
      .sort({ createdAt: 1 });

    res.json({ bookings, count: bookings.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (req.user.role === 'athlete' && String(booking.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (booking.status !== 'confirmed') {
      return res.status(400).json({ message: `Cannot cancel a booking with status '${booking.status}'` });
    }

    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    booking.cancelReason = req.body.reason || '';
    await booking.save();

    res.json({ booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
