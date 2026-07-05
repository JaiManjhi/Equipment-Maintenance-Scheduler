import mongoose from 'mongoose';
import { BUSINESS_TYPES, EMPLOYEE_RANGES, ORG_STATUS } from '../constants/index.js';

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    businessType: {
      type: String,
      enum: BUSINESS_TYPES,
      default: 'other',
    },
    industry: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Other',
    },
    employeeRange: {
      type: String,
      enum: EMPLOYEE_RANGES,
      default: '1-10',
    },
    timezone: {
      type: String,
      default: 'UTC',
      maxlength: 60,
    },
    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
      minlength: 3,
      maxlength: 3,
    },
    logoUrl: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: Object.values(ORG_STATUS),
      default: ORG_STATUS.TRIAL,
      index: true,
    },
    settings: {
      dateFormat: { type: String, default: 'MM/DD/YYYY' },
      weekStartsOn: { type: Number, default: 1, min: 0, max: 6 },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

organizationSchema.statics.generateSlug = async function (name) {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60);
  let slug = base || 'org';
  let counter = 1;
  // Ensure uniqueness
  while (await this.exists({ slug })) {
    slug = `${base}-${counter}`;
    counter += 1;
  }
  return slug;
};

export const Organization = mongoose.model('Organization', organizationSchema);
