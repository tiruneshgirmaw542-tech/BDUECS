import mongoose from "mongoose";

const equipmentRequestSchema = new mongoose.Schema(
  {
    requestId: { type: String, unique: true, index: true },
    equipment: { type: mongoose.Schema.Types.ObjectId, ref: "ResearchEquipment", default: null, index: true },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "EquipmentAssignment", default: null },
    requestedCategory: { type: String, default: "", trim: true, maxlength: 120 },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    department: { type: String, required: true, trim: true, maxlength: 160 },
    purpose: { type: String, required: true, trim: true, maxlength: 2000 },
    expectedReturnDate: { type: Date, default: null },
    status: { type: String, enum: ["Pending", "Approved", "Rejected", "Fulfilled", "Cancelled"], default: "Pending", index: true },
    decisionNotes: { type: String, default: "", trim: true, maxlength: 2000 },
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    decidedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

equipmentRequestSchema.pre("validate", function assignId() {
  if (!this.requestId && this._id) {
    this.requestId = `ERQ-${new Date().getFullYear()}-${this._id.toString().slice(-8).toUpperCase()}`;
  }
});

export default mongoose.model("EquipmentRequest", equipmentRequestSchema);
