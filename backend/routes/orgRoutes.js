import { Router } from 'express';
import { Organization } from '../models/Organization.js';
import { authenticate, authorize, requireOrganization } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/apiError.js';
import { ROLES } from '../constants/index.js';

const router = Router();
router.use(authenticate, requireOrganization);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const org = await Organization.findById(req.organizationId);
    if (!org) throw ApiError.notFound('Organization not found');
    res.json({ success: true, data: org });
  })
);

router.patch(
  '/',
  authorize(ROLES.ORG_ADMIN),
  asyncHandler(async (req, res) => {
    const fields = {};
    for (const key of ['name', 'timezone', 'currency', 'industry', 'businessType', 'employeeRange']) {
      if (req.body[key] !== undefined) fields[key] = req.body[key];
    }
    if (fields.name !== undefined && !String(fields.name).trim()) {
      throw ApiError.badRequest('Company name cannot be empty');
    }
    const org = await Organization.findByIdAndUpdate(
      req.organizationId,
      { $set: fields },
      { new: true, runValidators: true }
    );
    if (!org) throw ApiError.notFound('Organization not found');
    res.json({ success: true, data: org });
  })
);

export default router;
