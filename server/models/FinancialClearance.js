import mongoose from "mongoose";

const financialClearanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    recordType: {
      type: String,
      enum: ["Outstanding Payment", "Loan"],
      required: true,
    },

    // Outstanding Payments
    type: { type: String, trim: true },
    description: { type: String, trim: true },
    amount: { type: Number, min: 0 },
    department: { type: String, trim: true },
    recordDate: { type: Date, default: Date.now },
    dueDate: { type: Date },
    paymentStatus: {
      type: String,
      enum: ["Outstanding", "Paid", "Partially Paid", "Waived", "Pending", "Unpaid"],
      default: "Outstanding",
    },
    receiptNumber: { type: String, trim: true, uppercase: true, unique: true, sparse: true },
    paymentAmount: { type: Number, min: 0, default: 0 },
    outstandingAmount: { type: Number, min: 0, default: 0 },
    notes: { type: String, trim: true, maxlength: 500, default: "" },
    paymentDate: { type: Date, default: null },
    paymentReference: { type: String, trim: true, default: "" },
    waiverReason: { type: String, trim: true, maxlength: 500, default: "" },
    receiptPath: { type: String, trim: true, default: null },
    receiptOriginalName: { type: String, trim: true, default: null },
    receiptMimeType: { type: String, trim: true, default: null },
    receiptStatus: { type: String, enum: ["Not Submitted", "Pending Verification", "Verified", "Rejected"], default: "Not Submitted" },
    verificationRemarks: { type: String, trim: true, default: "" },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    verifiedAt: { type: Date, default: null },

    // Loans
    loanType: { type: String },
    loanAmount: { type: Number, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    balance: { type: Number, min: 0 },
    loanStatus: {
      type: String,
      enum: ["Ongoing", "Cleared"],
      default: "Ongoing",
    },
  },
  { timestamps: true }
);

// Auto-calculate loan balance prior to saving
financialClearanceSchema.pre("save", function () {
  if (this.recordType === "Outstanding Payment") {
    const total = Number(this.amount || 0);
    const paid = Math.min(Math.max(Number(this.paymentAmount || 0), 0), total);
    this.paymentAmount = paid;
    this.outstandingAmount = this.paymentStatus === "Waived" || this.paymentStatus === "Paid" ? 0 : Math.max(total - paid, 0);
  }
  if (this.recordType === "Loan") {
    this.balance = (this.loanAmount || 0) - (this.paidAmount || 0);
    if (this.balance <= 0) {
      this.loanStatus = "Cleared";
    }
  }
});

const FinancialClearance = mongoose.model("FinancialClearance", financialClearanceSchema);
export default FinancialClearance;