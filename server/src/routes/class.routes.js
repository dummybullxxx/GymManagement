const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/class.controller');

router.use(protect);

router.get('/', ctrl.getClasses);
router.get('/:id', ctrl.getClassById);
router.get('/:id/capacity', ctrl.getClassCapacity);
router.post('/', authorize('admin'), ctrl.createClass);
router.put('/:id', authorize('admin', 'coach'), ctrl.updateClass);
router.delete('/:id', authorize('admin'), ctrl.deleteClass);

module.exports = router;
