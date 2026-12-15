import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    path: { type: String, default: "" },
    originalName: { type: String, default: "" },
    mimeType: { type: String, default: "" },
  },
  { _id: false }
);

const researchPartnershipSchema = new mongoose.Schema(
  {
    partnershipId: { type: String, unique: true, index: true },
    organizationName: { type: String, required: true, trim: true, maxlength: 200 },
    organizationType: { type: String, required: true, trim: true, maxlength: 120 },
    country: { type: String, required: true, trim: true, maxlength: 120 },
    contactPerson: { type: String, required: true, trim: true, maxlength: 160 },
    email: { type: String, default: "", trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, default: "", trim: true, maxlength: 40 },
    partnershipType: { type: String, required: true, trim: true, maxlength: 120 },
    agreementNumber: { type: String, default: "", trim: true, maxlength: 120 },
    agreementStartDate: { type: Date, default: null },
    agreementExpiryDate: { type: Date, default: null },
    agreementDocument: { type: attachmentSchema, default: () => ({}) },
    status: {
      type: String,
      enum: ["Proposed", "Active", "Expired", "Suspended", "Completed"],
      default: "Proposed",
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

researchPartnershipSchema.pre("validate", function assignPartnershipId() {
  if (!this.partnershipId && this._id) {
    this.partnershipId = `PART-${new Date().getFullYear()}-${this._id.toString().slice(-8).toUpperCase()}`;
  }
});

export default mongoose.model("ResearchPartnership", researchPartnershipSchema);
