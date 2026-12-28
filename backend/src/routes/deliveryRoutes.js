import { Router } from 'express';
import Delivery from '../models/Delivery.js';
import Order from '../models/Order.js';
import { protect, authorize } from '../middleware/auth.js';
import { emitEvent } from '../config/socket.js';
import { createNotification } from '../utils/notificationHelper.js';

const router = Router();

// GET /api/deliveries
router.get('/', protect, async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'student') {
      const studentOrders = await Order.find({ student: req.user._id }).select('_id');
      const or = [{ order: { $in: studentOrders.map((o) => o._id) } }];
      if (req.user.hostel) {
        or.push({ hostel: req.user.hostel._id, deliveryType: 'Hostel Mess Batch' });
      }
      filter.$or = or;
    }
    if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
    if (req.query.hostel) filter.hostel = req.query.hostel;

    const deliveries = await Delivery.find(filter)
      .populate('hostel', 'name code buildingBlock deliveryDistanceMins')
      .populate('assignedTo', 'name phone vehicleNumber')
      .populate({
        path: 'order',
        select: 'orderNumber tokenNumber totalAmount items student status deliveryAddress',
        populate: { path: 'student', select: 'name rollNumber roomNumber phone' },
      })
      .sort('-createdAt')
      .limit(100);

    res.json({ success: true, data: deliveries });
  } catch (err) {
    next(err);
  }
});

// POST /api/deliveries (create hostel mess batch or assign order)
router.post('/', protect, authorize('admin', 'kitchen', 'delivery'), async (req, res, next) => {
  try {
    const delivery = await Delivery.create({
      ...req.body,
      dispatchedAt: req.body.status === 'On the Way' ? new Date() : null,
    });
    const populated = await Delivery.findById(delivery._id)
      .populate('hostel', 'name code buildingBlock')
      .populate('assignedTo', 'name phone vehicleNumber')
      .populate('order', 'orderNumber tokenNumber totalAmount');

    emitEvent('delivery:updated', populated);
    await createNotification({
      targetRole: 'delivery',
      title: `New Delivery Assigned — ${populated.hostel?.name || 'Hostel'}`,
      message: `${populated.deliveryType} (${populated.batchCount} items) ready for dispatch.`,
      type: 'order',
      relatedEntityType: 'Delivery',
      relatedEntityId: populated._id,
    });

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/deliveries/:id
router.patch('/:id', protect, authorize('admin', 'kitchen', 'delivery'), async (req, res, next) => {
  try {
    const delivery = await Delivery.findById(req.params.id).populate('hostel', 'name').populate('order');
    if (!delivery) return res.status(404).json({ success: false, message: 'Delivery not found.' });

    const { status, etaMinutes, assignedTo, delayReason, routeCheckpoint, notes } = req.body;
    if (status) {
      delivery.status = status;
      delivery.isDelayed = status === 'Delayed';
      if (status === 'On the Way' && !delivery.dispatchedAt) delivery.dispatchedAt = new Date();
      if (status === 'Delivered') delivery.deliveredAt = new Date();
    }
    if (etaMinutes !== undefined) delivery.etaMinutes = etaMinutes;
    if (assignedTo !== undefined) delivery.assignedTo = assignedTo || null;
    if (delayReason !== undefined) delivery.delayReason = delayReason;
    if (routeCheckpoint !== undefined) delivery.routeCheckpoint = routeCheckpoint;
    if (notes !== undefined) delivery.notes = notes;

    await delivery.save();

    // Sync linked Order status
    if (delivery.order && status) {
      const orderMap = {
        'Picked Up': 'Out for Delivery',
        'On the Way': 'Out for Delivery',
        Delivered: 'Delivered',
      };
      if (orderMap[status]) {
        await Order.findByIdAndUpdate(delivery.order._id, {
          status: orderMap[status],
          ...(status === 'Delivered' ? { deliveredAt: new Date(), paymentStatus: 'Paid' } : {}),
        });
      }
    }

    const populated = await Delivery.findById(delivery._id)
      .populate('hostel', 'name code buildingBlock')
      .populate('assignedTo', 'name phone vehicleNumber')
      .populate({
        path: 'order',
        select: 'orderNumber tokenNumber totalAmount items student status deliveryAddress',
        populate: { path: 'student', select: 'name rollNumber roomNumber phone' },
      });

    emitEvent('delivery:updated', populated);

    if (status === 'Delayed') {
      await createNotification({
        targetRole: 'admin',
        title: `Delivery Delayed — ${populated.hostel?.name}`,
        message: `${populated.deliveryType} is delayed. Reason: ${delayReason || 'Traffic / Kitchen surge'}. New ETA: ${populated.etaMinutes} min.`,
        type: 'delay',
        relatedEntityType: 'Delivery',
        relatedEntityId: populated._id,
      });
      await createNotification({
        targetRole: 'student',
        title: `Delivery Delay Alert — ${populated.hostel?.name}`,
        message: `Your ${populated.mealType || 'order'} delivery is delayed by ~${populated.etaMinutes} min. ${delayReason || ''}`,
        type: 'delay',
      });
    } else if (status === 'Delivered') {
      await createNotification({
        targetRole: 'admin',
        title: `Delivered — ${populated.hostel?.name}`,
        message: `${populated.deliveryType} has arrived safely at ${populated.hostel?.name}.`,
        type: 'ready',
      });
    }

    res.json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

export default router;
