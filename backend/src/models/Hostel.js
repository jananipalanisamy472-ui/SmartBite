import mongoose from 'mongoose';

const hostelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ['boys', 'girls', 'co-ed'], default: 'boys' },
    totalRooms: { type: Number, default: 100, min: 1 },
    studentCount: { type: Number, default: 0, min: 0 },
    capacity: { type: Number, default: 250, min: 1 },
    buildingBlock: { type: String, trim: true, default: '' },
    deliveryDistanceMins: { type: Number, default: 12, min: 1 },
    warden: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Hostel', hostelSchema);
