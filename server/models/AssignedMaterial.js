import mongoose from 'mongoose';

const assignedMaterialSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      enum: ['Property', 'ICT', 'Library', 'Finance', 'Academic'],
    },
    material: {
      type: String,
      required: true,
      trim: true,
    },
    assetNo: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      default: 1,
      min: 1,
    },
    condition: {
      type: String,
      default: 'Good',
      trim: true,
    },
    assignedDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['Assigned', 'Returned', 'Damaged', 'Lost'],
      default: 'Assigned',
    },
    requestStatus: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Assigned'],
      default: 'Assigned',
    },
    remarks: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

const AssignedMaterial = mongoose.model('AssignedMaterial', assignedMaterialSchema);

export default AssignedMaterial;
