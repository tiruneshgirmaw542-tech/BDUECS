import mongoose from 'mongoose';

const ictAssetSchema = new mongoose.Schema(
  {
    assetName: {
      type: String,
      required: [true, 'Asset name is required'],
      minlength: [2, 'Asset name must contain at least 2 characters'],
      trim: true,
    },
    assetNumber: {
      type: String,
      required: [true, 'Asset number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      match: [/^[A-Z0-9]+(?:[-_][A-Z0-9]+)*$/, 'Asset number contains invalid characters'],
    },
    serialNumber: {
      type: String,
      required: [true, 'Serial number is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    deviceType: {
      type: String,
      required: [true, 'Device type is required'],
      enum: ['Laptop', 'Desktop', 'Printer', 'Monitor', 'Networking Equipment', 'Other'],
      default: 'Laptop',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be greater than 0'],
      validate: { validator: Number.isInteger, message: 'Quantity must be an integer' },
      default: 1,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['Assigned', 'Returned', 'Lost', 'Damaged', 'Available', 'Under Maintenance', 'Repaired', 'Not Repairable'],
      default: 'Available',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
    },
    condition: {
      type: String,
      enum: ['Excellent', 'Good', 'Fair', 'Poor', 'Damaged', 'Non-Functional'],
      default: 'Good',
    },
    assignedDepartment: { type: String, trim: true, default: '' },
    assignmentDate: { type: Date, default: null },
    maintenanceReason: { type: String, trim: true, default: '' },
    maintenanceDescription: { type: String, trim: true, default: '' },
    maintenanceDate: { type: Date, default: null },
    previousStatus: { type: String, trim: true, default: '' },
    issueType: { type: String, enum: ['Lost', 'Damaged', ''], default: '' },
    issueDescription: { type: String, trim: true, default: '' },
    reportedBy: { type: String, trim: true, default: '' },
    reportDate: { type: Date, default: null },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    imagePath: {
      type: String,
      trim: true,
      default: null,
    },
    imageOriginalName: {
      type: String,
      trim: true,
      default: null,
    },
    imageMimeType: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const ICTAsset = mongoose.model('ICTAsset', ictAssetSchema);
export default ICTAsset;