import mongoose from "mongoose";

const communityEngagementSchema = new mongoose.Schema(
  {
    engagementId: { type: String, unique: true, index: true },
    projectTitle: { type: String, required: true, trim: true, maxlength: 200 },
    engagementType: { type: String, default: "", trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    region: { type: String, default: "", trim: true, maxlength: 120 },
    targetCommunity: { type: String, required: true, trim: true, maxlength: 200 },
    location: { type: String, required: true, trim: true, maxlength: 200 },
    communityNeeds: { type: String, required: true, trim: true, maxlength: 3000 },
    responsibleCoordinator: { type: String, required: true, trim: true, maxlength: 160 },
    participatingDepartments: { type: [String], default: [] },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    budget: { type: Number, min: 0, default: 0 },
    activities: { type: [String], default: [] },
    expectedOutcomes: { type: String, default: "", maxlength: 3000 },
    actualOutcomes: { type: String, default: "", maxlength: 3000 },
    progressPercentage: { type: Number, min: 0, max: 100, default: 0 },
    status: {
      type: String,
      enum: ["Proposed", "Approved", "Ongoing", "Completed", "Suspended", "Rejected"],
      default: "Proposed",
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

communityEngagementSchema.pre("validate", function assignEngagementId() {
  if (!this.engagementId && this._id) {
    this.engagementId = `CE-${new Date().getFullYear()}-${this._id.toString().slice(-8).toUpperCase()}`;
  }
});

export default mongoose.model("CommunityEngagement", communityEngagementSchema);
