import mongoose from "mongoose";

const equipmentReturnSchema = new mongoose.Schema(
  {
    equipment: { type: mongoose.Schema.Types.ObjectId, ref: "ResearchEquipment", required: true, index: true },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "EquipmentAssignment", required: true, index: true },
    returnedAt: { type: Date, required: true, default: Date.now },
    condition: { type: String, enum: ["New", "Excellent", "Good", "Fair", "Poor", "Damaged", "Lost"], required: true },
    inspectionNotes: { type: String, default: "", trim: true, maxlength: 2000 },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export default mongoose.model("EquipmentReturn", equipmentReturnSchema);
