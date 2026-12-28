import { Router } from 'express';
import Order from '../models/Order.js';
import MenuItem from '../models/MenuItem.js';
import FoodCounter from '../models/FoodCounter.js';
import User from '../models/User.js';
import Delivery from '../models/Delivery.js';
import { protect, authorize } from '../middleware/auth.js';
import { emitEvent } from '../config/socket.js';
import { createNotification } from '../utils/notificationHelper.js';

const router = Router();

// GET /api/orders (scoped by role)
router.get('/', protect, async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'student') {
      filter.student = req.user._id;
    } else if (req.user.role === 'kitchen' && req.user.counter) {
      filter.counter = req.user.counter._id;
    }
    if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
    if (req.query.counter && req.query.counter !== 'all') filter.counter = req.query.counter;

    const orders = await Order.find(filter)
      .populate('student', 'name email rollNumber roomNumber phone')
      .populate('hostel', 'name code buildingBlock deliveryDistanceMins')
      .populate('counter', 'name slug location avgWaitMinutes crowdLevel')
      .sort('-createdAt')
      .limit(120);

    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
});

// POST /api/orders (place new order)
router.post('/', protect, async (req, res, next) => {
  try {
    const { items, orderType = 'Pickup', paymentMethod = 'Online Payment', deliveryAddress = '' } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart cannot be empty.' });
    }

    const menuIds = items.map((i) => i.menuItem);
    const dbItems = await MenuItem.find({ _id: { $in: menuIds }, active: true }).populate('counter');
    if (dbItems.length !== menuIds.length) {
      return res.status(400).json({ success: false, message: 'One or more menu items are unavailable.' });
    }

    const counter = dbItems[0].counter;
    const mixedCounter = dbItems.some((m) => String(m.counter._id) !== String(counter._id));
    if (mixedCounter) {
      return res.status(400).json({
        success: false,
        message: 'Please order from one food counter per token so we can prepare it faster.',
      });
    }

    const orderItems = [];
    let subtotal = 0;
    for (const reqItem of items) {
      const m = dbItems.find((d) => String(d._id) === String(reqItem.menuItem));
      const qty = Math.max(1, Number(reqItem.quantity || 1));
      if (m.status === 'Sold Out' || (m.stockRemaining !== undefined && m.stockRemaining < qty)) {
        return res.status(400).json({ success: false, message: `${m.name} does not have enough stock.` });
      }
      subtotal += m.price * qty;
      orderItems.push({
        menuItem: m._id,
        name: m.name,
        price: m.price,
        quantity: qty,
        image: m.image,
      });
    }

    const deliveryFee = orderType === 'Hostel Delivery' ? 15 : 0;
    const totalAmount = subtotal + deliveryFee;

    if (paymentMethod === 'Campus Wallet') {
      const freshUser = await User.findById(req.user._id);
      if (freshUser.walletBalance < totalAmount) {
        return res.status(400).json({
          success: false,
          message: `Insufficient Campus Wallet balance (₹${freshUser.walletBalance}). Please select UPI or Cash.`,
        });
      }
      freshUser.walletBalance -= totalAmount;
      await freshUser.save();
    }

    // Decrement item stock & update status if low
    for (const oi of orderItems) {
      const m = dbItems.find((d) => String(d._id) === String(oi.menuItem));
      m.stockRemaining = Math.max(0, m.stockRemaining - oi.quantity);
      if (m.stockRemaining === 0) m.status = 'Sold Out';
      else if (m.stockRemaining <= 8) m.status = 'Limited';
      await m.save();
      emitEvent('menu:updated', m);
    }

    // Increment counter token & queue count
    const updatedCounter = await FoodCounter.findByIdAndUpdate(
      counter._id,
      { $inc: { currentToken: 1, queueCount: 1 } },
      { new: true }
    );
    const crowdLevel =
      updatedCounter.queueCount >= 18
        ? 'Peak'
        : updatedCounter.queueCount >= 12
          ? 'Busy'
          : updatedCounter.queueCount >= 6
            ? 'Moderate'
            : 'Low';
    updatedCounter.crowdLevel = crowdLevel;
    await updatedCounter.save();
    emitEvent('counter:updated', updatedCounter);

    const orderNumber = `SB-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const estimatedWaitMins = Math.max(
      8,
      updatedCounter.avgWaitMinutes + Math.floor(updatedCounter.queueCount * 1.4)
    );

    const order = await Order.create({
      orderNumber,
      tokenNumber: updatedCounter.currentToken,
      student: req.user._id,
      hostel: req.user.hostel?._id || req.user.hostel || null,
      counter: counter._id,
      items: orderItems,
      subtotal,
      deliveryFee,
      totalAmount,
      orderType,
      deliveryAddress:
        deliveryAddress ||
        (orderType === 'Hostel Delivery' && req.user.hostel
          ? `${req.user.hostel.name}${req.user.roomNumber ? `, Room ${req.user.roomNumber}` : ''}`
          : ''),
      status: 'Pending',
      estimatedWaitMins,
      paymentStatus: paymentMethod === 'Cash' ? 'Pending' : 'Paid',
      paymentMethod,
    });

    if (orderType === 'Hostel Delivery' && order.hostel) {
      await Delivery.create({
        order: order._id,
        deliveryType: 'Food Court Order',
        hostel: order.hostel,
        batchCount: orderItems.reduce((s, i) => s + i.quantity, 0),
        status: 'Assigned',
        etaMinutes: estimatedWaitMins + 10,
        routeCheckpoint: 'Waiting for Kitchen Packing',
      });
    }

    const populated = await Order.findById(order._id)
      .populate('student', 'name email rollNumber roomNumber')
      .populate('hostel', 'name code')
      .populate('counter', 'name slug location');

    emitEvent('order:new', populated, ['role:kitchen', 'role:admin', `user:${req.user._id}`]);

    await createNotification({
      recipient: req.user._id,
      title: `Order Confirmed — Token #${order.tokenNumber}`,
      message: `Your order ${orderNumber} at ${counter.name} (₹${totalAmount}) is received. Est. wait: ${estimatedWaitMins} min.`,
      type: 'order',
      relatedEntityType: 'Order',
      relatedEntityId: order._id,
    });

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/orders/:id/status (kitchen, admin, delivery)
router.patch('/:id/status', protect, authorize('admin', 'kitchen', 'delivery'), async (req, res, next) => {
  try {
    const { status, kitchenNotes } = req.body;
    const order = await Order.findById(req.params.id).populate('counter', 'name').populate('student', 'name');
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    const prevStatus = order.status;
    order.status = status;
    if (kitchenNotes !== undefined) order.kitchenNotes = kitchenNotes;
    if (status === 'Ready') order.readyAt = new Date();
    if (status === 'Delivered') {
      order.deliveredAt = new Date();
      order.paymentStatus = 'Paid';
    }
    await order.save();

    // Reduce counter queue when order finishes
    if (['Ready', 'Delivered', 'Cancelled'].includes(status) && !['Ready', 'Delivered', 'Cancelled'].includes(prevStatus)) {
      const c = await FoodCounter.findById(order.counter._id);
      if (c && c.queueCount > 0) {
        c.queueCount = Math.max(0, c.queueCount - 1);
        c.crowdLevel =
          c.queueCount >= 18 ? 'Peak' : c.queueCount >= 12 ? 'Busy' : c.queueCount >= 6 ? 'Moderate' : 'Low';
        await c.save();
        emitEvent('counter:updated', c);
      }
    }

    const populated = await Order.findById(order._id)
      .populate('student', 'name email rollNumber roomNumber')
      .populate('hostel', 'name code')
      .populate('counter', 'name slug location');

    emitEvent('order:updated', populated);

    if (status === 'Ready') {
      await createNotification({
        recipient: order.student._id,
        title: `Token #${order.tokenNumber} is Ready!`,
        message: `Your order from ${order.counter.name} is ready for ${order.orderType === 'Pickup' ? 'pickup' : 'dispatch'}.`,
        type: 'ready',
        relatedEntityType: 'Order',
        relatedEntityId: order._id,
      });
    } else if (status === 'Out for Delivery') {
      await createNotification({
        recipient: order.student._id,
        title: `Order #${order.tokenNumber} Out for Delivery`,
        message: `Your order is on its way to your hostel.`,
        type: 'order',
        relatedEntityType: 'Order',
        relatedEntityId: order._id,
      });
    }

    res.json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

export default router;
