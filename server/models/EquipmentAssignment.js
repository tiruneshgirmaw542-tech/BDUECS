import mongoose from "mongoose";

const equipmentAssignmentSchema = new mongoose.Schema(
  {
    assignmentId: { type: String, unique: true, index: true },
    equipment: { type: mongoose.Schema.Types.ObjectId, ref: "ResearchEquipment", required: true, index: true },
    assignedEmployee: { type: String, required: true, trim: true, maxlength: 160 },
    assignedDepartment: { type: String, required: true, trim: true, maxlength: 160 },
    assignedLaboratory: { type: String, default: "", trim: true, maxlength: 160 },
    assignedAt: { type: Date, required: true, default: Date.now },
    expectedReturnDate: { type: Date, default: null },
    handoverCondition: { type: String, required: true, trim: true, maxlength: 80 },
    handoverNotes: { type: String, default: "", trim: true, maxlength: 2000 },
    status: { type: String, enum: ["Active", "Returned"], default: "Active", index: true },
    returnedAt: { type: Date, default: null },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

equipmentAssignmentSchema.pre("validate", function assignId() {
  if (!this.assignmentId && this._id) {
    this.assignmentId = `EAS-${new Date().getFullYear()}-${this._id.toString().slice(-8).toUpperCase()}`;
  }
});

export default mongoose.model("EquipmentAssignment", equipmentAssignmentSchema);
