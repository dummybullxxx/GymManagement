const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    plan: { type: mongoose.Schema.Types.ObjectId, ref: 'MembershipPlan', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: ['active', 'expired', 'cancelled'], default: 'active' },
    paymentStatus: { type: String, enum: ['paid', 'pending', 'failed'], default: 'pending' },
    notes: { type: String },
  },
  { timestamps: true }
);

subscriptionSchema.index({ user: 1, status: 1 });
subscriptionSchema.index({ endDate: 1 });

subscriptionSchema.virtual('isValid').get(function () {
  return this.status === 'active' && this.endDate > new Date() && this.paymentStatus === 'paid';
});

module.exports = mongoose.model('Subscription', subscriptionSchema);
