import { Router } from 'express';
import { User } from '../models/User.js';
import { authenticate, authorize, requireOrganization } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/apiError.js';
import { ROLES, ROLE_LIST, USER_STATUS } from '../constants/index.js';
import { normalizeEmail } from '../utils/normalizeEmail.js';

const router = Router();
router.use(authenticate, requireOrganization);

const ASSIGNABLE_ROLES = ROLE_LIST.filter((r) => r !== ROLES.SUPER_ADMIN);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const users = await User.find({ organization: req.organizationId }).sort({ createdAt: 1 });
    res.json({ success: true, data: users.map((u) => u.toSafeJSON()) });
  })
);

router.post(
  '/',
  authorize(ROLES.ORG_ADMIN),
  asyncHandler(async (req, res) => {
    const { firstName, lastName, email, password, role, jobTitle } = req.body;
    if (!firstName || !lastName || !email || !password) {
      throw ApiError.badRequest('First name, last name, email and password are required');
    }
    if (String(password).length < 8) throw ApiError.badRequest('Password must be at least 8 characters');
    if (!/[a-z]/.test(password)) throw ApiError.badRequest('Password must contain a lowercase letter');
    if (!/[A-Z]/.test(password)) throw ApiError.badRequest('Password must contain an uppercase letter');
    if (!/\d/.test(password)) throw ApiError.badRequest('Password must contain a number');
    if (role && !ASSIGNABLE_ROLES.includes(role)) throw ApiError.badRequest('Invalid role');
    const normalizedEmail = normalizeEmail(String(email));
    const exists = await User.findOne({ email: normalizedEmail, organization: req.organizationId });
    if (exists) throw ApiError.conflict('A team member with this email already exists');
    const user = await User.create({
      firstName,
      lastName,
      email: normalizedEmail,
      password,
      role: role || ROLES.TECHNICIAN,
      jobTitle: jobTitle || '',
      organization: req.organizationId,
      status: USER_STATUS.ACTIVE,
      emailVerified: true,
    });
    res.status(201).json({ success: true, data: user.toSafeJSON() });
  })
);

router.patch(
  '/:id',
  authorize(ROLES.ORG_ADMIN),
  asyncHandler(async (req, res) => {
    const target = await User.findOne({ _id: req.params.id, organization: req.organizationId });
    if (!target) throw ApiError.notFound('Team member not found');
    if (target._id.equals(req.user._id) && req.body.role && req.body.role !== target.role) {
      throw ApiError.badRequest('You cannot change your own role');
    }
    const { role, status, jobTitle, phone } = req.body;
    if (role) {
      if (!ASSIGNABLE_ROLES.includes(role)) throw ApiError.badRequest('Invalid role');
      target.role = role;
    }
    if (status && Object.values(USER_STATUS).includes(status)) {
      if (target._id.equals(req.user._id)) throw ApiError.badRequest('You cannot change your own status');
      target.status = status;
    }
    if (jobTitle !== undefined) target.jobTitle = jobTitle;
    if (phone !== undefined) target.phone = phone;
    await target.save();
    res.json({ success: true, data: target.toSafeJSON() });
  })
);

router.delete(
  '/:id',
  authorize(ROLES.ORG_ADMIN),
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user._id.toString()) {
      throw ApiError.badRequest('You cannot remove your own account');
    }
    const target = await User.findOneAndDelete({ _id: req.params.id, organization: req.organizationId });
    if (!target) throw ApiError.notFound('Team member not found');
    res.json({ success: true, data: { id: req.params.id } });
  })
);

export default router;
