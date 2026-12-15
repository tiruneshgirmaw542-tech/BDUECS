import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import CollaborationActivity from "../models/CollaborationActivity.js";
import PartnershipAgreement from "../models/PartnershipAgreement.js";
import PartnershipMonitoring from "../models/PartnershipMonitoring.js";
import PartnershipPartner from "../models/PartnershipPartner.js";

const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "uploads");

const partnerFields = [
  "organizationName", "organizationType", "country", "regionCity", "contactPerson", "position",
  "email", "phone", "website", "partnershipType", "responsibleDepartment", "description",
];
const agreementFields = [
  "partner", "agreementTitle", "agreementType", "agreementNumber", "startDate", "expiryDate",
  "responsibleCoordinator",
];
const activityFields = [
  "partner", "agreement", "title", "activityType", "description", "department", "startDate",
  "endDate", "status", "progress", "achievements",
];
const monitoringFields = ["agreement", "reviewDate", "progress", "evaluation", "achievements", "actionItems"];

const pickFields = (source, fields) => Object.fromEntries(
  fields.filter((field) => Object.prototype.hasOwnProperty.call(source, field)).map((field) => [field, source[field]])
);

const documentInfo = (file) => file
  ? { path: `/uploads/${file.filename}`, originalName: file.originalname, mimeType: file.mimetype }
  : null;

const removeDocument = async (document) => {
  if (!document?.path || !document.path.startsWith("/uploads/")) return;
  const filePath = path.resolve(uploadDirectory, path.basename(document.path));
  if (!filePath.startsWith(`${uploadDirectory}${path.sep}`)) return;
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
};

const cleanupUploadedFile = async (file, error) => {
  if (!file) return;
  try {
    await removeDocument(documentInfo(file));
  } catch (cleanupError) {
    error.message = `${error.message} Uploaded file cleanup failed: ${cleanupError.message}`;
  }
};

const validateEmail = (email) => {
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid partner email address.");
  }
};

const validateDateRange = (startDate, endDate) => {
  if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
    throw new Error("The end date must be on or after the start date.");
  }
};

export const getPartnershipWorkspace = async (_req, res) => {
  try {
    const now = new Date();
    const expiringBefore = new Date(now);
    expiringBefore.setDate(expiringBefore.getDate() + 90);
    const [
      partners,
      agreements,
      activities,
      monitoring,
      totalPartners,
      activeAgreements,
      pendingAgreements,
      expiringSoon,
      expiredAgreements,
      internationalPartners,
    ] = await Promise.all([
      PartnershipPartner.find().sort({ updatedAt: -1 }).limit(500).lean(),
      PartnershipAgreement.find().populate("partner", "partnerId organizationName country partnershipType responsibleDepartment").sort({ updatedAt: -1 }).limit(500).lean(),
      CollaborationActivity.find().populate("partner", "partnerId organizationName").populate("agreement", "agreementId agreementTitle").sort({ updatedAt: -1 }).limit(500).lean(),
      PartnershipMonitoring.find().populate({
        path: "agreement",
        select: "agreementId agreementTitle partner",
        populate: { path: "partner", select: "organizationName partnerId" },
      }).sort({ reviewDate: -1 }).limit(500).lean(),
      PartnershipPartner.countDocuments(),
      PartnershipAgreement.countDocuments({ status: "Active", expiryDate: { $gte: now } }),
      PartnershipAgreement.countDocuments({ status: { $in: ["Draft", "Pending Review", "Pending Signing"] } }),
      PartnershipAgreement.countDocuments({
        status: { $nin: ["Closed", "Rejected"] },
        expiryDate: { $gte: now, $lte: expiringBefore },
      }),
      PartnershipAgreement.countDocuments({
        $or: [
          { status: "Closed", expiryDate: { $lt: now } },
          { expiryDate: { $lt: now }, status: { $nin: ["Closed", "Rejected"] } },
        ],
      }),
      PartnershipPartner.countDocuments({ partnershipType: "International" }),
    ]);

    return res.json({
      success: true,
      stats: { totalPartners, activeAgreements, pendingAgreements, expiringSoon, expiredAgreements, internationalPartners },
      data: { partners, agreements, activities, monitoring },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createPartnershipPartner = async (req, res) => {
  try {
    const payload = pickFields(req.body, partnerFields);
    validateEmail(payload.email);
    if (req.file) payload.supportingDocument = documentInfo(req.file);
    const partner = await PartnershipPartner.create({ ...payload, createdBy: req.user._id });
    return res.status(201).json({ success: true, message: "Partner registered successfully.", data: partner });
  } catch (error) {
    await cleanupUploadedFile(req.file, error);
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const updatePartnershipPartner = async (req, res) => {
  try {
    const partner = await PartnershipPartner.findById(req.params.id);
    if (!partner) return res.status(404).json({ success: false, message: "Partner not found." });
    const payload = pickFields(req.body, partnerFields);
    validateEmail(payload.email);
    const oldDocument = partner.supportingDocument;
    Object.assign(partner, payload);
    if (req.file) partner.supportingDocument = documentInfo(req.file);
    await partner.save();
    let message = "Partner updated successfully.";
    if (req.file && oldDocument?.path) {
      try {
        await removeDocument(oldDocument);
      } catch (cleanupError) {
        message = `Partner updated successfully, but the previous supporting document could not be removed: ${cleanupError.message}`;
      }
    }
    return res.json({ success: true, message, data: partner });
  } catch (error) {
    await cleanupUploadedFile(req.file, error);
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const deletePartnershipPartner = async (req, res) => {
  try {
    const partner = await PartnershipPartner.findById(req.params.id);
    if (!partner) return res.status(404).json({ success: false, message: "Partner not found." });
    if (await PartnershipAgreement.exists({ partner: partner._id })) {
      return res.status(409).json({ success: false, message: "Remove or reassign this partner's agreements before deleting the partner." });
    }
    await partner.deleteOne();
    await removeDocument(partner.supportingDocument);
    return res.json({ success: true, message: "Partner deleted successfully." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createPartnershipAgreement = async (req, res) => {
  try {
    const payload = pickFields(req.body, agreementFields);
    validateDateRange(payload.startDate, payload.expiryDate);
    if (!await PartnershipPartner.exists({ _id: payload.partner })) {
      throw new Error("Select a registered partner for this agreement.");
    }
    if (req.file) payload.agreementDocument = documentInfo(req.file);
    const agreement = await PartnershipAgreement.create({ ...payload, createdBy: req.user._id });
    return res.status(201).json({ success: true, message: "Agreement created successfully.", data: agreement });
  } catch (error) {
    await cleanupUploadedFile(req.file, error);
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const updatePartnershipAgreement = async (req, res) => {
  try {
    const agreement = await PartnershipAgreement.findById(req.params.id);
    if (!agreement) return res.status(404).json({ success: false, message: "Agreement not found." });
    const payload = pickFields(req.body, agreementFields);
    validateDateRange(payload.startDate ?? agreement.startDate, payload.expiryDate ?? agreement.expiryDate);
    if (payload.partner && !await PartnershipPartner.exists({ _id: payload.partner })) {
      throw new Error("Select a registered partner for this agreement.");
    }
    const oldDocument = agreement.agreementDocument;
    Object.assign(agreement, payload);
    if (req.file) agreement.agreementDocument = documentInfo(req.file);
    await agreement.save();
    let message = "Agreement updated successfully.";
    if (req.file && oldDocument?.path) {
      try {
        await removeDocument(oldDocument);
      } catch (cleanupError) {
        message = `Agreement updated successfully, but the previous document could not be removed: ${cleanupError.message}`;
      }
    }
    return res.json({ success: true, message, data: agreement });
  } catch (error) {
    await cleanupUploadedFile(req.file, error);
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const updatePartnershipAgreementStatus = async (req, res) => {
  try {
    const agreement = await PartnershipAgreement.findById(req.params.id);
    if (!agreement) return res.status(404).json({ success: false, message: "Agreement not found." });
    agreement.status = req.body.status;
    await agreement.save();
    return res.json({ success: true, message: "Agreement status updated.", data: agreement });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const updatePartnershipRenewalStatus = async (req, res) => {
  try {
    if (!["Approved", "Rejected"].includes(req.body.renewalStatus)) {
      return res.status(400).json({ success: false, message: "Choose an approved or rejected renewal decision." });
    }
    const agreement = await PartnershipAgreement.findById(req.params.id);
    if (!agreement) return res.status(404).json({ success: false, message: "Agreement not found." });
    if (agreement.renewalStatus !== "Requested") {
      return res.status(409).json({ success: false, message: "This agreement has no pending renewal request." });
    }
    agreement.renewalStatus = req.body.renewalStatus;
    await agreement.save();
    return res.json({ success: true, message: `Renewal request ${req.body.renewalStatus.toLowerCase()}.`, data: agreement });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const requestPartnershipRenewal = async (req, res) => {
  try {
    const agreement = await PartnershipAgreement.findById(req.params.id);
    if (!agreement) return res.status(404).json({ success: false, message: "Agreement not found." });
    if (agreement.renewalStatus === "Requested") {
      return res.status(409).json({ success: false, message: "A renewal request is already pending." });
    }
    agreement.renewalStatus = "Requested";
    agreement.renewalReason = String(req.body.reason || "").trim();
    agreement.renewalRequestedAt = new Date();
    await agreement.save();
    return res.json({ success: true, message: "Renewal request submitted.", data: agreement });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const deletePartnershipAgreement = async (req, res) => {
  try {
    const agreement = await PartnershipAgreement.findById(req.params.id);
    if (!agreement) return res.status(404).json({ success: false, message: "Agreement not found." });
    if (await CollaborationActivity.exists({ agreement: agreement._id }) || await PartnershipMonitoring.exists({ agreement: agreement._id })) {
      return res.status(409).json({ success: false, message: "Remove this agreement's activity and monitoring records before deleting it." });
    }
    await agreement.deleteOne();
    await removeDocument(agreement.agreementDocument);
    return res.json({ success: true, message: "Agreement deleted successfully." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createCollaborationActivity = async (req, res) => {
  try {
    const payload = pickFields(req.body, activityFields);
    validateDateRange(payload.startDate, payload.endDate);
    payload.agreement = payload.agreement || null;
    if (!await PartnershipPartner.exists({ _id: payload.partner })) {
      throw new Error("Select a registered partner for this activity.");
    }
    if (payload.agreement) {
      const agreement = await PartnershipAgreement.findById(payload.agreement).select("partner");
      if (!agreement || String(agreement.partner) !== String(payload.partner)) {
        throw new Error("Select an agreement belonging to the chosen partner.");
      }
    }
    const activity = await CollaborationActivity.create({ ...payload, createdBy: req.user._id });
    return res.status(201).json({ success: true, message: "Collaboration activity created.", data: activity });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const updateCollaborationActivity = async (req, res) => {
  try {
    const activity = await CollaborationActivity.findById(req.params.id);
    if (!activity) return res.status(404).json({ success: false, message: "Collaboration activity not found." });
    const payload = pickFields(req.body, activityFields);
    validateDateRange(payload.startDate ?? activity.startDate, payload.endDate ?? activity.endDate);
    if (Object.prototype.hasOwnProperty.call(payload, "agreement")) payload.agreement = payload.agreement || null;
    const partnerId = payload.partner || activity.partner;
    if (payload.partner && !await PartnershipPartner.exists({ _id: payload.partner })) {
      throw new Error("Select a registered partner for this activity.");
    }
    if (payload.agreement) {
      const agreement = await PartnershipAgreement.findById(payload.agreement).select("partner");
      if (!agreement || String(agreement.partner) !== String(partnerId)) {
        throw new Error("Select an agreement belonging to the chosen partner.");
      }
    }
    Object.assign(activity, payload);
    await activity.save();
    return res.json({ success: true, message: "Collaboration activity updated.", data: activity });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteCollaborationActivity = async (req, res) => {
  try {
    const activity = await CollaborationActivity.findByIdAndDelete(req.params.id);
    if (!activity) return res.status(404).json({ success: false, message: "Collaboration activity not found." });
    return res.json({ success: true, message: "Collaboration activity deleted." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createPartnershipMonitoring = async (req, res) => {
  try {
    const payload = pickFields(req.body, monitoringFields);
    if (!await PartnershipAgreement.exists({ _id: payload.agreement })) {
      throw new Error("Select an existing agreement for this monitoring review.");
    }
    const record = await PartnershipMonitoring.create({ ...payload, reviewedBy: req.user._id });
    return res.status(201).json({ success: true, message: "Monitoring review recorded.", data: record });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const deletePartnershipMonitoring = async (req, res) => {
  try {
    const record = await PartnershipMonitoring.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ success: false, message: "Monitoring record not found." });
    return res.json({ success: true, message: "Monitoring record deleted." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
