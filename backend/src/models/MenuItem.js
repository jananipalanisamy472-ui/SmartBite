import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    counter: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodCounter', required: true },
    mealType: {
      type: [String],
      enum: ['Breakfast', 'Lunch', 'Snacks', 'Dinner'],
      default: ['Lunch'],
    },
    category: {
      type: String,
      enum: ['South Indian', 'North Indian', 'Fast Food', 'Beverages', 'Bakery', 'Healthy', 'Combos', 'Desserts'],
      default: 'South Indian',
    },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, default: '' },
    isVeg: { type: Boolean, default: true },
    isSpecial: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['Available', 'Limited', 'Sold Out'],
      default: 'Available',
    },
    stockRemaining: { type: Number, default: 50, min: 0 },
    prepTimeMins: { type: Number, default: 10, min: 1 },
    calories: { type: Number, default: 320, min: 0 },
    ratingAverage: { type: Number, default: 4.5, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

menuItemSchema.index({ counter: 1, status: 1 });
menuItemSchema.index({ name: 'text', description: 'text', category: 'text' });

export default mongoose.model('MenuItem', menuItemSchema);
