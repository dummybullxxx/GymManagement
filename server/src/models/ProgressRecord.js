const mongoose = require('mongoose');

const BELT_LEVELS = {
  BJJ: ['White', 'Blue', 'Purple', 'Brown', 'Black'],
  Judo: ['White', 'Yellow', 'Orange', 'Green', 'Blue', 'Brown', 'Black'],
  Wrestling: ['Novice', 'Junior', 'Senior', 'Elite'],
  'Muay Thai': ['Beginner', 'Intermediate', 'Advanced', 'Fighter'],
  Boxing: ['Beginner', 'Amateur', 'Semi-Pro', 'Pro'],
  MMA: ['Beginner', 'Intermediate', 'Advanced', 'Fighter'],
  Kickboxing: ['Beginner', 'Intermediate', 'Advanced', 'Fighter'],
  Other: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
};

const progressRecordSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sport: {
      type: String,
      enum: ['BJJ', 'Muay Thai', 'Boxing', 'MMA', 'Wrestling', 'Kickboxing', 'Judo', 'Other'],
      required: true,
    },
    level: { type: String, required: true },
    sessionStreak: { type: Number, default: 0 },
    totalSessions: { type: Number, default: 0 },
    notes: { type: String },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

progressRecordSchema.index({ user: 1, sport: 1, date: -1 });

module.exports = mongoose.model('ProgressRecord', progressRecordSchema);
