import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    path: { type: String, default: "" },
    originalName: { type: String, default: "" },
    mimeType: { type: String, default: "" },
  },
  { _id: false }
);

const partnershipAgreementSchema = new mongoose.Schema(
  {
    agreementId: { type: String, unique: true, index: true },
    partner: { type: mongoose.Schema.Types.ObjectId, ref: "PartnershipPartner", required: true, index: true },
    agreementTitle: { type: String, required: true, trim: true, maxlength: 200 },
    agreementType: { type: String, enum: ["MoU", "MoA", "Contract", "Other"], required: true },
    agreementNumber: { type: String, default: "", trim: true, maxlength: 120 },
    startDate: { type: Date, required: true },
    expiryDate: { type: Date, required: true },
    responsibleCoordinator: { type: String, required: true, trim: true, maxlength: 160 },
    agreementDocument: { type: attachmentSchema, default: () => ({}) },
    status: {
      type: String,
      enum: ["Draft", "Pending Review", "Approved", "Pending Signing", "Active", "Rejected", "Closed"],
      default: "Pending Review",
    },
    renewalStatus: {
      type: String,
      enum: ["Not Requested", "Requested", "Approved", "Rejected"],
      default: "Not Requested",
    },
    renewalReason: { type: String, default: "", trim: true, maxlength: 2000 },
    renewalRequestedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

partnershipAgreementSchema.pre("validate", function assignAgreementId() {
  if (!this.agreementId && this._id) {
    this.agreementId = `AGR-${new Date().getFullYear()}-${this._id.toString().slice(-8).toUpperCase()}`;
  }
});

export default mongoose.model("PartnershipAgreement", partnershipAgreementSchema);
