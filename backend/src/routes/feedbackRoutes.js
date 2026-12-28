import { Router } from 'express';
import Feedback from '../models/Feedback.js';
import MenuItem from '../models/MenuItem.js';
import Notification from '../models/Notification.js';
import { protect, authorize } from '../middleware/auth.js';
import { createNotification } from '../utils/notificationHelper.js';

const router = Router();

// --- Feedback & Complaints ---
router.get('/feedback', protect, async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'student') {
      filter.user = req.user._id;
    }
    if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
    if (req.query.category && req.query.category !== 'All') filter.category = req.query.category;

    const list = await Feedback.find(filter)
      .populate('user', 'name email rollNumber')
      .populate('menuItem', 'name')
      .populate('counter', 'name')
      .populate('hostel', 'name code')
      .sort('-createdAt')
      .limit(100);

    // Strip user info for anonymous items when viewed by non-admin/student
    const sanitized = list.map((f) => {
      const obj = f.toObject();
      if (obj.isAnonymous && req.user.role !== 'student') {
        obj.user = { name: 'Anonymous Student' };
      }
      return obj;
    });

    res.json({ success: true, data: sanitized });
  } catch (err) {
    next(err);
  }
});

router.post('/feedback', protect, async (req, res, next) => {
  try {
    const { isAnonymous = false, category, targetType, menuItem, counter, hostel, rating, comment } = req.body;
    if (!rating || !comment) {
      return res.status(400).json({ success: false, message: 'Rating and comment are required.' });
    }

    const fb = await Feedback.create({
      user: req.user._id,
      isAnonymous,
      category: category || 'Food Quality',
      targetType: targetType || 'General',
      menuItem: menuItem || null,
      counter: counter || null,
      hostel: hostel || req.user.hostel?._id || null,
      rating: Number(rating),
      comment,
    });

    // Update menuItem average rating if targeted
    if (menuItem) {
      const agg = await Feedback.aggregate([
        { $match: { menuItem: fb.menuItem } },
        { $group: { _id: '$menuItem', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]);
      if (agg[0]) {
        await MenuItem.findByIdAndUpdate(menuItem, {
          ratingAverage: Number(agg[0].avg.toFixed(1)),
          ratingCount: agg[0].count,
        });
      }
    }

    if (category === 'Complaint' || rating <= 2) {
      await createNotification({
        targetRole: 'admin',
        title: `New ${isAnonymous ? 'Anonymous ' : ''}${category || 'Feedback'} (${rating}★)`,
        message: comment.slice(0, 120),
        type: 'feedback',
        relatedEntityType: 'Feedback',
        relatedEntityId: fb._id,
      });
    }

    res.status(201).json({ success: true, data: fb });
  } catch (err) {
    next(err);
  }
});

router.patch('/feedback/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { status, adminResponse } = req.body;
    const updates = {};
    if (status) {
      updates.status = status;
      if (status === 'Resolved') updates.resolvedAt = new Date();
    }
    if (adminResponse !== undefined) updates.adminResponse = adminResponse;

    const fb = await Feedback.findByIdAndUpdate(req.params.id, updates, { new: true })
      .populate('hostel', 'name code')
      .populate('counter', 'name')
      .populate('menuItem', 'name');
    if (!fb) return res.status(404).json({ success: false, message: 'Feedback record not found.' });

    res.json({ success: true, data: fb });
  } catch (err) {
    next(err);
  }
});

// --- Notifications ---
router.get('/notifications', protect, async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      $or: [
        { recipient: req.user._id },
        { recipient: null, targetRole: 'all' },
        { recipient: null, targetRole: req.user.role },
      ],
    })
      .sort('-createdAt')
      .limit(50);

    const data = notifications.map((n) => {
      const obj = n.toObject();
      obj.isRead = (n.readBy || []).some((id) => String(id) === String(req.user._id));
      return obj;
    });

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/:id/read', protect, async (req, res, next) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { $addToSet: { readBy: req.user._id } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post('/notifications/read-all', protect, async (req, res, next) => {
  try {
    await Notification.updateMany(
      {
        $or: [
          { recipient: req.user._id },
          { recipient: null, targetRole: 'all' },
          { recipient: null, targetRole: req.user.role },
        ],
      },
      { $addToSet: { readBy: req.user._id } }
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
