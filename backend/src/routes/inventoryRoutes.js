import { Router } from 'express';
import FoodInventory from '../models/FoodInventory.js';
import Supplier from '../models/Supplier.js';
import { protect, authorize } from '../middleware/auth.js';
import { emitEvent } from '../config/socket.js';
import { createNotification } from '../utils/notificationHelper.js';

const router = Router();

// Suppliers
router.get('/suppliers', protect, authorize('admin', 'kitchen'), async (_req, res, next) => {
  try {
    const suppliers = await Supplier.find().sort('name');
    res.json({ success: true, data: suppliers });
  } catch (err) {
    next(err);
  }
});

router.post('/suppliers', protect, authorize('admin'), async (req, res, next) => {
  try {
    const supplier = await Supplier.create(req.body);
    res.status(201).json({ success: true, data: supplier });
  } catch (err) {
    next(err);
  }
});

router.patch('/suppliers/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found.' });
    res.json({ success: true, data: supplier });
  } catch (err) {
    next(err);
  }
});

router.delete('/suppliers/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    await Supplier.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Supplier removed.' });
  } catch (err) {
    next(err);
  }
});

// Inventory items
router.get('/', protect, authorize('admin', 'kitchen'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category && req.query.category !== 'All') filter.category = req.query.category;
    if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
    if (req.query.search) {
      filter.name = new RegExp(req.query.search.trim(), 'i');
    }

    const items = await FoodInventory.find(filter)
      .populate('supplier', 'name company phone leadTimeDays')
      .sort({ status: 1, name: 1 });

    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

router.post('/', protect, authorize('admin', 'kitchen'), async (req, res, next) => {
  try {
    const item = await FoodInventory.create({
      ...req.body,
      usageHistory: [
        {
          change: Number(req.body.quantity || 0),
          reason: 'Initial stock entry',
          updatedBy: req.user._id,
        },
      ],
    });
    const populated = await FoodInventory.findById(item._id).populate('supplier', 'name company phone');
    emitEvent('inventory:updated', populated);
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

// Adjust stock quantity (+ restock or - usage)
router.patch('/:id/adjust', protect, authorize('admin', 'kitchen'), async (req, res, next) => {
  try {
    const { delta, reason = 'Manual adjustment' } = req.body;
    const item = await FoodInventory.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Inventory item not found.' });

    const numDelta = Number(delta);
    item.quantity = Math.max(0, Number((item.quantity + numDelta).toFixed(2)));
    if (numDelta > 0) item.lastRestockedAt = new Date();
    item.usageHistory.unshift({
      change: numDelta,
      reason,
      updatedBy: req.user._id,
    });
    await item.save();

    const populated = await FoodInventory.findById(item._id).populate('supplier', 'name company phone');
    emitEvent('inventory:updated', populated);

    if (populated.status === 'Low Stock' || populated.status === 'Critical') {
      await createNotification({
        targetRole: 'admin',
        title: `${populated.status} Alert: ${populated.name}`,
        message: `${populated.name} is down to ${populated.quantity} ${populated.unit} (threshold: ${populated.minThreshold} ${populated.unit}).`,
        type: 'stock',
        relatedEntityType: 'FoodInventory',
        relatedEntityId: populated._id,
      });
    }

    res.json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

// Create purchase request
router.post('/:id/purchase-request', protect, authorize('admin', 'kitchen'), async (req, res, next) => {
  try {
    const { quantity, note = '' } = req.body;
    const item = await FoodInventory.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Inventory item not found.' });

    item.purchaseRequests.unshift({
      quantity: Number(quantity || item.reorderQuantity || 20),
      status: 'Pending',
      requestedBy: req.user._id,
      note,
    });
    await item.save();

    await createNotification({
      targetRole: 'admin',
      title: `Purchase Request: ${item.name}`,
      message: `${req.user.name} requested ${quantity || item.reorderQuantity} ${item.unit} of ${item.name}.`,
      type: 'stock',
      relatedEntityType: 'FoodInventory',
      relatedEntityId: item._id,
    });

    const populated = await FoodInventory.findById(item._id).populate('supplier', 'name company phone');
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

// Approve / update purchase request
router.patch('/:id/purchase-request/:reqId', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const item = await FoodInventory.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Inventory item not found.' });

    const pr = item.purchaseRequests.id(req.params.reqId);
    if (!pr) return res.status(404).json({ success: false, message: 'Purchase request not found.' });

    pr.status = status;
    if (status === 'Received') {
      item.quantity = Number((item.quantity + pr.quantity).toFixed(2));
      item.lastRestockedAt = new Date();
      item.usageHistory.unshift({
        change: pr.quantity,
        reason: 'Purchase request received',
        updatedBy: req.user._id,
      });
    }
    await item.save();

    const populated = await FoodInventory.findById(item._id).populate('supplier', 'name company phone');
    emitEvent('inventory:updated', populated);
    res.json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    await FoodInventory.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Inventory item deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
