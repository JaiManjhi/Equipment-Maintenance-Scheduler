export * from './roles.js';

export const BUSINESS_TYPES = Object.freeze([
  'restaurant',
  'manufacturing',
  'healthcare',
  'hospitality',
  'retail',
  'logistics',
  'education',
  'construction',
  'facilities',
  'other',
]);

export const INDUSTRIES = Object.freeze([
  'Food & Beverage',
  'Manufacturing',
  'Healthcare',
  'Hospitality',
  'Retail',
  'Logistics & Transport',
  'Education',
  'Construction',
  'Real Estate & Facilities',
  'Energy & Utilities',
  'Technology',
  'Other',
]);

export const EMPLOYEE_RANGES = Object.freeze(['1-10', '11-50', '51-200', '201-500', '500+']);

export const ORG_STATUS = Object.freeze({
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  TRIAL: 'trial',
});

export const USER_STATUS = Object.freeze({
  ACTIVE: 'active',
  INVITED: 'invited',
  SUSPENDED: 'suspended',
});
