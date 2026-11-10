const mongoose = require('mongoose');
const ProgressRecord = require('../models/ProgressRecord');
const Attendance = require('../models/Attendance');

exports.createRecord = async (req, res) => {
  try {
    const { userId, sport, level, notes, date } = req.body;
    const record = await ProgressRecord.create({
      user: userId,
      sport,
      level,
      notes,
      date: date || new Date(),
      recordedBy: req.user._id,
    });
    await record.populate([{ path: 'user', select: 'name' }, { path: 'recordedBy', select: 'name' }]);
    res.status(201).json({ record });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getUserProgress = async (req, res) => {
  try {
    const { sport } = req.query;
    const filter = { user: req.params.userId };
    if (sport) filter.sport = sport;

    const records = await ProgressRecord.find(filter)
      .populate('recordedBy', 'name')
      .sort({ date: -1 });

    let userIdObj = null;
    try {
      userIdObj = new mongoose.Types.ObjectId(req.params.userId);
    } catch {
      userIdObj = null;
    }

    // Compute attendance stats per sport
    const attendanceStats = userIdObj
      ? await Attendance.aggregate([
          { $match: { user: userIdObj } },
          {
            $lookup: {
              from: 'classes',
              localField: 'class',
              foreignField: '_id',
              as: 'classInfo',
            },
          },
          { $unwind: { path: '$classInfo', preserveNullAndEmptyArrays: true } },
          {
            $group: {
              _id: '$classInfo.sport',
              totalSessions: { $sum: 1 },
              lastSession: { $max: '$checkInTime' },
            },
          },
        ])
      : [];

    res.json({ records, attendanceStats });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getDashboard = async (req, res) => {
  try {
    const userId = req.params.userId;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [totalSessions, recentSessions, latestProgress] = await Promise.all([
      Attendance.countDocuments({ user: userId }),
      Attendance.countDocuments({ user: userId, checkInTime: { $gte: thirtyDaysAgo } }),
      ProgressRecord.find({ user: userId }).sort({ date: -1 }).limit(5).populate('recordedBy', 'name'),
    ]);

    // Streak calculation
    const attendanceDates = await Attendance.find({ user: userId })
      .select('checkInTime')
      .sort({ checkInTime: -1 })
      .limit(100);

    let streak = 0;
    let current = new Date();
    current.setHours(0, 0, 0, 0);

    const uniqueDays = [...new Set(attendanceDates.map((a) => {
      const d = new Date(a.checkInTime);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    }))].sort((a, b) => b - a);

    for (const dayTs of uniqueDays) {
      if (dayTs === current.getTime()) {
        streak++;
        current.setDate(current.getDate() - 1);
      } else if (dayTs === current.getTime() - 86400000) {
        streak++;
        current = new Date(dayTs);
        current.setDate(current.getDate() - 1);
      } else {
        break;
      }
    }

    res.json({ totalSessions, recentSessions, streak, latestProgress });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateRecord = async (req, res) => {
  try {
    const record = await ProgressRecord.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate([{ path: 'user', select: 'name' }, { path: 'recordedBy', select: 'name' }]);
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json({ record });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteRecord = async (req, res) => {
  try {
    const record = await ProgressRecord.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Record deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
