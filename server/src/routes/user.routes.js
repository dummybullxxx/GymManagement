const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/user.controller');

router.use(protect);

router.get('/', authorize('admin', 'coach'), ctrl.getAllUsers);
router.get('/me/passport', ctrl.getMyPassport);
router.put('/me/passport', ctrl.updateMyPassport);
router.get('/me/dynamic-qr', ctrl.getDynamicQr);
router.get('/me/qr', ctrl.getUserQr);
router.get('/:id/dynamic-qr', authorize('admin', 'coach'), ctrl.getDynamicQr);
router.get('/:id', ctrl.getUserById);
router.put('/:id', ctrl.updateUser);
router.delete('/:id', authorize('admin'), ctrl.deactivateUser);
router.get('/:id/qr', authorize('admin', 'coach'), ctrl.getUserQr);
router.post('/:id/qr/regenerate', authorize('admin'), ctrl.regenerateQr);
router.get('/:id/subscription', ctrl.getUserSubscription);

module.exports = router;
