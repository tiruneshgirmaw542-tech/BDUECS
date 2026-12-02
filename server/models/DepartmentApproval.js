import mongoose from 'mongoose';

const departmentApprovalSchema = new mongoose.Schema(
  {
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    clearanceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Clearance', required: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'RETURNED', 'REJECTED', 'COMPLETED'],
      default: 'PENDING',
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date, default: null },
    remarks: { type: String, default: '' },
  },
  { timestamps: true, collection: 'department_approvals' }
);

departmentApprovalSchema.index({ clearanceId: 1, departmentId: 1 }, { unique: true });

const DepartmentApproval = mongoose.model('DepartmentApproval', departmentApprovalSchema);
export default DepartmentApproval;
