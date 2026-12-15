import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    path: { type: String, default: "" },
    originalName: { type: String, default: "" },
    mimeType: { type: String, default: "" },
  },
  { _id: false }
);

const maintenanceRecordSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, default: Date.now },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    cost: { type: Number, min: 0, default: 0 },
    performedBy: { type: String, default: "", trim: true },
    notes: { type: String, default: "", trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

const researchEquipmentSchema = new mongoose.Schema(
  {
    equipmentId: { type: String, unique: true, index: true },
    equipmentName: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 3000 },
    serialNumber: { type: String, default: "", trim: true, maxlength: 120 },
    model: { type: String, default: "", trim: true, maxlength: 120 },
    manufacturer: { type: String, default: "", trim: true, maxlength: 160 },
    purchaseDate: { type: Date, default: null },
    purchaseCost: { type: Number, min: 0, default: 0 },
    supplier: { type: String, default: "", trim: true, maxlength: 200 },
    fundingSource: { type: String, default: "", trim: true, maxlength: 200 },
    department: { type: String, default: "", trim: true, maxlength: 160 },
    laboratory: { type: String, default: "", trim: true, maxlength: 160 },
    location: { type: String, required: true, trim: true, maxlength: 200 },
    equipmentImage: { type: attachmentSchema, default: () => ({}) },
    supportingDocument: { type: attachmentSchema, default: () => ({}) },
    assignedDepartment: { type: String, default: "", trim: true, maxlength: 160 },
    assignedEmployee: { type: String, default: "", trim: true, maxlength: 160 },
    condition: {
      type: String,
      enum: ["New", "Excellent", "Good", "Fair", "Poor", "Damaged"],
      default: "Good",
    },
    availabilityStatus: {
      type: String,
      enum: ["Available", "Assigned", "Under Maintenance", "Damaged", "Lost", "Retired"],
      default: "Available",
    },
    maintenanceHistory: { type: [maintenanceRecordSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

researchEquipmentSchema.pre("validate", function assignEquipmentId() {
  if (!this.equipmentId && this._id) {
    this.equipmentId = `EQ-${new Date().getFullYear()}-${this._id.toString().slice(-8).toUpperCase()}`;
  }
});

export default mongoose.model("ResearchEquipment", researchEquipmentSchema);
