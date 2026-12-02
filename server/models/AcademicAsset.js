import mongoose from 'mongoose';

const academicAssetSchema = new mongoose.Schema({
  assetName: { type: String, required: true, trim: true, minlength: 2 },
  assetCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
  assetType: { type: String, required: true, trim: true },
  serialNumber: { type: String, trim: true, uppercase: true, default: '' },
  department: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  availableQuantity: { type: Number, required: true, min: 0, validate: Number.isInteger },
  purchaseDate: { type: Date, default: null },
  condition: { type: String, enum: ['Good', 'Fair', 'Poor'], default: 'Good' },
  status: { type: String, enum: ['Available', 'Assigned', 'Under Maintenance', 'Lost', 'Damaged'], default: 'Available' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
  assignedDate: { type: Date, default: null },
  assignmentNotes: { type: String, trim: true, default: '' },
  requestPurpose: { type: String, trim: true, default: '' },
  returnDate: { type: Date, default: null },
  returnCondition: { type: String, trim: true, default: '' },
  returnRemark: { type: String, trim: true, default: '' },
  maintenanceIssue: { type: String, trim: true, default: '' },
  maintenanceDate: { type: Date, default: null },
  repairCost: { type: Number, min: 0, default: 0 },
  technician: { type: String, trim: true, default: '' },
  maintenanceStatus: { type: String, enum: ['Pending', 'In Repair', 'Completed', ''], default: '' },
  repairNotes: { type: String, trim: true, default: '' },
  incidentType: { type: String, enum: ['Lost', 'Damaged', ''], default: '' },
  incidentDate: { type: Date, default: null },
  incidentDescription: { type: String, trim: true, default: '' },
  incidentCost: { type: Number, min: 0, default: 0 },
}, { timestamps: true });

export default mongoose.model('AcademicAsset', academicAssetSchema);
