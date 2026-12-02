import mongoose from "mongoose";

const approvalStatusEnum = ["Pending", "Approved", "Rejected", "Returned", "Completed"];
const clearanceStatusEnum = [
  "PENDING_DEPARTMENT_HEAD",
  "DEPARTMENT_HEAD_APPROVED",
  "IN_PROGRESS",
  "COMPLETED",
  "RETURNED",
  "REJECTED",
  "Pending Dept Head Approval",
  "In Progress",
  "Completed",
  "Rejected",
  "Approved",
];

const approvalObject = {
  status: {
    type: String,
    enum: approvalStatusEnum,
    default: "Pending",
  },
  approvedAt: { type: Date, default: null },
  reason: { type: String, default: "" },
};

const clearanceSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: false,
    },
    departmentHeadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      default: null,
    },
    reason: {
      type: String,
      required: true,
    },
    requestSource: {
      type: String,
      enum: ["employee", "hr"],
      default: "employee",
    },
    clearanceType: { type: String, default: "Employee Clearance" },
    effectiveSeparationDate: { type: Date, default: null },
    supportingDocument: {
      path: { type: String, default: null },
      originalName: { type: String, default: null },
      mimeType: { type: String, default: null },
    },
    // status እና overallStatus አንድ አይነት ፍሰት እንዲኖራቸው ተስተካክሏል
    status: {
      type: String,
      enum: clearanceStatusEnum,
      default: "PENDING_DEPARTMENT_HEAD",
    },
    overallStatus: {
      type: String,
      enum: ["Pending Dept Head Approval", "In Progress", "Completed", "Returned", "Rejected"],
      default: "Pending Dept Head Approval",
    },
    remarks: { type: String, default: "" },
    requestDate: { type: Date, default: Date.now },
    approvals: {
      deptHead: { ...approvalObject },
      library: { ...approvalObject },
      finance: {
        ...approvalObject,
        recordChecked: { type: Boolean, default: false },
        noOutstandingObligation: { type: Boolean, default: false },
      },
      property: { ...approvalObject },
      ict: {
        ...approvalObject,
        recordChecked: { type: Boolean, default: false },
        noOutstandingObligation: { type: Boolean, default: false },
        hardwareVerified: { type: Boolean, default: false },
        accountAccessRevoked: { type: Boolean, default: false },
      },
      academic: {
        ...approvalObject,
        isRequired: { type: Boolean, default: false },
      },
      sport: { ...approvalObject },
      hr: { ...approvalObject },
    },
  },
  { timestamps: true }
);

clearanceSchema.pre('validate', function validateDepartmentHeadGate() {
  const departmentHeadApproved = ['Approved', 'Returned', 'Rejected'].includes(this.approvals?.deptHead?.status)
    || this.status === 'DEPARTMENT_HEAD_APPROVED'
    || this.status === 'IN_PROGRESS'
    || this.status === 'COMPLETED';
  const downstreamKeys = ['library', 'finance', 'property', 'ict', 'sport', 'academic', 'hr'];
  const hasDownstreamApproval = downstreamKeys.some((key) => ['Approved', 'Completed'].includes(this.approvals?.[key]?.status));

  if (!departmentHeadApproved && hasDownstreamApproval) {
    throw new Error('Department Head approval is required before creating department approvals.');
  }
});

const Clearance = mongoose.model("Clearance", clearanceSchema);
export default Clearance;