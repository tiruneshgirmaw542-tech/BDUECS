import mongoose from "mongoose";

const financeRequestSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    employeeName: { type: String, required: true },
    empId: { type: String, required: true },
    department: { type: String, required: true },
    reason: { type: String, required: true, trim: true },
    attachmentPath: { type: String, trim: true, default: null },
    attachmentOriginalName: { type: String, trim: true, default: null },
    attachmentMimeType: { type: String, trim: true, default: null },
    requestDate: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected", "Completed"],
      default: "Pending",
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    decisionComment: { type: String, trim: true },
    decisionDate: { type: Date },
  },
  { timestamps: true }
);

const FinanceRequest = mongoose.model("FinanceRequest", financeRequestSchema);
export default FinanceRequest;