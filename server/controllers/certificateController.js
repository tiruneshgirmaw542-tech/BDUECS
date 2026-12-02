import Certificate from "../models/Certificate.js";
import Clearance from "../models/Clearance.js";

const approvalDepartments = [
  ["Department Head", "deptHead"],
  ["Library", "library"],
  ["Finance", "finance"],
  ["Property", "property"],
  ["ICT", "ict"],
  ["Academic / Department", "academic"],
  ["HR", "hr"],
];

const nextCertificateNumber = async () => {
  const year = new Date().getFullYear();
  const prefix = `CERT-${year}-`;
  const certificates = await Certificate.find({ certificateNo: { $regex: `^${prefix}\\d+$` } })
    .select("certificateNo")
    .lean();
  const highestNumber = certificates.reduce((highest, certificate) => {
    const number = Number(String(certificate.certificateNo).slice(prefix.length));
    return Number.isFinite(number) ? Math.max(highest, number) : highest;
  }, 0);
  return `${prefix}${String(highestNumber + 1).padStart(3, "0")}`;
};

const buildApprovalSummary = (clearance) => approvalDepartments.map(([department, key]) => {
  const approval = clearance?.approvals?.[key];
  const status = approval?.status || "Pending";
  return {
    department,
    status,
    approvedBy: status === "Approved" ? `${department} Officer` : "Pending",
    date: approval?.approvedAt || null,
    comment: approval?.reason || "",
  };
});

// 1. ሁሉንም Certificates ማውጣት
export const getCertificates = async (req, res) => {
  try {
    const certificates = await Certificate.find()
      .populate({
        path: "employeeId",
        select: "employeeId designation department userId",
        populate: [
          { path: "userId", select: "name email profileImage" },
          { path: "department", select: "dep_name" },
        ],
      })
      .populate("generatedBy", "name email role")
      .sort({ createdAt: -1 });

    const formattedCertificates = await Promise.all(certificates.map(async (cert) => {
      const clearance = await Clearance.findOne({ employeeId: cert.employeeId?._id }).sort({ createdAt: -1 });
      return {
      _id: cert._id,
      certificateNo: cert.certificateNo,
      employeeName: cert.employeeId?.userId?.name || "N/A",
      employeeId: cert.employeeId?.employeeId || "N/A",
      employeeEmail: cert.employeeId?.userId?.email || "N/A",
      profileImage: cert.employeeId?.userId?.profileImage || "",
      department: cert.employeeId?.department?.dep_name || "N/A",
      issueDate: cert.issueDate,
      reason: cert.reason,
          generatedBy: cert.generatedBy || "N/A",
      designation: cert.employeeId?.designation || "N/A",
      approvalSummary: buildApprovalSummary(clearance),
      };
    }));

    return res.status(200).json({ success: true, certificates: formattedCertificates });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// 2. አዲስ Certificate ማመንጨት (Generate)
export const generateCertificate = async (req, res) => {
  try {
    const { clearanceId, employeeId, reason } = req.body;
    if (!clearanceId && !employeeId) return res.status(400).json({ success: false, message: "Clearance is required." });
    const clearance = clearanceId
      ? await Clearance.findById(clearanceId)
      : await Clearance.findOne({ employeeId }).sort({ createdAt: -1 });
    if (!clearance) return res.status(404).json({ success: false, message: "Clearance request not found." });
    const certificateEmployeeId = clearance.employeeId;
    const hrApprovalStatus = String(clearance.approvals?.hr?.status || '').toLowerCase();
    if (!['approved', 'completed', 'cleared'].includes(hrApprovalStatus)) {
      return res.status(400).json({ success: false, message: "HR must approve and complete the clearance before generating a certificate." });
    }
    if (String(clearance.status || '').toUpperCase() !== 'COMPLETED' && String(clearance.overallStatus || '').toLowerCase() !== 'completed') {
      return res.status(400).json({ success: false, message: "The clearance must be completed by HR before generating a certificate." });
    }
    const requiredDepartments = ["deptHead", "library", "finance", "property", "ict", "academic", "hr"];
    const incompleteDepartment = requiredDepartments.find((key) => !["approved", "completed", "cleared"].includes(String(clearance.approvals?.[key]?.status || '').toLowerCase()));
    if (incompleteDepartment) return res.status(400).json({ success: false, message: `Cannot generate certificate until ${incompleteDepartment} approval is completed.` });
    const existingCertificate = await Certificate.findOne({ employeeId: certificateEmployeeId }).sort({ createdAt: -1 });

    if (existingCertificate) {
      existingCertificate.issueDate = new Date();
      existingCertificate.reason = reason || existingCertificate.reason;
      existingCertificate.generatedBy = req.user?._id || req.user?.id || existingCertificate.generatedBy;
      await existingCertificate.save();
      return res.status(200).json({
        success: true,
        message: "Certificate regenerated successfully",
        certificate: existingCertificate,
      });
    }

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const newCertificate = new Certificate({
        employeeId: certificateEmployeeId,
        certificateNo: await nextCertificateNumber(),
        reason,
        generatedBy: req.user?._id || req.user?.id || null,
      });

      try {
        await newCertificate.save();
        return res.status(201).json({
          success: true,
          message: "Certificate generated successfully",
          certificate: newCertificate,
        });
      } catch (saveError) {
        if (saveError.code !== 11000 || attempt === 4) throw saveError;
      }
    }
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// 3. አንድ Certificate በ ID ማውጣት (ለ View/Print)
export const getCertificateById = async (req, res) => {
  try {
    const { id } = req.params;
    const certificate = await Certificate.findById(id).populate("generatedBy", "name email role").populate({
      path: "employeeId",
      select: "employeeId designation department userId",
      populate: [
        { path: "userId", select: "name email" },
        { path: "department", select: "dep_name" },
      ],
    });

    if (!certificate) {
      return res.status(404).json({ success: false, message: "Certificate not found" });
    }

    const clearance = await Clearance.findOne({ employeeId: certificate.employeeId?._id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      certificate: {
        ...certificate.toObject(),
        approvalSummary: buildApprovalSummary(clearance),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};