const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/membership.controller');

// Plans
router.get('/plans', protect, ctrl.getPlans);
router.post('/plans', protect, authorize('admin'), ctrl.createPlan);
router.put('/plans/:id', protect, authorize('admin'), ctrl.updatePlan);
router.delete('/plans/:id', protect, authorize('admin'), ctrl.deletePlan);

// Subscriptions
router.get('/subscriptions', protect, authorize('admin'), ctrl.getSubscriptions);
router.post('/subscriptions', protect, authorize('admin'), ctrl.assignSubscription);
router.delete('/subscriptions/:id', protect, authorize('admin'), ctrl.cancelSubscription);
router.get('/subscriptions/status/:userId', protect, ctrl.checkSubscriptionStatus);

module.exports = router;
