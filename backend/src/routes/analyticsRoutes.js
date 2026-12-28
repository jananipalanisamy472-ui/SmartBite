import { Router } from 'express';
import User from '../models/User.js';
import Hostel from '../models/Hostel.js';
import MenuItem from '../models/MenuItem.js';
import MealBooking from '../models/MealBooking.js';
import Order from '../models/Order.js';
import FoodInventory from '../models/FoodInventory.js';
import Delivery from '../models/Delivery.js';
import Feedback from '../models/Feedback.js';
import FoodWasteRecord from '../models/FoodWasteRecord.js';
import { protect, authorize } from '../middleware/auth.js';
import { getTodayISO } from '../utils/mealSchedule.js';

const router = Router();

// GET /api/analytics/overview (dashboard summary stats derived live from MongoDB)
router.get('/overview', protect, async (req, res, next) => {
  try {
    const today = getTodayISO();
    const sevenDaysAgo = getTodayISO(-6);

    const [
      totalStudents,
      totalHostels,
      totalMenuItems,
      availableMenuItems,
      limitedMenuItems,
      soldOutMenuItems,
      todayBookings,
      totalOrders,
      pendingOrders,
      readyOrders,
      ordersRevenueAgg,
      inventoryItems,
      activeDeliveries,
      delayedDeliveries,
      openComplaints,
      wasteRecords,
    ] = await Promise.all([
      User.countDocuments({ role: 'student', active: true }),
      Hostel.countDocuments({ active: true }),
      MenuItem.countDocuments({ active: true }),
      MenuItem.countDocuments({ active: true, status: 'Available' }),
      MenuItem.countDocuments({ active: true, status: 'Limited' }),
      MenuItem.countDocuments({ active: true, status: 'Sold Out' }),
      MealBooking.countDocuments({ date: today, status: { $ne: 'Cancelled' } }),
      Order.countDocuments({}),
      Order.countDocuments({ status: { $in: ['Pending', 'Confirmed', 'Preparing', 'Packed'] } }),
      Order.countDocuments({ status: 'Ready' }),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, revenue: { $sum: '$totalAmount' } } },
      ]),
      FoodInventory.find({}).select('status expiryDate quantity minThreshold'),
      Delivery.countDocuments({ status: { $in: ['Assigned', 'Picked Up', 'On the Way', 'Delayed'] } }),
      Delivery.countDocuments({ status: 'Delayed' }),
      Feedback.countDocuments({ status: { $in: ['Open', 'In Review'] } }),
      FoodWasteRecord.find({ date: { $gte: sevenDaysAgo } }).sort('date'),
    ]);

    const now = new Date();
    const soon = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000);
    const lowStockCount = inventoryItems.filter((i) => i.status === 'Low Stock' || i.status === 'Critical').length;
    const expiringSoonCount = inventoryItems.filter(
      (i) => i.expiryDate && new Date(i.expiryDate) <= soon && new Date(i.expiryDate) >= now
    ).length;

    const totalPrepared = wasteRecords.reduce((s, r) => s + r.preparedQuantity, 0);
    const totalCollected = wasteRecords.reduce((s, r) => s + r.collectedQuantity, 0);
    const totalWastedKg = Number(wasteRecords.reduce((s, r) => s + r.wastedKg, 0).toFixed(1));
    const totalCostLoss = wasteRecords.reduce((s, r) => s + r.estimatedCostLoss, 0);

    res.json({
      success: true,
      data: {
        totalStudents,
        totalHostels,
        totalMenuItems,
        availableMenuItems,
        limitedMenuItems,
        soldOutMenuItems,
        todayBookings,
        totalOrders,
        pendingOrders,
        readyOrders,
        totalRevenue: ordersRevenueAgg[0]?.revenue || 0,
        lowStockCount,
        expiringSoonCount,
        activeDeliveries,
        delayedDeliveries,
        openComplaints,
        waste7d: {
          totalPrepared,
          totalCollected,
          remaining: Math.max(0, totalPrepared - totalCollected),
          totalWastedKg,
          totalCostLoss,
          wastageRatePercent: totalPrepared > 0 ? Number((((totalPrepared - totalCollected) / totalPrepared) * 100).toFixed(1)) : 0,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/analytics/waste
router.get('/waste', protect, authorize('admin', 'kitchen'), async (req, res, next) => {
  try {
    const days = Number(req.query.days || 7);
    const since = getTodayISO(-(days - 1));
    const filter = { date: { $gte: since } };
    if (req.query.hostel) filter.hostel = req.query.hostel;

    const records = await FoodWasteRecord.find(filter)
      .populate('hostel', 'name code')
      .populate('counter', 'name')
      .sort({ date: 1, mealType: 1 });

    // Daily trend series for Recharts
    const byDateMap = new Map();
    records.forEach((r) => {
      if (!byDateMap.has(r.date)) {
        byDateMap.set(r.date, {
          date: r.date,
          label: r.date.slice(5),
          planned: 0,
          prepared: 0,
          booked: 0,
          collected: 0,
          remaining: 0,
          wastedKg: 0,
          costLoss: 0,
        });
      }
      const entry = byDateMap.get(r.date);
      entry.planned += r.plannedQuantity;
      entry.prepared += r.preparedQuantity;
      entry.booked += r.bookedCount;
      entry.collected += r.collectedQuantity;
      entry.remaining += r.remainingQuantity;
      entry.wastedKg = Number((entry.wastedKg + r.wastedKg).toFixed(1));
      entry.costLoss += r.estimatedCostLoss;
    });

    // Breakdown by meal type
    const byMealMap = new Map();
    ['Breakfast', 'Lunch', 'Snacks', 'Dinner'].forEach((m) =>
      byMealMap.set(m, { mealType: m, prepared: 0, collected: 0, remaining: 0, wastedKg: 0 })
    );
    records.forEach((r) => {
      const m = byMealMap.get(r.mealType);
      if (!m) return;
      m.prepared += r.preparedQuantity;
      m.collected += r.collectedQuantity;
      m.remaining += r.remainingQuantity;
      m.wastedKg = Number((m.wastedKg + r.wastedKg).toFixed(1));
    });

    res.json({
      success: true,
      records,
      dailySeries: Array.from(byDateMap.values()),
      mealBreakdown: Array.from(byMealMap.values()),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/analytics/waste (record new daily wastage entry)
router.post('/waste', protect, authorize('admin', 'kitchen'), async (req, res, next) => {
  try {
    const rec = await FoodWasteRecord.create({
      ...req.body,
      recordedBy: req.user._id,
    });
    const populated = await FoodWasteRecord.findById(rec._id).populate('hostel', 'name code');
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

// GET /api/analytics/demand-prediction
// Transparent statistical calculation (Weighted Moving Average + Attendance Factor)
// Explicitly flagged as statistical historical estimate, NOT AI-generated output.
router.get('/demand-prediction', protect, authorize('admin', 'kitchen'), async (req, res, next) => {
  try {
    const today = getTodayISO();
    const historySince = getTodayISO(-14);

    const [records, todayBookings] = await Promise.all([
      FoodWasteRecord.find({ date: { $gte: historySince } }).sort({ date: 1 }),
      MealBooking.find({ date: today, status: { $ne: 'Cancelled' } }),
    ]);

    const mealTypes = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];
    const forecasts = mealTypes.map((mealType) => {
      const hist = records.filter((r) => r.mealType === mealType);
      const confirmedToday = todayBookings.filter((b) => b.mealType === mealType).length;

      if (hist.length === 0) {
        return {
          mealType,
          dataPoints: 0,
          avgPrepared: 0,
          avgCollected: 0,
          avgAttendanceRatio: 0.9,
          confirmedToday,
          statisticalEstimate: confirmedToday,
          recommendedPrep: Math.ceil(confirmedToday * 1.05),
          potentialSavingsMeals: 0,
          peakRisk: 'Insufficient Data',
        };
      }

      // Simple weighted moving average giving slightly higher weight to more recent days
      let weightedSum = 0;
      let weightTotal = 0;
      let sumPrepared = 0;
      let sumCollected = 0;
      let sumBooked = 0;

      hist.forEach((r, idx) => {
        const w = idx + 1;
        weightedSum += r.collectedQuantity * w;
        weightTotal += w;
        sumPrepared += r.preparedQuantity;
        sumCollected += r.collectedQuantity;
        sumBooked += r.bookedCount || r.preparedQuantity;
      });

      const wmaCollected = weightedSum / weightTotal;
      const avgPrepared = Math.round(sumPrepared / hist.length);
      const avgCollected = Math.round(sumCollected / hist.length);
      const attendanceRatio = sumBooked > 0 ? Math.min(1.05, Math.max(0.65, sumCollected / sumBooked)) : 0.9;

      // Blend historical WMA with confirmed bookings for tomorrow/today when available
      const statisticalEstimate =
        confirmedToday > 0
          ? Math.round(wmaCollected * 0.55 + confirmedToday * attendanceRatio * 0.45)
          : Math.round(wmaCollected);

      // Recommended prep adds a 4% safety buffer
      const recommendedPrep = Math.ceil(statisticalEstimate * 1.04);
      const potentialSavingsMeals = Math.max(0, avgPrepared - recommendedPrep);
      const peakRisk =
        recommendedPrep > avgPrepared * 1.05 ? 'High Demand Surge' : recommendedPrep < avgPrepared * 0.9 ? 'Over-Prep Risk' : 'Balanced';

      return {
        mealType,
        dataPoints: hist.length,
        avgPrepared,
        avgCollected,
        avgAttendanceRatio: Number((attendanceRatio * 100).toFixed(1)),
        confirmedToday,
        statisticalEstimate,
        recommendedPrep,
        potentialSavingsMeals,
        peakRisk,
      };
    });

    // Peak order hours derived from real Order timestamps
    const orders = await Order.find({}).select('placedAt totalAmount').limit(300);
    const hourBuckets = [
      { slot: '08–10 AM', orders: 0, start: 8, end: 10 },
      { slot: '10–12 PM', orders: 0, start: 10, end: 12 },
      { slot: '12–02 PM', orders: 0, start: 12, end: 14 },
      { slot: '02–04 PM', orders: 0, start: 14, end: 16 },
      { slot: '04–06 PM', orders: 0, start: 16, end: 18 },
      { slot: '06–09 PM', orders: 0, start: 18, end: 22 },
    ];
    orders.forEach((o) => {
      const hr = new Date(o.placedAt).getHours();
      const bucket = hourBuckets.find((b) => hr >= b.start && hr < b.end);
      if (bucket) bucket.orders += 1;
    });

    res.json({
      success: true,
      methodology: {
        label: 'Statistical Estimate (Historical Data)',
        isMLModelActive: false,
        description:
          'Calculated using a recency-weighted moving average of historical meal collection records blended with today\'s confirmed bookings and a 4% buffer. Ready to swap in the Python scikit-learn ML microservice in /ml-service.',
      },
      forecasts,
      peakHours: hourBuckets,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/analytics/orders-trend
router.get('/orders-trend', protect, authorize('admin', 'kitchen'), async (_req, res, next) => {
  try {
    const orders = await Order.find({ status: { $ne: 'Cancelled' } })
      .populate('counter', 'name')
      .select('totalAmount counter status placedAt');

    const counterMap = new Map();
    orders.forEach((o) => {
      const name = o.counter?.name || 'Counter';
      if (!counterMap.has(name)) counterMap.set(name, { counter: name, orders: 0, revenue: 0 });
      const row = counterMap.get(name);
      row.orders += 1;
      row.revenue += o.totalAmount;
    });

    res.json({
      success: true,
      byCounter: Array.from(counterMap.values()).sort((a, b) => b.revenue - a.revenue),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
