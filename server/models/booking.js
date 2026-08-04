const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true, index: true },
  status: { type: String, enum: ['CONFIRMED', 'WAITLISTED', 'ATTENDED', 'CANCELLED'], default: 'CONFIRMED' },
  qrTokenHash: { type: String },
  checkedInAt: { type: Date }
}, { timestamps: true });

// Prevent duplicate active bookings per user per class
BookingSchema.index(
  { userId: 1, classId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['CONFIRMED', 'WAITLISTED'] } } }
);

module.exports = mongoose.model('Booking', BookingSchema);
