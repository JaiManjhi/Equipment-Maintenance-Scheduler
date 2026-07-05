import { body } from 'express-validator';
import { BUSINESS_TYPES, EMPLOYEE_RANGES } from '../constants/index.js';

const passwordRule = body('password')
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters')
  .matches(/[a-z]/)
  .withMessage('Password must contain a lowercase letter')
  .matches(/[A-Z]/)
  .withMessage('Password must contain an uppercase letter')
  .matches(/\d/)
  .withMessage('Password must contain a number');

export const registerValidator = [
  body('companyName').trim().isLength({ min: 2, max: 120 }).withMessage('Company name is required (2-120 chars)'),
  body('businessType').optional().isIn(BUSINESS_TYPES).withMessage('Invalid business type'),
  body('industry').optional().trim().isLength({ max: 80 }),
  body('employeeRange').optional().isIn(EMPLOYEE_RANGES).withMessage('Invalid employee range'),
  body('timezone').optional().trim().isLength({ max: 60 }),
  body('currency').optional().trim().isLength({ min: 3, max: 3 }).withMessage('Currency must be a 3-letter code'),
  body('firstName').trim().isLength({ min: 1, max: 60 }).withMessage('First name is required'),
  body('lastName').trim().isLength({ min: 1, max: 60 }).withMessage('Last name is required'),
  body('email').trim().isEmail().withMessage('A valid email is required').normalizeEmail(),
  passwordRule,
];

export const loginValidator = [
  body('email').trim().isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  body('rememberMe').optional().isBoolean(),
];

export const forgotPasswordValidator = [
  body('email').trim().isEmail().withMessage('A valid email is required').normalizeEmail(),
];

export const resetPasswordValidator = [
  body('token').trim().notEmpty().withMessage('Reset token is required'),
  passwordRule,
];
