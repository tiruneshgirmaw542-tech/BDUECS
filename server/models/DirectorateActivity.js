import mongoose from "mongoose";

const directorateActivitySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ["Research Project", "Community Engagement", "Publication", "Partnership", "Research Equipment"],
    },
    description: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Planned", "Active", "Completed", "Pending", "Archived"],
      default: "Active",
    },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    partner: { type: String, default: "" },
    leadName: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export default mongoose.model("DirectorateActivity", directorateActivitySchema);
