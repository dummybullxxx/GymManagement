const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/user.controller');

router.use(protect);

router.get('/', authorize('admin'), ctrl.getAllUsers);
router.get('/me/qr', ctrl.getUserQr);
router.get('/:id', ctrl.getUserById);
router.put('/:id', ctrl.updateUser);
router.delete('/:id', authorize('admin'), ctrl.deactivateUser);
router.get('/:id/qr', authorize('admin', 'coach'), ctrl.getUserQr);
router.post('/:id/qr/regenerate', authorize('admin'), ctrl.regenerateQr);
router.get('/:id/subscription', ctrl.getUserSubscription);

module.exports = router;
