const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const beltRankSchema = new mongoose.Schema(
  {
    sport: {
      type: String,
      enum: ['BJJ', 'Muay Thai', 'Boxing', 'MMA', 'Wrestling', 'Kickboxing', 'Judo', 'Other'],
      required: true,
    },
    rank: { type: String, required: true, trim: true }, // e.g. White, Blue, Purple, Novice, Amateur, Pro
    stripes: { type: Number, default: 0, min: 0, max: 4 },
    promotedAt: { type: Date, default: Date.now },
    certifiedBy: { type: String, trim: true },
  },
  { _id: false }
);

const trainingTimeSchema = new mongoose.Schema(
  {
    yearsExperience: { type: Number, default: 0, min: 0 },
    weeklyHours: { type: Number, default: 0, min: 0 },
    preferredTimeSlot: {
      type: String,
      enum: ['morning', 'afternoon', 'evening', 'flexible'],
      default: 'flexible',
    },
    startDate: { type: Date },
  },
  { _id: false }
);

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    phone: { type: String, match: [/^\d*$/, 'Emergency phone number must contain numbers only'], trim: true },
    relationship: { type: String, trim: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'coach', 'athlete'], default: 'athlete' },
    phone: { type: String, match: [/^\d*$/, 'Phone number must contain numbers only'], trim: true },
    dateOfBirth: {
      type: Date,
      validate: {
        validator: function (value) {
          if (!value) return true;
          const today = new Date();
          const birthDate = new Date(value);
          if (Number.isNaN(birthDate.getTime())) return false;
          let age = today.getFullYear() - birthDate.getFullYear();
          const m = today.getMonth() - birthDate.getMonth();
          if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
          }
          return age > 3;
        },
        message: 'User must be older than 3 years old',
      },
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'unspecified'],
      default: 'unspecified',
    },
    profilePicture: { type: String }, // Base64 data URI or image URL
    qrToken: { type: String, unique: true },
    sports: [{ type: String }],
    isActive: { type: Boolean, default: true },
    refreshToken: { type: String, select: false },

    // Athlete's Passport Dossier
    passportId: { type: String, unique: true, sparse: true },
    height: { type: Number, min: 50, max: 260 }, // in cm
    weight: { type: Number, min: 20, max: 300 }, // in kg
    weightClass: { type: String, trim: true }, // e.g., Featherweight, Welterweight
    bloodType: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'],
      default: 'unknown',
    },
    bio: { type: String, trim: true, maxlength: 500 },
    trainingTime: { type: trainingTimeSchema, default: () => ({}) },
    beltRanks: [beltRankSchema],
    emergencyContact: { type: emergencyContactSchema, default: () => ({}) },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: calculate age dynamically from dateOfBirth
userSchema.virtual('age').get(function () {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
});

userSchema.pre('save', async function () {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }

  // Auto-generate official athlete passport ID if missing
  if (!this.passportId && this._id) {
    this.passportId = `ATH-${this._id.toString().slice(-6).toUpperCase()}`;
  }

  // Auto-calculate combat weight class if weight provided and not manually set
  if (this.weight && !this.weightClass) {
    if (this.weight < 57) this.weightClass = 'Flyweight (<57kg)';
    else if (this.weight < 61) this.weightClass = 'Bantamweight (57-61kg)';
    else if (this.weight < 66) this.weightClass = 'Featherweight (61-66kg)';
    else if (this.weight < 70) this.weightClass = 'Lightweight (66-70kg)';
    else if (this.weight < 77) this.weightClass = 'Welterweight (70-77kg)';
    else if (this.weight < 84) this.weightClass = 'Middleweight (77-84kg)';
    else if (this.weight < 93) this.weightClass = 'Light Heavyweight (84-93kg)';
    else this.weightClass = 'Heavyweight (93kg+)';
  }
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject({ virtuals: true });
  delete obj.password;
  delete obj.refreshToken;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
