import crypto from 'crypto';
import { Router } from 'express';
import MealBooking from '../models/MealBooking.js';
import Hostel from '../models/Hostel.js';
import { protect, authorize } from '../middleware/auth.js';
import { MEAL_SCHEDULE, getTodayISO, getMealDeadline, isPastDeadline } from '../utils/mealSchedule.js';
import { emitEvent } from '../config/socket.js';
import { createNotification } from '../utils/notificationHelper.js';

const router = Router();

// GET /api/mess/schedule?date=YYYY-MM-DD
router.get('/schedule', protect, (req, res) => {
  const date = req.query.date || getTodayISO();
  const schedule = Object.values(MEAL_SCHEDULE).map((m) => {
    const deadlineAt = getMealDeadline(date, m.label);
    return {
      ...m,
      date,
      deadlineAt,
      pastDeadline: new Date() > deadlineAt,
    };
  });
  res.json({ success: true, date, data: schedule });
});

// GET /api/mess/my-bookings?date=YYYY-MM-DD
router.get('/my-bookings', protect, async (req, res, next) => {
  try {
    const filter = { student: req.user._id };
    if (req.query.date) filter.date = req.query.date;
    const bookings = await MealBooking.find(filter)
      .populate('hostel', 'name code buildingBlock')
      .sort({ date: -1, createdAt: -1 })
      .limit(50);
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
});

// POST /api/mess/book
router.post('/book', protect, async (req, res, next) => {
  try {
    const { date = getTodayISO(), mealType, isEmergency = false, emergencyReason = '', notes = '' } = req.body;
    if (!MEAL_SCHEDULE[mealType]) {
      return res.status(400).json({ success: false, message: 'Invalid meal type.' });
    }
    const hostelId = req.body.hostel || req.user.hostel?._id || req.user.hostel;
    if (!hostelId) {
      return res.status(400).json({ success: false, message: 'No hostel assigned to your account.' });
    }

    const past = isPastDeadline(date, mealType);
    if (past && !isEmergency) {
      return res.status(400).json({
        success: false,
        message: `Booking deadline for ${mealType} on ${date} has passed. Submit an Emergency Meal Request instead.`,
      });
    }

    const existing = await MealBooking.findOne({ student: req.user._id, date, mealType });
    if (existing && existing.status !== 'Cancelled') {
      return res.status(409).json({ success: false, message: `You already booked ${mealType} for ${date}.` });
    }

    const qrToken = `SB-${mealType.slice(0, 2).toUpperCase()}-${date.replaceAll('-', '')}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    let booking;
    if (existing && existing.status === 'Cancelled') {
      existing.status = isEmergency ? 'Emergency' : 'Booked';
      existing.isEmergency = isEmergency;
      existing.emergencyReason = emergencyReason;
      existing.notes = notes;
      existing.qrToken = qrToken;
      existing.bookedAt = new Date();
      booking = await existing.save();
    } else {
      booking = await MealBooking.create({
        student: req.user._id,
        hostel: hostelId,
        date,
        mealType,
        status: isEmergency ? 'Emergency' : 'Booked',
        qrToken,
        deadlineAt: getMealDeadline(date, mealType),
        isEmergency,
        emergencyReason,
        menuSnapshot: MEAL_SCHEDULE[mealType].sampleMenu,
        notes,
      });
    }

    const populated = await MealBooking.findById(booking._id)
      .populate('hostel', 'name code')
      .populate('student', 'name rollNumber');

    emitEvent('mess:updated', populated);

    if (isEmergency) {
      await createNotification({
        targetRole: 'admin',
        title: `Emergency ${mealType} Request`,
        message: `${req.user.name} requested emergency ${mealType} for ${date}. Reason: ${emergencyReason || 'Urgent need'}.`,
        type: 'mess',
        relatedEntityType: 'MealBooking',
        relatedEntityId: booking._id,
      });
    }

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/mess/:id/cancel
router.patch('/:id/cancel', protect, async (req, res, next) => {
  try {
    const booking = await MealBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
    if (String(booking.student) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this booking.' });
    }
    if (booking.status === 'Collected') {
      return res.status(400).json({ success: false, message: 'Collected meals cannot be cancelled.' });
    }
    if (req.user.role === 'student' && isPastDeadline(booking.date, booking.mealType)) {
      return res.status(400).json({
        success: false,
        message: 'Cancellation deadline has passed. Please contact the canteen admin.',
      });
    }
    booking.status = 'Cancelled';
    await booking.save();
    emitEvent('mess:updated', booking);
    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
});

// POST /api/mess/verify-qr (kitchen, admin)
router.post('/verify-qr', protect, authorize('admin', 'kitchen'), async (req, res, next) => {
  try {
    const { qrToken } = req.body;
    if (!qrToken) {
      return res.status(400).json({ success: false, message: 'QR token is required.' });
    }
    const booking = await MealBooking.findOne({ qrToken: qrToken.trim().toUpperCase() })
      .populate('student', 'name email rollNumber')
      .populate('hostel', 'name code');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Invalid QR token. No matching meal booking found.' });
    }
    if (booking.status === 'Cancelled') {
      return res.status(400).json({ success: false, message: 'This meal booking was cancelled.' });
    }
    if (booking.status === 'Collected') {
      return res.status(409).json({
        success: false,
        message: `Meal already collected at ${new Date(booking.collectedAt).toLocaleTimeString()}.`,
        data: booking,
      });
    }

    booking.status = 'Collected';
    booking.collectedAt = new Date();
    await booking.save();

    emitEvent('mess:updated', booking);
    await createNotification({
      recipient: booking.student._id,
      title: 'Meal Collected',
      message: `Your ${booking.mealType} for ${booking.date} was verified via QR code.`,
      type: 'mess',
    });

    res.json({ success: true, message: 'Meal verified & marked as collected!', data: booking });
  } catch (err) {
    next(err);
  }
});

// GET /api/mess/summary (admin, kitchen)
router.get('/summary', protect, authorize('admin', 'kitchen'), async (req, res, next) => {
  try {
    const date = req.query.date || getTodayISO();
    const matchFilter = { date };
    if (req.query.hostel) matchFilter.hostel = req.query.hostel;

    const [hostels, bookings] = await Promise.all([
      Hostel.find({}).sort('name'),
      MealBooking.find(matchFilter)
        .populate('student', 'name rollNumber roomNumber')
        .populate('hostel', 'name code')
        .sort('-createdAt'),
    ]);

    const byHostel = hostels.map((h) => {
      const hBookings = bookings.filter((b) => String(b.hostel?._id || b.hostel) === String(h._id));
      const meals = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'].reduce((acc, m) => {
        const mb = hBookings.filter((b) => b.mealType === m);
        acc[m] = {
          booked: mb.filter((b) => b.status === 'Booked' || b.status === 'Emergency').length,
          collected: mb.filter((b) => b.status === 'Collected').length,
          cancelled: mb.filter((b) => b.status === 'Cancelled').length,
          emergency: mb.filter((b) => b.isEmergency).length,
        };
        return acc;
      }, {});
      return {
        hostelId: h._id,
        name: h.name,
        code: h.code,
        studentCount: h.studentCount,
        totalBooked: hBookings.filter((b) => b.status !== 'Cancelled').length,
        totalCollected: hBookings.filter((b) => b.status === 'Collected').length,
        totalEmergency: hBookings.filter((b) => b.isEmergency).length,
        meals,
      };
    });

    res.json({ success: true, date, byHostel, bookings: bookings.slice(0, 100) });
  } catch (err) {
    next(err);
  }
});

export default router;
