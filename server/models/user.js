const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, index: true },
  passwordHash: { type: String, required: true },
  fullName: { type: String, required: true },
  role: { type: String, enum: ['ADMIN', 'COACH', 'ATHLETE'], default: 'ATHLETE' },
  currentRanks: [{
    discipline: { type: String, enum: ['BJJ', 'Muay Thai', 'MMA', 'Judo'], required: true },
    belt: { type: String, default: 'White' },
    stripes: { type: Number, default: 0, min: 0, max: 4 },
    lastPromotedAt: { type: Date, default: Date.now }
  }],
  stats: {
    totalClassesAttended: { type: Number, default: 0 },
    totalMatHours: { type: Number, default: 0 }
  }
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);

