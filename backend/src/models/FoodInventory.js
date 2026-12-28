import mongoose from 'mongoose';

const usageEntrySchema = new mongoose.Schema(
  {
    change: { type: Number, required: true },
    reason: { type: String, required: true, trim: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const purchaseRequestSchema = new mongoose.Schema(
  {
    quantity: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Ordered', 'Received', 'Rejected'],
      default: 'Pending',
    },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    note: { type: String, trim: true, default: '' },
    requestedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const foodInventorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, unique: true, sparse: true, trim: true },
    category: {
      type: String,
      enum: ['Grains', 'Vegetables', 'Dairy', 'Spices', 'Proteins', 'Oils', 'Packaging', 'Beverages'],
      default: 'Grains',
    },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: ['kg', 'L', 'pcs', 'packs', 'g'], default: 'kg' },
    minThreshold: { type: Number, required: true, min: 0, default: 10 },
    reorderQuantity: { type: Number, default: 25, min: 1 },
    costPerUnit: { type: Number, default: 0, min: 0 },
    expiryDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ['In Stock', 'Low Stock', 'Critical', 'Expired'],
      default: 'In Stock',
    },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    lastRestockedAt: { type: Date, default: Date.now },
    usageHistory: { type: [usageEntrySchema], default: [] },
    purchaseRequests: { type: [purchaseRequestSchema], default: [] },
  },
  { timestamps: true }
);

foodInventorySchema.pre('save', function computeStatus(next) {
  const now = new Date();
  if (this.expiryDate && new Date(this.expiryDate) < now) {
    this.status = 'Expired';
  } else if (this.quantity <= this.minThreshold * 0.4) {
    this.status = 'Critical';
  } else if (this.quantity <= this.minThreshold) {
    this.status = 'Low Stock';
  } else {
    this.status = 'In Stock';
  }
  next();
});

export default mongoose.model('FoodInventory', foodInventorySchema);
