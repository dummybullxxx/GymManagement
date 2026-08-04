const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    checkInTime: { type: Date, default: Date.now },
    checkInMethod: { type: String, enum: ['qr', 'manual'], required: true },
    checkedInBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // coach/admin for manual check-in
    notes: { type: String },
  },
  { timestamps: true }
);

attendanceSchema.index({ user: 1, checkInTime: -1 });
attendanceSchema.index({ class: 1, checkInTime: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
