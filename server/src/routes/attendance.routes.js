const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/attendance.controller');

router.use(protect);

router.post('/qr-checkin', authorize('admin', 'coach'), ctrl.qrCheckIn);
router.post('/manual-checkin', authorize('admin', 'coach'), ctrl.manualCheckIn);
router.get('/my', ctrl.getMyAttendance);
router.get('/history', authorize('admin', 'coach'), ctrl.getAttendanceHistory);

module.exports = router;
