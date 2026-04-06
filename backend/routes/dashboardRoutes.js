import express from 'express';
import {
  getDashboardSummary,
  getCategoryBreakdown,
  getRecentActivity,
  getMonthlyTrends,
  getWeeklyTrends,
  getTopCategories
} from '../controllers/dashboardController.js';
import { authenticate, checkPermission } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Routes
router.get('/summary', checkPermission('read:dashboard'), getDashboardSummary);
router.get('/category-breakdown', checkPermission('read:dashboard'), getCategoryBreakdown);
router.get('/recent-activity', checkPermission('read:dashboard'), getRecentActivity);
router.get('/monthly-trends', checkPermission('read:analytics'), getMonthlyTrends);
router.get('/weekly-trends', checkPermission('read:analytics'), getWeeklyTrends);
router.get('/top-categories', checkPermission('read:analytics'), getTopCategories);

export default router;