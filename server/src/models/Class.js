const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, min: 0, max: 6, required: true }, // 0=Sun, 6=Sat
    startTime: { type: String, required: true }, // "HH:MM"
    endTime: { type: String, required: true },
  },
  { _id: false }
);

const classSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sport: {
      type: String,
      enum: ['BJJ', 'Muay Thai', 'Boxing', 'MMA', 'Wrestling', 'Kickboxing', 'Judo', 'Other'],
      required: true,
    },
    description: { type: String },
    coach: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    schedule: [scheduleSchema],
    maxCapacity: { type: Number, required: true, min: 1, default: 20 },
    location: { type: String, default: 'Main Gym Floor' },
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced', 'all'], default: 'all' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Class', classSchema);
