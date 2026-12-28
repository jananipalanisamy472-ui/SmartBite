import mongoose from 'mongoose';

const mealBookingSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    mealType: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Snacks', 'Dinner'],
      required: true,
    },
    status: {
      type: String,
      enum: ['Booked', 'Collected', 'Cancelled', 'Emergency'],
      default: 'Booked',
    },
    qrToken: { type: String, required: true, unique: true },
    bookedAt: { type: Date, default: Date.now },
    deadlineAt: { type: Date, required: true },
    collectedAt: { type: Date, default: null },
    isEmergency: { type: Boolean, default: false },
    emergencyReason: { type: String, trim: true, default: '' },
    menuSnapshot: { type: String, default: '' },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

mealBookingSchema.index({ student: 1, date: 1, mealType: 1 }, { unique: true });
mealBookingSchema.index({ hostel: 1, date: 1, mealType: 1 });

export default mongoose.model('MealBooking', mealBookingSchema);
