import mongoose from 'mongoose';

const approvalHistorySchema = new mongoose.Schema(
  {
    employeeName: {
      type: String,
      required: true,
    },
    department: {
      type: String,
      required: true,
    },
    approvedBy: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      enum: ['Approved', 'Rejected', 'Pending'],
      required: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['Approved', 'Rejected', 'Pending'],
      required: true,
    },
    remarks: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

const ApprovalHistory = mongoose.model('ApprovalHistory', approvalHistorySchema);
export default ApprovalHistory;
