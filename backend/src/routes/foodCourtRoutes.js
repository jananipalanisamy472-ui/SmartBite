import { Router } from 'express';
import FoodCounter from '../models/FoodCounter.js';
import MenuItem from '../models/MenuItem.js';
import { protect, authorize } from '../middleware/auth.js';
import { emitEvent } from '../config/socket.js';
import { createNotification } from '../utils/notificationHelper.js';

const router = Router();

// Counters
router.get('/counters', protect, async (_req, res, next) => {
  try {
    const counters = await FoodCounter.find({ active: true }).populate('manager', 'name email').sort('name');
    res.json({ success: true, data: counters });
  } catch (err) {
    next(err);
  }
});

router.post('/counters', protect, authorize('admin'), async (req, res, next) => {
  try {
    const slug = (req.body.slug || req.body.name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const counter = await FoodCounter.create({ ...req.body, slug });
    emitEvent('counter:updated', counter);
    res.status(201).json({ success: true, data: counter });
  } catch (err) {
    next(err);
  }
});

router.patch('/counters/:id', protect, authorize('admin', 'kitchen'), async (req, res, next) => {
  try {
    const counter = await FoodCounter.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!counter) return res.status(404).json({ success: false, message: 'Counter not found.' });
    emitEvent('counter:updated', counter);
    res.json({ success: true, data: counter });
  } catch (err) {
    next(err);
  }
});

// Menu Items
router.get('/menu', protect, async (req, res, next) => {
  try {
    const { counter, mealType, category, status, search, vegOnly, specialsOnly } = req.query;
    const filter = { active: true };

    if (counter && counter !== 'all') filter.counter = counter;
    if (mealType && mealType !== 'All') filter.mealType = mealType;
    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'All') filter.status = status;
    if (vegOnly === 'true') filter.isVeg = true;
    if (specialsOnly === 'true') filter.isSpecial = true;
    if (search && search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: rx }, { description: rx }, { category: rx }];
    }

    const items = await MenuItem.find(filter)
      .populate('counter', 'name slug location avgWaitMinutes crowdLevel currentToken queueCount')
      .sort({ isSpecial: -1, status: 1, name: 1 });

    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

router.post('/menu', protect, authorize('admin', 'kitchen'), async (req, res, next) => {
  try {
    const item = await MenuItem.create(req.body);
    const populated = await MenuItem.findById(item._id).populate('counter', 'name slug location');
    emitEvent('menu:updated', populated);
    await createNotification({
      targetRole: 'student',
      title: 'New Dish Added to Menu',
      message: `${populated.name} (₹${populated.price}) is now listed at ${populated.counter?.name || 'Food Court'}.`,
      type: 'menu',
      relatedEntityType: 'MenuItem',
      relatedEntityId: populated._id,
    });
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

router.patch('/menu/:id', protect, authorize('admin', 'kitchen'), async (req, res, next) => {
  try {
    const prev = await MenuItem.findById(req.params.id);
    if (!prev) return res.status(404).json({ success: false, message: 'Menu item not found.' });

    const updated = await MenuItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('counter', 'name slug location');

    emitEvent('menu:updated', updated);

    if (prev.status !== updated.status) {
      await createNotification({
        targetRole: updated.status === 'Sold Out' ? 'admin' : 'student',
        title: `Menu Status: ${updated.name}`,
        message: `${updated.name} is now marked as ${updated.status} at ${updated.counter?.name || 'Food Court'}.`,
        type: 'menu',
        relatedEntityType: 'MenuItem',
        relatedEntityId: updated._id,
      });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/menu/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const item = await MenuItem.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Menu item not found.' });
    emitEvent('menu:deleted', { id: req.params.id });
    res.json({ success: true, message: 'Menu item deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
