import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    reportName: {
      type: String,
      required: true,
    },
    reportType: {
      type: String,
      required: true,
      enum: ["Employee Report", "Clearance Report", "Department Report", "Asset Report", "Monthly Report", "Research Report", "System Activity Report"],
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    generatedDate: {
      type: Date,
      default: Date.now,
    },
    details: {
      type: mongoose.Schema.Types.Mixed, // Dynamic data based on report type
    },
  },
  { timestamps: true }
);

export default mongoose.model("Report", reportSchema);