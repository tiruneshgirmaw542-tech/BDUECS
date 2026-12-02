import mongoose from "mongoose";

const hrClearanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    clearanceType: {
      type: String,
      enum: ["Employment Clearance", "Resignation", "Retirement", "Transfer", "End of Contract"],
      default: "Employment Clearance",
    },
    requestDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected", "Completed"],
      default: "Pending",
    },
    requiredDocumentsCount: {
      type: Number,
      default: 4,
    },
    submittedDocumentsCount: {
      type: Number,
      default: 0,
    },
    hrRemarks: {
      type: String,
      default: "",
      trim: true,
    },
    documentPath: {
      type: String,
      trim: true,
      default: null,
    },
    documentOriginalName: {
      type: String,
      trim: true,
      default: null,
    },
    documentMimeType: {
      type: String,
      trim: true,
      default: null,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

const HRClearance = mongoose.model("HRClearance", hrClearanceSchema);
export default HRClearance;