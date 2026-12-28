import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    image: { type: String, default: '' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    tokenNumber: { type: Number, required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', default: null },
    counter: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodCounter', required: true },
    items: { type: [orderItemSchema], required: true, validate: (v) => v.length > 0 },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    orderType: {
      type: String,
      enum: ['Pickup', 'Hostel Delivery'],
      default: 'Pickup',
    },
    deliveryAddress: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Preparing', 'Packed', 'Ready', 'Out for Delivery', 'Delivered', 'Cancelled'],
      default: 'Pending',
    },
    estimatedWaitMins: { type: Number, default: 12 },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Pending', 'Refunded'],
      default: 'Paid',
    },
    paymentMethod: {
      type: String,
      enum: ['Online Payment', 'Cash', 'Campus Wallet', 'UPI'],
      default: 'Online Payment',
    },
    kitchenNotes: { type: String, default: '' },
    placedAt: { type: Date, default: Date.now },
    readyAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
  },
  { timestamps: true }
);

orderSchema.index({ student: 1, createdAt: -1 });
orderSchema.index({ counter: 1, status: 1 });
orderSchema.index({ status: 1 });

export default mongoose.model('Order', orderSchema);
