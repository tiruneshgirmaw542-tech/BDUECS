import mongoose from "mongoose";

const partnershipMonitoringSchema = new mongoose.Schema(
  {
    agreement: { type: mongoose.Schema.Types.ObjectId, ref: "PartnershipAgreement", required: true, index: true },
    reviewDate: { type: Date, required: true, default: Date.now },
    progress: { type: Number, min: 0, max: 100, required: true },
    evaluation: { type: String, required: true, trim: true, maxlength: 3000 },
    achievements: { type: String, default: "", trim: true, maxlength: 3000 },
    actionItems: { type: String, default: "", trim: true, maxlength: 3000 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export default mongoose.model("PartnershipMonitoring", partnershipMonitoringSchema);
