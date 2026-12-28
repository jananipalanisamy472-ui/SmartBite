import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    targetRole: {
      type: String,
      enum: ['all', 'student', 'kitchen', 'delivery', 'admin'],
      default: 'all',
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['order', 'ready', 'delay', 'stock', 'menu', 'mess', 'feedback', 'system'],
      default: 'system',
    },
    readBy: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], default: [] },
    relatedEntityType: { type: String, default: '' },
    relatedEntityId: { type: String, default: '' },
  },
  { timestamps: true }
);

notificationSchema.index({ createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
