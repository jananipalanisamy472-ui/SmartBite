import { Router } from 'express';
import User from '../models/User.js';
import Hostel from '../models/Hostel.js';
import { protect, authorize, signToken } from '../middleware/auth.js';

const router = Router();

// Public: list active hostels for registration dropdown
router.get('/hostels-public', async (_req, res, next) => {
  try {
    const hostels = await Hostel.find({ active: true }).select('name code type buildingBlock').sort('name');
    res.json({ success: true, data: hostels });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/register (students only via public signup)
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone, rollNumber, department, year, hostel, roomNumber } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: 'student',
      phone: phone || '',
      rollNumber: rollNumber || '',
      department: department || '',
      year: year || '',
      hostel: hostel || null,
      roomNumber: roomNumber || '',
    });

    if (hostel) {
      await Hostel.findByIdAndUpdate(hostel, { $inc: { studentCount: 1 } });
    }

    const populated = await User.findById(user._id)
      .select('-password')
      .populate('hostel', 'name code type buildingBlock deliveryDistanceMins');

    const token = signToken(user);
    res.status(201).json({ success: true, token, user: populated });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login (all roles)
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() })
      .select('+password')
      .populate('hostel', 'name code type buildingBlock deliveryDistanceMins')
      .populate('counter', 'name slug location');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (!user.active) {
      return res.status(403).json({ success: false, message: 'This account has been deactivated by admin.' });
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const safeUser = user.toObject();
    delete safeUser.password;

    const token = signToken(user);
    res.json({ success: true, token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ success: true, user: req.user });
});

// PATCH /api/auth/me
router.patch('/me', protect, async (req, res, next) => {
  try {
    const allowed = ['name', 'phone', 'roomNumber', 'department', 'year'];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true })
      .select('-password')
      .populate('hostel', 'name code type buildingBlock deliveryDistanceMins')
      .populate('counter', 'name slug location');
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
});

// Admin / Delivery: GET /api/auth/users
router.get('/users', protect, authorize('admin', 'delivery'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.hostel) filter.hostel = req.query.hostel;
    if (req.user.role === 'delivery') {
      filter.role = 'delivery';
    }

    const users = await User.find(filter)
      .select('-password')
      .populate('hostel', 'name code')
      .populate('counter', 'name')
      .sort('-createdAt');
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

// Admin: PATCH /api/auth/users/:id
router.patch('/users/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const allowed = ['name', 'role', 'active', 'hostel', 'counter', 'phone', 'walletBalance'];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .select('-password')
      .populate('hostel', 'name code')
      .populate('counter', 'name');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

export default router;
