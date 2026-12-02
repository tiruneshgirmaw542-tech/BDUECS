import mongoose from "mongoose";

const sportEquipmentAssignmentSchema = new mongoose.Schema(
  {
    equipment: { type: mongoose.Schema.Types.ObjectId, ref: "SportEquipment", required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
    quantity: { type: Number, required: true, min: 1 },
    condition: { type: String, enum: ["New", "Good", "Fair", "Damaged"], default: "Good" },
    status: { type: String, enum: ["Assigned", "Returned", "Lost", "Damaged"], default: "Assigned" },
    assignedDate: { type: Date, default: Date.now },
    returnedDate: { type: Date, default: null },
    remarks: { type: String, default: "", maxlength: 500 },
    issueDescription: { type: String, default: "", maxlength: 500 },
    repairReplacementCost: { type: Number, min: 0, default: 0 },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

const SportEquipmentAssignment = mongoose.model("SportEquipmentAssignment", sportEquipmentAssignmentSchema);
export default SportEquipmentAssignment;
