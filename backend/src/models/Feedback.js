import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isAnonymous: { type: Boolean, default: false },
    category: {
      type: String,
      enum: ['Food Quality', 'Delivery Delay', 'Hygiene', 'Menu Request', 'Staff', 'App', 'Complaint'],
      default: 'Food Quality',
    },
    targetType: {
      type: String,
      enum: ['MenuItem', 'HostelMess', 'FoodCounter', 'Delivery', 'General'],
      default: 'General',
    },
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', default: null },
    counter: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodCounter', default: null },
    hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', default: null },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['Open', 'In Review', 'Resolved'],
      default: 'Open',
    },
    adminResponse: { type: String, trim: true, default: '' },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

feedbackSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Feedback', feedbackSchema);
