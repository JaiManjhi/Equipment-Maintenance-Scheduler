import { Router } from 'express';
import authRoutes from './authRoutes.js';
import equipmentRoutes from './equipmentRoutes.js';
import workOrderRoutes from './workOrderRoutes.js';
import inventoryRoutes from './inventoryRoutes.js';
import teamRoutes from './teamRoutes.js';
import reportRoutes from './reportRoutes.js';
import orgRoutes from './orgRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/equipment', equipmentRoutes);
router.use('/work-orders', workOrderRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/team', teamRoutes);
router.use('/reports', reportRoutes);
router.use('/organization', orgRoutes);

export default router;
