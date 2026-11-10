const router = require('express').Router();
const { protect } = require('../middleware/auth');
const ctrl = require('../controllers/ai.controller');

// GET /api/ai/status (Check connection status & configured model - public safe check)
router.get('/status', ctrl.getAiStatus);

router.use(protect);

// POST /api/ai/configure-key (Save & test API key)
router.post('/configure-key', ctrl.configureAiKey);

// POST /api/ai/recovery-advisor (Athlete recovery assessment)
router.post('/recovery-advisor', ctrl.getRecoveryAdvice);

// POST /api/ai/chat (Available to ALL authenticated users: Admin, Coach, Athlete)
router.post('/chat', ctrl.chatWithGemini);

module.exports = router;
