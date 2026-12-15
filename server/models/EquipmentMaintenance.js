import mongoose from "mongoose";

const equipmentMaintenanceSchema = new mongoose.Schema(
  {
    equipment: { type: mongoose.Schema.Types.ObjectId, ref: "ResearchEquipment", required: true, index: true },
    serviceType: { type: String, enum: ["Repair", "Preventive Maintenance", "Calibration", "Inspection", "Other"], required: true },
    date: { type: Date, required: true, default: Date.now },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    cost: { type: Number, min: 0, default: 0 },
    performedBy: { type: String, default: "", trim: true, maxlength: 160 },
    notes: { type: String, default: "", trim: true, maxlength: 2000 },
    status: { type: String, enum: ["Open", "In Progress", "Completed"], default: "Open", index: true },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model("EquipmentMaintenance", equipmentMaintenanceSchema);
