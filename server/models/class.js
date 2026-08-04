const mongoose = require('mongoose');

const ClassSchema = new mongoose.Schema({
  title: { type: String, required: true },
  discipline: { type: String, enum: ['BJJ', 'Muay Thai', 'MMA', 'Judo'], required: true },
  instructorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startTime: { type: Date, required: true, index: true },
  endTime: { type: Date, required: true },
  maxCapacity: { type: Number, required: true, default: 20 },
  currentBookedCount: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Class', ClassSchema);