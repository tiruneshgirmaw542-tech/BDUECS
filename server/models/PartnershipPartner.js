import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    path: { type: String, default: "" },
    originalName: { type: String, default: "" },
    mimeType: { type: String, default: "" },
  },
  { _id: false }
);

const partnershipPartnerSchema = new mongoose.Schema(
  {
    partnerId: { type: String, unique: true, index: true },
    organizationName: { type: String, required: true, trim: true, maxlength: 200 },
    organizationType: { type: String, required: true, trim: true, maxlength: 120 },
    country: { type: String, required: true, trim: true, maxlength: 120 },
    regionCity: { type: String, default: "", trim: true, maxlength: 160 },
    contactPerson: { type: String, required: true, trim: true, maxlength: 160 },
    position: { type: String, default: "", trim: true, maxlength: 120 },
    email: { type: String, default: "", trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, default: "", trim: true, maxlength: 40 },
    website: { type: String, default: "", trim: true, maxlength: 300 },
    partnershipType: { type: String, enum: ["Local", "International"], required: true },
    responsibleDepartment: { type: String, default: "", trim: true, maxlength: 160 },
    description: { type: String, default: "", trim: true, maxlength: 3000 },
    supportingDocument: { type: attachmentSchema, default: () => ({}) },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

partnershipPartnerSchema.pre("validate", function assignPartnerId() {
  if (!this.partnerId && this._id) {
    this.partnerId = `PT-${new Date().getFullYear()}-${this._id.toString().slice(-8).toUpperCase()}`;
  }
});

export default mongoose.model("PartnershipPartner", partnershipPartnerSchema);
