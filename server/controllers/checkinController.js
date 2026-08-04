const Booking = require('../models/booking');
const User = require('../models/user');
const jwt = require('jsonwebtoken');

// 1. Generate short-lived (30s) QR Token Payload for Athlete
exports.generateQRPayload = async (req, res) => {
  const { bookingId } = req.params;
  const token = jwt.sign(
    { bookingId, userId: req.user.id },
    process.env.JWT_SECRET,
    { expiresIn: '30s' } // Expires in 30s to prevent screenshot fraud
  );
  res.json({ qrToken: token });
};

// 2. Front Desk Tablet Scans & Verifies Payload
exports.processCheckIn = async (req, res) => {
  const { qrToken } = req.body;

  try {
    const decoded = jwt.verify(qrToken, process.env.JWT_SECRET);
    
    const booking = await Booking.findById(decoded.bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.status === 'ATTENDED') return res.status(400).json({ message: 'Already Checked In' });

    // Mark Attended & Increment Athlete's Mat Hours
    booking.status = 'ATTENDED';
    booking.checkedInAt = new Date();
    await booking.save();

    await User.findByIdAndUpdate(decoded.userId, {
      $inc: { 'stats.totalClassesAttended': 1, 'stats.totalMatHours': 1.5 }
    });

    res.json({ success: true, message: 'Check-in Successful! Welcome to class.' });

  } catch (err) {
    res.status(400).json({ message: 'Expired or Invalid QR Code Token.' });
  }
};