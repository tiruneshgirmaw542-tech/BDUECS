import mongoose from 'mongoose';

const financialReceiptSchema = new mongoose.Schema(
  {
    record: { type: mongoose.Schema.Types.ObjectId, ref: 'FinancialClearance', required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    submitterDepartment: { type: String, trim: true, required: true },
    receiptNumber: { type: String, trim: true, uppercase: true, required: true, unique: true },
    paymentAmount: { type: Number, required: true, min: 0.01 },
    paymentDate: { type: Date, required: true },
    paymentReference: { type: String, trim: true, maxlength: 200, default: '' },
    storageKey: { type: String, required: true },
    receiptOriginalName: { type: String, trim: true, required: true },
    receiptMimeType: { type: String, required: true },
    status: {
      type: String,
      enum: ['Pending Verification', 'Verified', 'Rejected'],
      default: 'Pending Verification',
    },
    verificationRemarks: { type: String, trim: true, maxlength: 500, default: '' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

financialReceiptSchema.index(
  { record: 1 },
  { unique: true, partialFilterExpression: { status: 'Pending Verification' } }
);
financialReceiptSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('FinancialReceipt', financialReceiptSchema);