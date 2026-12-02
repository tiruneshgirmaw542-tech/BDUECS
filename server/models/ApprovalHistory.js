import mongoose from "mongoose";

const approvalHistorySchema = new mongoose.Schema(
  {
    clearanceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clearance",
    },
    employeeName: {
      type: String,
      required: true,
    },
    department: {
      type: String,
      required: true,
    },
    approvedBy: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      enum: ["Approved", "Rejected", "Returned", "Pending"],
      required: true,
    },
    status: {
      type: String,
      enum: ["Approved", "Rejected", "Returned", "Pending"],
      required: true,
    },
    remarks: {
      type: String,
      default: "",
    },
    clearanceType: {
      type: String,
      default: "Finance", // Can be Finance, Academic, Library, etc.
    },
  },
  { timestamps: true }
);

const ApprovalHistory = mongoose.model("ApprovalHistory", approvalHistorySchema);
export default ApprovalHistory;
