import mongoose from 'mongoose';

const propertyClearanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: [true, 'Employee reference is required'],
    },
    employeeCustomId: {
      type: String,
      required: true,
      trim: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
    },
    requestDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Completed'],
      default: 'Pending',
    },
    outstandingItems: {
      type: Number,
      default: 0,
    },
    unreturnedAssets: {
      type: Number,
      default: 0,
    },
    damagedItems: {
      type: Number,
      default: 0,
    },
    decision: {
      type: String,
      enum: ['Approved', 'Rejected', 'Pending'],
      default: 'Pending',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedByName: {
      type: String,
      default: 'Property Officer',
    },
    approvalDate: {
      type: Date,
    },
    comment: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for faster dashboard queries
propertyClearanceSchema.index({ status: 1 });
propertyClearanceSchema.index({ employeeCustomId: 1 });
propertyClearanceSchema.index({ department: 1 });

const PropertyClearance = mongoose.model('PropertyClearance', propertyClearanceSchema);

export default PropertyClearance;