import mongoose from 'mongoose';

const deliverySchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    deliveryType: {
      type: String,
      enum: ['Food Court Order', 'Hostel Mess Batch'],
      default: 'Food Court Order',
    },
    hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', required: true },
    mealType: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Snacks', 'Dinner', ''],
      default: '',
    },
    batchCount: { type: Number, default: 1, min: 1 },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: {
      type: String,
      enum: ['Assigned', 'Picked Up', 'On the Way', 'Delayed', 'Delivered'],
      default: 'Assigned',
    },
    etaMinutes: { type: Number, default: 15, min: 0 },
    dispatchedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    delayReason: { type: String, trim: true, default: '' },
    isDelayed: { type: Boolean, default: false },
    routeCheckpoint: { type: String, trim: true, default: 'Central Kitchen Gate' },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

deliverySchema.index({ hostel: 1, status: 1 });
deliverySchema.index({ assignedTo: 1, status: 1 });

export default mongoose.model('Delivery', deliverySchema);
