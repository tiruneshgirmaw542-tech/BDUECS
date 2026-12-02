import mongoose from "mongoose";

const assetSchema = new mongoose.Schema(
  {
    assetName: { type: String, required: true, minlength: 2, trim: true },
    assetType: { type: String, required: true, enum: ['Computer', 'Furniture', 'Equipment', 'Office Equipment', 'Other'] },
    serialNumber: { type: String, required: true, unique: true, match: /^[A-Z0-9]+(?:[-_][A-Z0-9]+)*$/i, uppercase: true, trim: true },
    quantity: { type: Number, default: 1, min: 1, validate: Number.isInteger },
    availableQty: { type: Number, default: 1, min: 0 },
    campus: { type: String, default: "Property Store", trim: true },
    location: { type: String, default: "Property Store", trim: true },
    condition: { type: String, enum: ['New', 'Good', 'Fair', 'Damaged', 'Beyond Repair'], default: "Good" },
    registrationDate: { type: Date, default: Date.now, validate: { validator: (value) => !value || value <= new Date(), message: 'Registration date cannot be in the future.' } },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      default: null,
    },
    purchaseDate: { type: Date, default: null, validate: { validator: (value) => !value || value <= new Date(), message: 'Purchase date cannot be in the future.' } },
    purchasePrice: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["Available", "Assigned", "Partially Assigned", "Under Maintenance", "Damaged", "Lost", "Retired", "Disposed"],
      default: "Available",
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      default: null,
    },
    description: { type: String },
    maintenance: {
      problem: { type: String, default: '' },
      cost: { type: Number, default: 0 },
      status: { type: String, enum: ['Pending', 'Under Maintenance', 'Repaired', 'Not Repairable'], default: 'Pending' },
      updatedAt: { type: Date, default: null },
    },
    disposal: {
      condition: { type: String, enum: ['Damaged', 'Beyond Repair'], default: 'Beyond Repair' },
      reason: { type: String, default: '' },
      status: { type: String, enum: ['Pending Approval', 'Retired', 'Disposed'], default: 'Pending Approval' },
      submittedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

const Asset = mongoose.model("Asset", assetSchema);
export default Asset;