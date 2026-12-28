import { Router } from 'express';
import Hostel from '../models/Hostel.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, async (_req, res, next) => {
  try {
    const hostels = await Hostel.find().populate('warden', 'name email phone').sort('name');
    res.json({ success: true, data: hostels });
  } catch (err) {
    next(err);
  }
});

router.post('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const hostel = await Hostel.create(req.body);
    const populated = await Hostel.findById(hostel._id).populate('warden', 'name email phone');
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const hostel = await Hostel.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('warden', 'name email phone');
    if (!hostel) return res.status(404).json({ success: false, message: 'Hostel not found.' });
    res.json({ success: true, data: hostel });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const hostel = await Hostel.findByIdAndDelete(req.params.id);
    if (!hostel) return res.status(404).json({ success: false, message: 'Hostel not found.' });
    res.json({ success: true, message: 'Hostel deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
