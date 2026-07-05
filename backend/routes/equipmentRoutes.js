import { Router } from 'express';
import { Equipment, EQUIPMENT_STATUS, EQUIPMENT_CATEGORIES } from '../models/Equipment.js';
import { authenticate, authorize, requireOrganization } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/apiError.js';
import { ROLES } from '../constants/index.js';

const router = Router();
router.use(authenticate, requireOrganization);

const CAN_WRITE = [ROLES.ORG_ADMIN, ROLES.MAINTENANCE_MANAGER];

const pickFields = (body) => {
  const fields = {};
  for (const key of [
    'name',
    'assetTag',
    'category',
    'status',
    'location',
    'manufacturer',
    'model',
    'serialNumber',
    'purchaseDate',
    'purchaseCost',
    'notes',
  ]) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  return fields;
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search, status, category } = req.query;
    const filter = { organization: req.organizationId };
    if (status && EQUIPMENT_STATUS.includes(status)) filter.status = status;
    if (category && EQUIPMENT_CATEGORIES.includes(category)) filter.category = category;
    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { assetTag: rx }, { location: rx }, { manufacturer: rx }];
    }
    const items = await Equipment.find(filter).sort({ createdAt: -1 }).limit(500);
    res.json({ success: true, data: items });
  })
);

router.post(
  '/',
  authorize(...CAN_WRITE),
  asyncHandler(async (req, res) => {
    const fields = pickFields(req.body);
    if (!fields.name || !fields.assetTag) {
      throw ApiError.badRequest('Name and asset tag are required');
    }
    const exists = await Equipment.findOne({ organization: req.organizationId, assetTag: fields.assetTag });
    if (exists) throw ApiError.conflict('An asset with this tag already exists');
    const item = await Equipment.create({
      ...fields,
      organization: req.organizationId,
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, data: item });
  })
);

router.patch(
  '/:id',
  authorize(...CAN_WRITE),
  asyncHandler(async (req, res) => {
    const item = await Equipment.findOneAndUpdate(
      { _id: req.params.id, organization: req.organizationId },
      { $set: pickFields(req.body) },
      { new: true, runValidators: true }
    );
    if (!item) throw ApiError.notFound('Equipment not found');
    res.json({ success: true, data: item });
  })
);

router.delete(
  '/:id',
  authorize(...CAN_WRITE),
  asyncHandler(async (req, res) => {
    const item = await Equipment.findOneAndDelete({ _id: req.params.id, organization: req.organizationId });
    if (!item) throw ApiError.notFound('Equipment not found');
    res.json({ success: true, data: { id: req.params.id } });
  })
);

export default router;
