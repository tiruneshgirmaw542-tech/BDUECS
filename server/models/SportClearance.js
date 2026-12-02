import mongoose from "mongoose";

const approvalStatuses = ["Pending", "Approved", "Rejected", "Returned", "Completed"];
const requestStatuses = [
	"PENDING_DEPARTMENT_HEAD",
	"DEPARTMENT_HEAD_APPROVED",
	"IN_PROGRESS",
	"COMPLETED",
	"RETURNED",
	"REJECTED",
];

const approvalSchema = new mongoose.Schema(
	{
		status: {
			type: String,
			enum: approvalStatuses,
			default: "Pending",
		},
		approvedBy: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			default: null,
		},
		approvedAt: {
			type: Date,
			default: null,
		},
		reason: {
			type: String,
			trim: true,
			maxlength: 1000,
			default: "",
		},
	},
	{ _id: false }
);

const equipmentRequestSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: [true, "Equipment name is required"],
			trim: true,
			maxlength: 120,
		},
		category: {
			type: String,
			required: [true, "Equipment category is required"],
			trim: true,
			maxlength: 60,
		},
		quantity: {
			type: Number,
			required: [true, "Equipment quantity is required"],
			min: [1, "Equipment quantity must be at least 1"],
		},
	},
	{ _id: false }
);

const sportClearanceSchema = new mongoose.Schema(
	{
		employeeId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Employee",
			required: [true, "Employee reference is required"],
			index: true,
		},
		departmentId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Department",
			required: [true, "Department reference is required"],
			index: true,
		},
		departmentHeadId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			default: null,
		},
		requestedBy: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: [true, "Request owner is required"],
		},
		clearanceType: {
			type: String,
			enum: ["Equipment", "Facility", "Service", "Sport Clearance"],
			default: "Sport Clearance",
		},
		reason: {
			type: String,
			required: [true, "Request reason is required"],
			trim: true,
			minlength: [3, "Request reason must contain at least 3 characters"],
			maxlength: [1000, "Request reason cannot exceed 1000 characters"],
		},
		equipment: {
			type: equipmentRequestSchema,
			default: null,
		},
		facilityName: {
			type: String,
			trim: true,
			maxlength: 120,
			default: "",
		},
		supportingDocument: {
			path: { type: String, default: null },
			originalName: { type: String, default: null },
			mimeType: { type: String, default: null },
		},
		status: {
			type: String,
			enum: requestStatuses,
			default: "PENDING_DEPARTMENT_HEAD",
			index: true,
		},
		overallStatus: {
			type: String,
			enum: ["Pending Dept Head Approval", "In Progress", "Completed", "Returned", "Rejected"],
			default: "Pending Dept Head Approval",
			index: true,
		},
		remarks: {
			type: String,
			trim: true,
			maxlength: 1000,
			default: "",
		},
		requestDate: {
			type: Date,
			default: Date.now,
			index: true,
		},
		approvals: {
			deptHead: { type: approvalSchema, default: () => ({}) },
			sport: { type: approvalSchema, default: () => ({}) },
		},
	},
	{ timestamps: true }
);

sportClearanceSchema.index({ departmentId: 1, "approvals.sport.status": 1, createdAt: -1 });
sportClearanceSchema.index({ employeeId: 1, createdAt: -1 });

sportClearanceSchema.pre("validate", function validateSportRequest(next) {
	if (this.clearanceType === "Equipment" && !this.equipment) {
		this.invalidate("equipment", "Equipment details are required for equipment requests.");
	}

	if (this.clearanceType === "Facility" && !this.facilityName?.trim()) {
		this.invalidate("facilityName", "Facility name is required for facility requests.");
	}

	const departmentHeadStatus = this.approvals?.deptHead?.status;
	const sportStatus = this.approvals?.sport?.status;

	if (departmentHeadStatus === "Approved" && this.status === "PENDING_DEPARTMENT_HEAD") {
		this.status = "DEPARTMENT_HEAD_APPROVED";
	}

	if (["Approved", "Completed"].includes(sportStatus)) {
		this.status = sportStatus === "Completed" ? "COMPLETED" : "IN_PROGRESS";
		this.overallStatus = sportStatus === "Completed" ? "Completed" : "In Progress";
	} else if (["Rejected", "Returned"].includes(sportStatus)) {
		this.status = sportStatus.toUpperCase();
		this.overallStatus = sportStatus;
	} else if (departmentHeadStatus === "Approved") {
		this.overallStatus = "In Progress";
	}

	next();
});

sportClearanceSchema.methods.recordSportDecision = function recordSportDecision({ decision, userId, reason = "" }) {
	if (!["Approved", "Rejected", "Returned", "Completed"].includes(decision)) {
		throw new Error("Invalid sport clearance decision.");
	}

	this.approvals.sport.status = decision;
	this.approvals.sport.approvedBy = userId;
	this.approvals.sport.approvedAt = new Date();
	this.approvals.sport.reason = reason.trim();
	return this.save();
};

const SportClearance = mongoose.model("SportClearance", sportClearanceSchema);
export default SportClearance;
