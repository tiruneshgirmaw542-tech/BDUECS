import mongoose from 'mongoose';

const materialReturnRequestSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      enum: ['Property', 'ICT', 'Library', 'Finance', 'Academic', 'Sport'],
    },
    material: {
      type: String,
      required: true,
      trim: true,
    },
    assetNo: {
      type: String,
      default: '',
      trim: true,
    },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    returnRemark: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Returned'],
      default: 'Pending',
    },
    returnStatus: {
      type: String,
      enum: ['Pending', 'Returned', 'Damaged', 'Lost'],
      default: 'Pending',
    },
    inspectionCondition: {
      type: String,
      default: '',
      trim: true,
    },
    repairReplacementCost: {
      type: Number,
      default: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Paid', 'Pending'],
      default: 'Unpaid',
    },
    paymentReceiptUrl: {
      type: String,
      default: '',
    },
    paymentReceiptName: {
      type: String,
      default: '',
    },
    receiptVerified: {
      type: Boolean,
      default: false,
    },
    financeVerified: {
      type: Boolean,
      default: false,
    },
    officerRemarks: {
      type: String,
      default: '',
    },
    resolved: {
      type: Boolean,
      default: false,
    },
    assignedMaterialId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AssignedMaterial',
      default: null,
    },
  },
  { timestamps: true }
);

const MaterialReturnRequest = mongoose.model('MaterialReturnRequest', materialReturnRequestSchema);

export default MaterialReturnRequest;
