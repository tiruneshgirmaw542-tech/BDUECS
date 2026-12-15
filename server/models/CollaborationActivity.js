import mongoose from "mongoose";

const collaborationActivitySchema = new mongoose.Schema(
  {
    activityId: { type: String, unique: true, index: true },
    partner: { type: mongoose.Schema.Types.ObjectId, ref: "PartnershipPartner", required: true, index: true },
    agreement: { type: mongoose.Schema.Types.ObjectId, ref: "PartnershipAgreement", default: null, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    activityType: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", trim: true, maxlength: 3000 },
    department: { type: String, default: "", trim: true, maxlength: 160 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: ["Planned", "Ongoing", "Completed", "Cancelled"], default: "Planned" },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    achievements: { type: String, default: "", trim: true, maxlength: 3000 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

collaborationActivitySchema.pre("validate", function assignActivityId() {
  if (!this.activityId && this._id) {
    this.activityId = `CA-${new Date().getFullYear()}-${this._id.toString().slice(-8).toUpperCase()}`;
  }
});

export default mongoose.model("CollaborationActivity", collaborationActivitySchema);
