require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');
const MembershipPlan = require('./src/models/MembershipPlan');
const Class = require('./src/models/Class');
const Subscription = require('./src/models/Subscription');
const crypto = require('crypto');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  await Promise.all([
    User.deleteMany({}),
    MembershipPlan.deleteMany({}),
    Class.deleteMany({}),
    Subscription.deleteMany({}),
  ]);

  // Users
  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@gym.com',
    password: 'Admin1234!',
    role: 'admin',
    qrToken: crypto.randomBytes(32).toString('hex'),
  });

  const coach1 = await User.create({
    name: 'John Silva',
    email: 'coach.bjj@gym.com',
    password: 'Coach1234!',
    role: 'coach',
    sports: ['BJJ', 'MMA'],
    qrToken: crypto.randomBytes(32).toString('hex'),
  });

  const coach2 = await User.create({
    name: 'Mike Santos',
    email: 'coach.mt@gym.com',
    password: 'Coach1234!',
    role: 'coach',
    sports: ['Muay Thai', 'Boxing'],
    qrToken: crypto.randomBytes(32).toString('hex'),
  });

  const athlete1 = await User.create({
    name: 'Alex Nguyen',
    email: 'athlete1@gym.com',
    password: 'Athlete1234!',
    role: 'athlete',
    sports: ['BJJ'],
    qrToken: crypto.randomBytes(32).toString('hex'),
  });

  const athlete2 = await User.create({
    name: 'Sarah Lee',
    email: 'athlete2@gym.com',
    password: 'Athlete1234!',
    role: 'athlete',
    sports: ['Muay Thai', 'Boxing'],
    qrToken: crypto.randomBytes(32).toString('hex'),
  });

  // Membership Plans
  const plans = await MembershipPlan.insertMany([
    { name: 'Monthly Basic', durationDays: 30, price: 50, features: ['Unlimited gym access', '2 classes/week'] },
    { name: 'Monthly Premium', durationDays: 30, price: 80, features: ['Unlimited gym access', 'Unlimited classes', 'QR check-in'] },
    { name: 'Quarterly Premium', durationDays: 90, price: 200, features: ['Unlimited gym access', 'Unlimited classes', 'QR check-in', '1 PT session/month'] },
    { name: 'Annual Gold', durationDays: 365, price: 700, features: ['Unlimited gym access', 'Unlimited classes', 'QR check-in', 'Monthly PT session', 'Gear discount'] },
  ]);

  // Classes
  await Class.insertMany([
    {
      name: 'BJJ Fundamentals',
      sport: 'BJJ',
      coach: coach1._id,
      schedule: [{ dayOfWeek: 1, startTime: '18:00', endTime: '19:30' }, { dayOfWeek: 3, startTime: '18:00', endTime: '19:30' }],
      maxCapacity: 20,
      level: 'beginner',
    },
    {
      name: 'BJJ Open Mat',
      sport: 'BJJ',
      coach: coach1._id,
      schedule: [{ dayOfWeek: 6, startTime: '10:00', endTime: '12:00' }],
      maxCapacity: 20,
      level: 'all',
    },
    {
      name: 'Muay Thai Striking',
      sport: 'Muay Thai',
      coach: coach2._id,
      schedule: [{ dayOfWeek: 2, startTime: '17:30', endTime: '19:00' }, { dayOfWeek: 4, startTime: '17:30', endTime: '19:00' }],
      maxCapacity: 15,
      level: 'all',
    },
    {
      name: 'Boxing Sparring',
      sport: 'Boxing',
      coach: coach2._id,
      schedule: [{ dayOfWeek: 5, startTime: '18:00', endTime: '19:30' }],
      maxCapacity: 12,
      level: 'intermediate',
    },
    {
      name: 'MMA Advanced',
      sport: 'MMA',
      coach: coach1._id,
      schedule: [{ dayOfWeek: 2, startTime: '19:30', endTime: '21:00' }, { dayOfWeek: 5, startTime: '19:30', endTime: '21:00' }],
      maxCapacity: 16,
      level: 'advanced',
    },
  ]);

  // Active subscriptions for athletes
  const premiumPlan = plans[1];
  const now = new Date();
  const end = new Date(now);
  end.setDate(end.getDate() + 30);

  await Subscription.insertMany([
    { user: athlete1._id, plan: premiumPlan._id, startDate: now, endDate: end, status: 'active', paymentStatus: 'paid' },
    { user: athlete2._id, plan: premiumPlan._id, startDate: now, endDate: end, status: 'active', paymentStatus: 'paid' },
  ]);

  console.log('Seed complete!');
  console.log('Admin:   admin@gym.com / Admin1234!');
  console.log('Coach:   coach.bjj@gym.com / Coach1234!');
  console.log('Coach:   coach.mt@gym.com / Coach1234!');
  console.log('Athlete: athlete1@gym.com / Athlete1234!');
  console.log('Athlete: athlete2@gym.com / Athlete1234!');

  await mongoose.disconnect();
}

seed().catch((err) => { console.error(err); process.exit(1); });
