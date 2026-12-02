import mongoose from 'mongoose';

const materialRequestSchema = new mongoose.Schema(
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
    },
    materialDepartment: {
      type: String,
      default: '',
      trim: true,
    },
    materialName: {
      type: String,
      required: true,
      trim: true,
    },
    materialType: {
      type: String,
      default: '',
      trim: true,
    },
    assetNo: {
      type: String,
      default: '',
      trim: true,
    },
    quantity: {
      type: Number,
      default: 1,
      min: 1,
    },
    purpose: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Returned', 'Rejected', 'Assigned'],
      default: 'Pending',
    },
    remarks: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

const MaterialRequest = mongoose.model('MaterialRequest', materialRequestSchema);

export default MaterialRequest;
