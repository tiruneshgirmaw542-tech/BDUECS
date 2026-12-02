import mongoose from 'mongoose';

const clearanceSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  requestType: { type: String, required: true },
  reason: { type: String, required: true },
  expectedDate: { type: Date },
  additionalInfo: { type: String },
  status: { type: String, enum: ['In-Progress', 'Completed', 'Rejected'], default: 'In-Progress' },
  progress: { type: Number, default: 0 },
  departmentStatus: [{
    departmentName: { type: String, required: true },
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    reviewedBy: { type: String, default: '-' },
    comment: { type: String, default: '' },
    updatedAt: { type: Date }
  }]
}, { timestamps: true });

export default mongoose.model('EmployeeSelfClearance', clearanceSchema, 'employeeSelfClearances');