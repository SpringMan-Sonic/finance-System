import express from 'express';
import { body } from 'express-validator';
import {
  getRecords,
  getRecord,
  createRecord,
  updateRecord,
  deleteRecord,
  bulkCreateRecords,
  getCategories
} from '../controllers/recordController.js';
import { authenticate, checkPermission } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Validation rules
const createRecordValidation = [
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than 0'),
  body('type')
    .isIn(['income', 'expense'])
    .withMessage('Type must be either income or expense'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required'),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array')
];

const updateRecordValidation = [
  body('amount')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than 0'),
  body('type')
    .optional()
    .isIn(['income', 'expense'])
    .withMessage('Type must be either income or expense'),
  body('category')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Category cannot be empty'),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array')
];

// Routes
router.get('/categories', getCategories);
router.get('/', checkPermission('read:records'), getRecords);
router.get('/:id', checkPermission('read:records'), getRecord);
router.post('/', checkPermission('create:records'), createRecordValidation, validate, createRecord);
router.post('/bulk', checkPermission('create:records'), bulkCreateRecords);
router.put('/:id', checkPermission('update:records'), updateRecordValidation, validate, updateRecord);
router.delete('/:id', checkPermission('delete:records'), deleteRecord);

export default router;