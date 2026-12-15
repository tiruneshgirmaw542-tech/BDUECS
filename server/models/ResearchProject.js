import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    path: { type: String, default: "" },
    originalName: { type: String, default: "" },
    mimeType: { type: String, default: "" },
  },
  { _id: false }
);

const researchProjectSchema = new mongoose.Schema(
  {
    projectId: { type: String, unique: true, index: true },
    projectTitle: { type: String, required: true, trim: true, maxlength: 200 },
    projectDescription: { type: String, required: true, trim: true, maxlength: 5000 },
    researchArea: { type: String, required: true, trim: true, maxlength: 160 },
    principalInvestigator: { type: String, required: true, trim: true, maxlength: 160 },
    researchTeamMembers: { type: [String], default: [] },
    department: { type: String, required: true, trim: true, maxlength: 160 },
    fundingSource: { type: String, default: "", trim: true, maxlength: 200 },
    budget: { type: Number, min: 0, default: 0 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["Proposed", "Approved", "Ongoing", "Completed", "Suspended", "Rejected"],
      default: "Proposed",
    },
    progressPercentage: { type: Number, min: 0, max: 100, default: 0 },
    supportingDocument: { type: attachmentSchema, default: () => ({}) },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

researchProjectSchema.pre("validate", function assignProjectId() {
  if (!this.projectId && this._id) {
    this.projectId = `RP-${new Date().getFullYear()}-${this._id.toString().slice(-8).toUpperCase()}`;
  }
});

export default mongoose.model("ResearchProject", researchProjectSchema);
