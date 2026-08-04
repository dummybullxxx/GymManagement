const Class = require('../models/Class');
const Booking = require('../models/Booking');

exports.createClass = async (req, res) => {
  try {
    const gymClass = await Class.create(req.body);
    await gymClass.populate('coach', 'name email');
    res.status(201).json({ class: gymClass });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getClasses = async (req, res) => {
  try {
    const { sport, coachId, level, isActive = 'true' } = req.query;
    const filter = { isActive: isActive === 'true' };
    if (sport) filter.sport = sport;
    if (coachId) filter.coach = coachId;
    if (level) filter.level = level;

    const classes = await Class.find(filter)
      .populate('coach', 'name email')
      .sort({ sport: 1, name: 1 });

    res.json({ classes });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getClassById = async (req, res) => {
  try {
    const gymClass = await Class.findById(req.params.id).populate('coach', 'name email');
    if (!gymClass) return res.status(404).json({ message: 'Class not found' });
    res.json({ class: gymClass });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateClass = async (req, res) => {
  try {
    const gymClass = await Class.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('coach', 'name email');
    if (!gymClass) return res.status(404).json({ message: 'Class not found' });
    res.json({ class: gymClass });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteClass = async (req, res) => {
  try {
    const gymClass = await Class.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!gymClass) return res.status(404).json({ message: 'Class not found' });
    res.json({ message: 'Class deactivated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getClassCapacity = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: 'date query param required (YYYY-MM-DD)' });

    const gymClass = await Class.findById(req.params.id);
    if (!gymClass) return res.status(404).json({ message: 'Class not found' });

    const classDate = new Date(date);
    const nextDay = new Date(classDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const bookedCount = await Booking.countDocuments({
      class: req.params.id,
      classDate: { $gte: classDate, $lt: nextDay },
      status: { $in: ['confirmed', 'attended'] },
    });

    res.json({
      maxCapacity: gymClass.maxCapacity,
      bookedCount,
      availableSlots: gymClass.maxCapacity - bookedCount,
      isFull: bookedCount >= gymClass.maxCapacity,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
