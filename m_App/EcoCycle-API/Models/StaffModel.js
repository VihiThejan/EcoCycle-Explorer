import mongoose from 'mongoose';

const staffSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    employeeType: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, require: true },
    role: { 
      type: String, 
      enum: ['superadmin', 'admin', 'staff member', 'medical officer', 'support staff'], 
      default: 'admin' 
    },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export default mongoose.model('staff', staffSchema);