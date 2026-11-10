const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Load environment variables reliably regardless of working directory
dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const connectDB = require('./src/config/database');

const app = express();

connectDB();

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || !process.env.CLIENT_URL || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    // Allow Vercel, Netlify, and Render preview domains
    if (/vercel\.app$/.test(origin) || /netlify\.app$/.test(origin) || /onrender\.com$/.test(origin)) {
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false, limit: '10mb' }));

app.use('/api/auth', require('./src/routes/auth.routes'));
app.use('/api/users', require('./src/routes/user.routes'));
app.use('/api/membership', require('./src/routes/membership.routes'));
app.use('/api/classes', require('./src/routes/class.routes'));
app.use('/api/bookings', require('./src/routes/booking.routes'));
app.use('/api/attendance', require('./src/routes/attendance.routes'));
app.use('/api/progress', require('./src/routes/progress.routes'));
app.use('/api/ai', require('./src/routes/ai.routes'));

app.get('/api/health', (_, res) => res.json({ status: 'ok', timestamp: new Date() }));

// If client/dist exists (production monorepo build), serve static assets and SPA fallback
const clientDistPath = path.join(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(clientDistPath, 'index.html'));
    }
    next();
  });
}

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
