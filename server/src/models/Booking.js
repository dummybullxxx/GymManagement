const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    classDate: { type: Date, required: true },
    status: { type: String, enum: ['confirmed', 'cancelled', 'attended', 'no-show'], default: 'confirmed' },
    cancelledAt: { type: Date },
    cancelReason: { type: String },
  },
  { timestamps: true }
);

bookingSchema.index({ class: 1, classDate: 1 });
bookingSchema.index({ user: 1, classDate: 1 });
// Prevent double-booking the same class on the same date
bookingSchema.index({ class: 1, user: 1, classDate: 1 }, { unique: true });

module.exports = mongoose.model('Booking', bookingSchema);
