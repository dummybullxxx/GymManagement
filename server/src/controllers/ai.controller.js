const User = require('../models/User');
const Attendance = require('../models/Attendance');
const ProgressRecord = require('../models/ProgressRecord');
const {
  generateGeminiRecoveryAdvice,
  askGemini,
  getGeminiConfig,
  saveGeminiKey,
  testGeminiConnection,
} = require('../services/gemini.service');

/**
 * Generates an AI-driven scientific recovery score and personalized training advisor
 * for the authenticated athlete.
 */
exports.getRecoveryAdvice = async (req, res) => {
  try {
    const userId = req.user._id;
    const { subjectiveInput } = req.body || {};

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    // Fetch past 14 days attendances
    const recentAttendances = await Attendance.find({
      user: userId,
      checkInTime: { $gte: fourteenDaysAgo },
    })
      .populate('class', 'name sport')
      .sort({ checkInTime: -1 });

    // Fetch recent progress records & coach notes
    const latestProgress = await ProgressRecord.find({ user: userId })
      .sort({ date: -1 })
      .limit(5);

    // Calculate current streak
    const attendanceDates = await Attendance.find({ user: userId })
      .select('checkInTime')
      .sort({ checkInTime: -1 })
      .limit(60);

    let streak = 0;
    let current = new Date();
    current.setHours(0, 0, 0, 0);

    const uniqueDays = [
      ...new Set(
        attendanceDates.map((a) => {
          const d = new Date(a.checkInTime);
          d.setHours(0, 0, 0, 0);
          return d.getTime();
        })
      ),
    ].sort((a, b) => b - a);

    for (const dayTs of uniqueDays) {
      if (dayTs === current.getTime()) {
        streak++;
        current.setDate(current.getDate() - 1);
      } else if (dayTs === current.getTime() - 86400000) {
        streak++;
        current = new Date(dayTs);
        current.setDate(current.getDate() - 1);
      } else {
        break;
      }
    }

    const advice = await generateGeminiRecoveryAdvice({
      user,
      recentAttendances,
      streak,
      latestProgress,
      subjectiveInput,
    });

    res.json({
      success: true,
      data: advice,
    });
  } catch (err) {
    console.error('Error generating AI recovery advice:', err);
    res.status(500).json({ message: err.message || 'Failed to generate recovery advice' });
  }
};

/**
 * Universal Gemini AI Q&A Chat for any authenticated user role (Admin, Coach, Athlete).
 */
exports.chatWithGemini = async (req, res) => {
  try {
    const { message, history } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'A prompt or question is required' });
    }

    const result = await askGemini({
      user: req.user,
      message: message.trim(),
      history: Array.isArray(history) ? history : [],
    });

    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    console.error('Error in chatWithGemini controller:', err);
    res.status(500).json({ message: err.message || 'Failed to process AI question' });
  }
};

/**
 * Checks current Gemini AI connection status, model, and whether API key is configured.
 */
exports.getAiStatus = async (req, res) => {
  try {
    const config = getGeminiConfig();
    const maskedKey = config.apiKey
      ? `${config.apiKey.slice(0, 6)}...${config.apiKey.slice(-4)}`
      : null;

    res.json({
      configured: config.isConfigured,
      keyMasked: maskedKey,
      model: config.model,
      engine: config.isConfigured ? `Gemini AI (${config.model})` : 'Intelligent Combat Knowledge Base (Offline Fallback)',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Saves and validates Gemini API key directly from UI.
 */
exports.configureAiKey = async (req, res) => {
  try {
    const { apiKey, model } = req.body || {};
    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length < 10) {
      return res.status(400).json({ message: 'A valid Google Gemini API key is required (e.g. starts with AIzaSy...)' });
    }

    const cleanKey = apiKey.trim();

    // Test the key against Google Gemini (auto-discovers supported model via ListModels)
    const testResult = await testGeminiConnection(cleanKey, model);
    if (!testResult.ok) {
      return res.status(400).json({
        message: `Google Gemini rejected key: ${testResult.message}`,
        details: testResult,
      });
    }

    // Persist verified key and discovered model to .env and memory
    saveGeminiKey(cleanKey, testResult.model || model || 'gemini-3.8-flash');

    res.json({
      success: true,
      message: `Gemini API key verified and connected (${testResult.model})!`,
      testResult,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
