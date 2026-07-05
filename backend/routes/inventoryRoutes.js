import { Router } from 'express';
import { InventoryItem, INVENTORY_CATEGORIES } from '../models/InventoryItem.js';
import { authenticate, authorize, requireOrganization } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/apiError.js';
import { ROLES } from '../constants/index.js';

const router = Router();
router.use(authenticate, requireOrganization);

const CAN_WRITE = [ROLES.ORG_ADMIN, ROLES.MAINTENANCE_MANAGER, ROLES.INVENTORY_MANAGER];

const pickFields = (body) => {
  const fields = {};
  for (const key of ['name', 'sku', 'category', 'quantity', 'minQuantity', 'unitCost', 'location', 'supplier']) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  return fields;
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search, category, lowStock } = req.query;
    const filter = { organization: req.organizationId };
    if (category && INVENTORY_CATEGORIES.includes(category)) filter.category = category;
    if (search) {
      const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { sku: rx }, { supplier: rx }];
    }
    if (lowStock === 'true') filter.$expr = { $lte: ['$quantity', '$minQuantity'] };
    const items = await InventoryItem.find(filter).sort({ createdAt: -1 }).limit(500);
    res.json({ success: true, data: items });
  })
);

router.post(
  '/',
  authorize(...CAN_WRITE),
  asyncHandler(async (req, res) => {
    const fields = pickFields(req.body);
    if (!fields.name || !fields.sku) throw ApiError.badRequest('Name and SKU are required');
    const exists = await InventoryItem.findOne({ organization: req.organizationId, sku: fields.sku });
    if (exists) throw ApiError.conflict('An item with this SKU already exists');
    const item = await InventoryItem.create({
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
    const item = await InventoryItem.findOneAndUpdate(
      { _id: req.params.id, organization: req.organizationId },
      { $set: pickFields(req.body) },
      { new: true, runValidators: true }
    );
    if (!item) throw ApiError.notFound('Inventory item not found');
    res.json({ success: true, data: item });
  })
);

router.delete(
  '/:id',
  authorize(...CAN_WRITE),
  asyncHandler(async (req, res) => {
    const item = await InventoryItem.findOneAndDelete({ _id: req.params.id, organization: req.organizationId });
    if (!item) throw ApiError.notFound('Inventory item not found');
    res.json({ success: true, data: { id: req.params.id } });
  })
);

export default router;
