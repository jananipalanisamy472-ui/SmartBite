import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: {
      type: String,
      enum: ['student', 'admin', 'kitchen', 'delivery'],
      default: 'student',
    },
    phone: { type: String, trim: true, default: '' },
    rollNumber: { type: String, trim: true, default: '' },
    department: { type: String, trim: true, default: '' },
    year: { type: String, trim: true, default: '' },
    hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', default: null },
    roomNumber: { type: String, trim: true, default: '' },
    counter: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodCounter', default: null },
    vehicleNumber: { type: String, trim: true, default: '' },
    walletBalance: { type: Number, default: 1200, min: 0 },
    active: { type: Boolean, default: true },
    lastLogin: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.model('User', userSchema);
