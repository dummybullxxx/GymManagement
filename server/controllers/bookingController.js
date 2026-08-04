const Booking = require('../models/booking');
const Class = require('../models/class');
const Subscription = require('../models/subscription');
const moment = require('moment');

exports.createBooking = async (req, res) => {
  const { classId } = req.body;
  const userId = req.user.id;

  try {
    // 1. Verify Active Subscription & Check Weekly Allowance Limit
    const sub = await Subscription.findOne({ userId, status: 'ACTIVE' });
    if (!sub) return res.status(403).json({ message: 'No active subscription found.' });

    if (sub.weeklyLimit !== null) {
      const startOfWeek = moment().startOf('isoWeek').toDate();
      const endOfWeek = moment().endOf('isoWeek').toDate();

      const weeklyBookings = await Booking.countDocuments({
        userId,
        status: { $in: ['CONFIRMED', 'ATTENDED'] },
        createdAt: { $gte: startOfWeek, $lte: endOfWeek }
      });

      if (weeklyBookings >= sub.weeklyLimit) {
        return res.status(400).json({ 
          message: `Weekly limit reached (${sub.weeklyLimit} classes/week limit on your plan).` 
        });
      }
    }

    // 2. Atomic Slot Reservation (Prevents Overbooking Race Conditions)
    const updatedClass = await Class.findOneAndUpdate(
      { 
        _id: classId, 
        $expr: { $lt: ["$currentBookedCount", "$maxCapacity"] } 
      },
      { $inc: { currentBookedCount: 1 } },
      { new: true }
    );

    let bookingStatus = 'CONFIRMED';
    if (!updatedClass) {
      // Capacity is full -> Assign to Waitlist
      bookingStatus = 'WAITLISTED';
    }

    // 3. Create Booking Entry
    const booking = await Booking.create({ userId, classId, status: bookingStatus });
    res.status(201).json({ success: true, booking, isWaitlisted: bookingStatus === 'WAITLISTED' });

  } catch (error) {
    res.status(500).json({ message: 'Booking failed', error: error.message });
  }
};

