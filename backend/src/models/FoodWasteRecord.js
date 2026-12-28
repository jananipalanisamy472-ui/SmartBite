import mongoose from 'mongoose';

const foodWasteRecordSchema = new mongoose.Schema(
  {
    date: { type: String, required: true }, // YYYY-MM-DD
    mealType: {
      type: String,
      enum: ['Breakfast', 'Lunch', 'Snacks', 'Dinner'],
      required: true,
    },
    hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', default: null },
    counter: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodCounter', default: null },
    plannedQuantity: { type: Number, required: true, min: 0 },
    preparedQuantity: { type: Number, required: true, min: 0 },
    bookedCount: { type: Number, default: 0, min: 0 },
    collectedQuantity: { type: Number, required: true, min: 0 },
    remainingQuantity: { type: Number, default: 0, min: 0 },
    wastedKg: { type: Number, default: 0, min: 0 },
    estimatedCostLoss: { type: Number, default: 0, min: 0 },
    reason: { type: String, trim: true, default: '' },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

foodWasteRecordSchema.pre('save', function calcRemaining(next) {
  this.remainingQuantity = Math.max(0, this.preparedQuantity - this.collectedQuantity);
  if (!this.wastedKg && this.remainingQuantity > 0) {
    this.wastedKg = Number((this.remainingQuantity * 0.28).toFixed(1));
  }
  if (!this.estimatedCostLoss && this.remainingQuantity > 0) {
    this.estimatedCostLoss = Math.round(this.remainingQuantity * 32);
  }
  next();
});

foodWasteRecordSchema.index({ date: -1, mealType: 1 });

export default mongoose.model('FoodWasteRecord', foodWasteRecordSchema);
