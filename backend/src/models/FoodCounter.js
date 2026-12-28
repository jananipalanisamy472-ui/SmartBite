import mongoose from 'mongoose';

const foodCounterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: 'Main Food Court' },
    cuisineType: { type: String, trim: true, default: 'Multi-Cuisine' },
    openingHours: { type: String, trim: true, default: '07:30 AM – 09:30 PM' },
    avgWaitMinutes: { type: Number, default: 10, min: 1 },
    crowdLevel: {
      type: String,
      enum: ['Low', 'Moderate', 'Busy', 'Peak'],
      default: 'Low',
    },
    queueCount: { type: Number, default: 0, min: 0 },
    currentToken: { type: Number, default: 100 },
    image: { type: String, default: '' },
    accentColor: { type: String, default: '#E6DDF5' },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('FoodCounter', foodCounterSchema);
