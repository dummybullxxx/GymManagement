const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/booking.controller');

router.use(protect);

router.post('/', ctrl.createBooking);
router.get('/my', ctrl.getUserBookings);
router.get('/user/:userId', authorize('admin', 'coach'), ctrl.getUserBookings);
router.get('/class/:classId', authorize('admin', 'coach'), ctrl.getClassBookings);
router.patch('/:id/cancel', ctrl.cancelBooking);

module.exports = router;
