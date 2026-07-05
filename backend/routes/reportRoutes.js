import { Router } from 'express';
import mongoose from 'mongoose';
import { Equipment } from '../models/Equipment.js';
import { WorkOrder } from '../models/WorkOrder.js';
import { InventoryItem } from '../models/InventoryItem.js';
import { User } from '../models/User.js';
import { authenticate, requireOrganization } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate, requireOrganization);

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const orgId = new mongoose.Types.ObjectId(req.organizationId);
    const now = new Date();
    const monthsBack = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      equipmentTotal,
      equipmentByStatus,
      woByStatus,
      woByPriority,
      woOverdue,
      woTrend,
      inventoryTotal,
      lowStock,
      teamTotal,
      recentWorkOrders,
    ] = await Promise.all([
      Equipment.countDocuments({ organization: orgId }),
      Equipment.aggregate([{ $match: { organization: orgId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      WorkOrder.aggregate([{ $match: { organization: orgId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      WorkOrder.aggregate([
        { $match: { organization: orgId, status: { $nin: ['completed', 'cancelled'] } } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      WorkOrder.countDocuments({
        organization: orgId,
        status: { $nin: ['completed', 'cancelled'] },
        dueDate: { $lt: now },
      }),
      WorkOrder.aggregate([
        { $match: { organization: orgId, createdAt: { $gte: monthsBack } } },
        {
          $group: {
            _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
            created: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          },
        },
        { $sort: { '_id.y': 1, '_id.m': 1 } },
      ]),
      InventoryItem.countDocuments({ organization: orgId }),
      InventoryItem.countDocuments({ organization: orgId, $expr: { $lte: ['$quantity', '$minQuantity'] } }),
      User.countDocuments({ organization: orgId }),
      WorkOrder.find({ organization: orgId })
        .populate('equipment', 'name')
        .populate('assignedTo', 'firstName lastName')
        .sort({ createdAt: -1 })
        .limit(6),
    ]);

    const toMap = (arr) => Object.fromEntries(arr.map((e) => [e._id, e.count]));

    res.json({
      success: true,
      data: {
        equipment: { total: equipmentTotal, byStatus: toMap(equipmentByStatus) },
        workOrders: { byStatus: toMap(woByStatus), byPriority: toMap(woByPriority), overdue: woOverdue },
        trend: woTrend.map((t) => ({
          month: `${t._id.y}-${String(t._id.m).padStart(2, '0')}`,
          created: t.created,
          completed: t.completed,
        })),
        inventory: { total: inventoryTotal, lowStock },
        team: { total: teamTotal },
        recentWorkOrders,
      },
    });
  })
);

export default router;
