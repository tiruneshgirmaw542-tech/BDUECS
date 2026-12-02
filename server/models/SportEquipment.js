import mongoose from "mongoose";

const sportEquipmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    quantity: { type: Number, required: true, min: 0 },
    available: { type: Number, min: 0, default: 0 },
    status: { type: String, enum: ["Available", "In Use", "Maintenance", "Damaged", "Lost"], default: "Available" },
    condition: { type: String, enum: ["Good", "Fair", "Damaged"], default: "Good" },
    notes: { type: String, default: "", maxlength: 500 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

sportEquipmentSchema.index({ name: "text", category: "text" });

const SportEquipment = mongoose.model("SportEquipment", sportEquipmentSchema);
export default SportEquipment;
