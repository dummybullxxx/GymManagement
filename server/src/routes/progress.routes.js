const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/progress.controller');

router.use(protect);

router.post('/', authorize('admin', 'coach'), ctrl.createRecord);
router.get('/user/:userId', ctrl.getUserProgress);
router.get('/dashboard/:userId', ctrl.getDashboard);
router.put('/:id', authorize('admin', 'coach'), ctrl.updateRecord);
router.delete('/:id', authorize('admin'), ctrl.deleteRecord);

module.exports = router;
