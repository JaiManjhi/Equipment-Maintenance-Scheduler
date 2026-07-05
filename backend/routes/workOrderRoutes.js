import { Router } from 'express';
import { WorkOrder, WO_STATUS, WO_PRIORITY } from '../models/WorkOrder.js';
import { authenticate, authorize, requireOrganization } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/apiError.js';
import { ROLES } from '../constants/index.js';

const router = Router();
router.use(authenticate, requireOrganization);

const CAN_MANAGE = [ROLES.ORG_ADMIN, ROLES.MAINTENANCE_MANAGER];

const pickFields = (body) => {
  const fields = {};
  for (const key of ['title', 'description', 'type', 'priority', 'status', 'equipment', 'assignedTo', 'dueDate']) {
    if (body[key] !== undefined) fields[key] = body[key] === '' ? null : body[key];
  }
  return fields;
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search, status, priority } = req.query;
    const filter = { organization: req.organizationId };
    if (status && WO_STATUS.includes(status)) filter.status = status;
    if (priority && WO_PRIORITY.includes(priority)) filter.priority = priority;
    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { number: rx }];
    }
    const items = await WorkOrder.find(filter)
      .populate('equipment', 'name assetTag')
      .populate('assignedTo', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(500);
    res.json({ success: true, data: items });
  })
);

router.post(
  '/',
  authorize(...CAN_MANAGE, ROLES.TECHNICIAN),
  asyncHandler(async (req, res) => {
    const fields = pickFields(req.body);
    if (!fields.title) throw ApiError.badRequest('Title is required');
    const count = await WorkOrder.countDocuments({ organization: req.organizationId });
    const number = `WO-${String(count + 1).padStart(4, '0')}`;
    const item = await WorkOrder.create({
      ...fields,
      number,
      organization: req.organizationId,
      createdBy: req.user._id,
    });
    const populated = await item.populate([
      { path: 'equipment', select: 'name assetTag' },
      { path: 'assignedTo', select: 'firstName lastName' },
    ]);
    res.status(201).json({ success: true, data: populated });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const fields = pickFields(req.body);
    // Technicians may only update status of orders assigned to them
    const isManager = [ROLES.SUPER_ADMIN, ...CAN_MANAGE].includes(req.user.role);
    const filter = { _id: req.params.id, organization: req.organizationId };
    if (!isManager) {
      filter.assignedTo = req.user._id;
      for (const key of Object.keys(fields)) {
        if (key !== 'status') delete fields[key];
      }
    }
    if (fields.status === 'completed') fields.completedAt = new Date();
    const item = await WorkOrder.findOneAndUpdate(filter, { $set: fields }, { new: true, runValidators: true })
      .populate('equipment', 'name assetTag')
      .populate('assignedTo', 'firstName lastName');
    if (!item) throw ApiError.notFound('Work order not found');
    res.json({ success: true, data: item });
  })
);

router.delete(
  '/:id',
  authorize(...CAN_MANAGE),
  asyncHandler(async (req, res) => {
    const item = await WorkOrder.findOneAndDelete({ _id: req.params.id, organization: req.organizationId });
    if (!item) throw ApiError.notFound('Work order not found');
    res.json({ success: true, data: { id: req.params.id } });
  })
);

export default router;
