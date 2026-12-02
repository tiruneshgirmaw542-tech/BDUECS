import mongoose from 'mongoose';

const academicClearanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    employeeId: {
      type: String,
      required: true,
    },
    department: {
      type: String,
      required: true,
    },
    clearanceType: {
      type: String,
      default: 'Academic Clearance',
    },
    requestDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Completed'],
      default: 'Pending',
    },
    requiredDocuments: {
      type: String,
      default: '3/3 Submitted',
    },
    remarks: {
      type: String,
      default: 'All requirements fulfilled.',
    },
    approvedBy: {
      type: String,
    },
    approvalDate: {
      type: Date,
    },
    comments: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

const AcademicClearance = mongoose.model('AcademicClearance', academicClearanceSchema);

export default AcademicClearance;