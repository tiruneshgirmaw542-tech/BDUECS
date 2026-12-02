import Employee from "../models/Employee.js";
import Clearance from "../models/Clearance.js";
import LibraryAsset from "../models/LibraryAsset.js";
import AssignedMaterial from "../models/AssignedMaterial.js";
import MaterialRequest from "../models/MaterialRequest.js";
import MaterialReturnRequest from "../models/MaterialReturnRequest.js";
import Notification from "../models/Notification.js";
import ApprovalHistory from "../models/ApprovalHistory.js";
import { notifyEmployeeOfClearanceDecision } from "../utils/employeeClearanceNotification.js";

const normalizeLibraryAsset = (asset = {}) => ({
  ...asset,
  materialName: asset.materialName || asset.bookTitle || "Unnamed Material",
  materialType: asset.materialType || asset.bookType || "Book",
  code: asset.code || asset.bookAccessionNo || "N/A",
  quantity: Number(asset.quantity ?? asset.availableQty ?? 1),
  availableQty: Number(asset.availableQty ?? asset.quantity ?? 1),
  condition: asset.condition || "Good",
  location: asset.location || "",
  status: asset.status || "Available",
  employeeName: asset.employeeId?.userId?.name || "",
});

// 1. Get Library Summary
export const getLibrarySummary = async (req, res) => {
  try {
    const [clearances, assets] = await Promise.all([
      Clearance.find({}).populate({
        path: "employeeId",
        select: "employeeId designation",
        populate: [
          { path: "userId", select: "name" },
          { path: "department", select: "dep_name" },
        ],
      }).sort({ updatedAt: -1 }).lean(),
      LibraryAsset.find({}).populate({
        path: "employeeId",
        select: "employeeId",
        populate: { path: "userId", select: "name" },
      }).sort({ updatedAt: -1 }).lean(),
    ]);
    const libraryStatus = (clearance) => clearance.approvals?.library?.status || "Pending";
    const pendingRequests = clearances.filter((clearance) => ["Pending", "Pending Dept Head Approval"].includes(libraryStatus(clearance))).length;
    const approvedRequests = clearances.filter((clearance) => libraryStatus(clearance) === "Approved").length;
    const rejectedRequests = clearances.filter((clearance) => libraryStatus(clearance) === "Rejected").length;
    const completedRequests = clearances.filter((clearance) => clearance.overallStatus === "Completed" || clearance.status === "Completed").length;
    const overdue = assets.filter((asset) => asset.status === "Overdue" || (asset.dueDate && new Date(asset.dueDate) < new Date() && asset.status === "Borrowed"));
    const unpaidFines = assets.filter((asset) => Number(asset.fineAmount || 0) > 0 && !asset.isFinePaid);
    const activity = clearances.slice(0, 5).map((clearance) => {
      const status = libraryStatus(clearance);
      const employee = clearance.employeeId;
      return {
        _id: clearance._id,
        activity: status === "Approved" ? "Library clearance approved" : status === "Rejected" ? "Library clearance rejected" : "New clearance request",
        employee: employee?.userId?.name || "Employee",
        employeeId: employee?.employeeId || "N/A",
        time: clearance.updatedAt || clearance.createdAt,
        status: status === "Pending" || status === "Pending Dept Head Approval" ? "Pending" : status,
        clearanceId: clearance._id,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        totalRequests: clearances.length,
        pendingRequests,
        approvedRequests,
        rejectedRequests,
        completedRequests,
        totalAssets: assets.length,
        borrowedBooks: assets.filter((asset) => asset.status === "Borrowed").length,
        overdueBooks: overdue.length,
        unpaidFines: unpaidFines.reduce((total, asset) => total + Number(asset.fineAmount || 0), 0),
        unpaidFineCount: unpaidFines.length,
        userName: req.user?.name || req.user?.fullName || '',
        recentActivities: activity,
        overdueItems: overdue.slice(0, 5).map((asset) => ({
          _id: asset._id,
          title: asset.bookTitle,
          employee: asset.employeeId?.userId?.name || "Employee",
          dueDate: asset.dueDate,
          fineAmount: asset.fineAmount || 0,
        })),
        outstandingFines: unpaidFines.slice(0, 5).map((asset) => ({
          _id: asset._id,
          employee: asset.employeeId?.userId?.name || "Employee",
          employeeId: asset.employeeId?.employeeId || "N/A",
          amount: Number(asset.fineAmount || 0),
          updatedAt: asset.updatedAt || asset.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error("Error fetching library summary:", error);
    return res.status(500).json({ success: false, error: "Server Error fetching summary" });
  }
};

// 2. Get Clearance Requests
export const getClearanceRequests = async (req, res) => {
  try {
    const requests = await Clearance.find({ 'approvals.deptHead.status': 'Approved' })
      .populate({
        path: "employeeId",
        select: "userId employeeId email department designation position campus",
        populate: [
          { path: "userId", select: "name email" },
          { path: "department", select: "dep_name" },
        ],
      })
      .populate("departmentId", "dep_name")
      .sort({ createdAt: -1 });

    const formattedRequests = requests.map((request) => ({
      ...request.toObject(),
      employeeId: request.employeeId?.employeeId || request.employeeId || null,
      employee: request.employeeId || null,
      employeeName: request.employeeId?.userId?.name || 'N/A',
      department: request.departmentId?.dep_name || request.employeeId?.department?.dep_name || 'N/A',
      requestDate: request.requestDate || request.createdAt || null,
      libraryStatus: request.approvals?.library?.status || 'Pending',
      name: request.employeeId?.userId?.name || 'N/A',
      email: request.employeeId?.userId?.email || 'N/A',
      dept: request.departmentId?.dep_name || request.employeeId?.department?.dep_name || 'N/A',
    }));

    return res.status(200).json({ success: true, requests: formattedRequests });
  } catch (error) {
    console.error("Error fetching clearance requests:", error);
    return res.status(500).json({ success: false, error: "Server Error fetching requests" });
  }
};

// 3. Get Library Approval History
export const getLibraryHistory = async (req, res) => {
  try {
    const historyEntries = await ApprovalHistory.find({ clearanceType: 'Library' })
      .sort({ createdAt: -1 })
      .lean();

    const loggedHistory = historyEntries.map((entry) => ({
      ...entry,
      requestId: entry.clearanceId || entry._id,
      name: entry.employeeName,
      employeeName: entry.employeeName,
      decision: entry.status || entry.action,
      remark: entry.remarks || '-',
      date: entry.createdAt || entry.date,
      by: entry.approvedBy,
    }));

    const requests = await Clearance.find({}).populate({
      path: 'employeeId',
      select: 'userId employeeId department',
      populate: [
        { path: 'userId', select: 'name' },
        { path: 'department', select: 'dep_name' },
      ],
    }).populate('departmentId', 'dep_name').sort({ updatedAt: -1 }).lean();

    const legacyHistory = requests
      .filter((request) => !historyEntries.some((entry) => String(entry.clearanceId) === String(request._id)))
      .map((request) => {
      const approval = request.approvals?.library || {};
      const decision = approval.status || request.status || request.overallStatus || 'Approved';
      return {
        _id: request._id,
        requestId: request._id,
        name: request.employeeId?.userId?.name || 'N/A',
        employeeName: request.employeeId?.userId?.name || 'N/A',
        employeeId: request.employeeId?.employeeId || 'N/A',
        department: request.departmentId?.dep_name || request.employeeId?.department?.dep_name || 'N/A',
        decision,
        status: decision,
        remark: approval.reason || request.remarks || request.reason || '-',
        date: approval.approvedAt || request.updatedAt || request.createdAt,
        createdAt: request.createdAt,
        by: req.user?.name || req.user?.fullName || 'Library Officer',
      };
      });

    return res.status(200).json({ success: true, history: [...loggedHistory, ...legacyHistory] });
  } catch (error) {
    console.error('Error fetching library history:', error);
    return res.status(500).json({ success: false, error: 'Server Error fetching library history' });
  }
};

// 4. Get Clearance Details
export const getClearanceDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const clearance = await Clearance.findById(id).populate({
      path: "employeeId",
      select: "userId employeeId email department designation position campus",
      populate: [
        { path: "userId", select: "name email" },
        { path: "department", select: "dep_name" },
      ],
    });

    if (!clearance) {
      return res.status(404).json({ success: false, error: "Clearance request not found" });
    }

    return res.status(200).json({
      success: true,
      clearance: {
        ...clearance.toObject(),
        campus: clearance.employeeId?.campus || clearance.campus || "",
        effectiveSeparationDate: clearance.effectiveSeparationDate || null,
      },
    });
  } catch (error) {
    console.error("Error fetching clearance details:", error);
    return res.status(500).json({ success: false, error: "Server Error fetching details" });
  }
};

// 4. Get All Library Assets
export const getAllLibraryAssets = async (req, res) => {
  try {
    const assets = await LibraryAsset.find({})
      .populate({
        path: "employeeId",
        select: "employeeId userId",
        populate: { path: "userId", select: "name" },
      })
      .sort({ updatedAt: -1 })
      .lean();

    const normalizedAssets = assets.map(normalizeLibraryAsset);

    return res.status(200).json({
      success: true,
      count: normalizedAssets.length,
      assets: normalizedAssets,
      data: normalizedAssets,
    });
  } catch (error) {
    console.error("Error fetching library assets:", error);
    return res.status(500).json({ success: false, error: "Server Error fetching assets" });
  }
};

// 4.1 Get Material Requests
export const getLibraryMaterialRequests = async (req, res) => {
  try {
    const [requests, libraryAssets] = await Promise.all([
      MaterialRequest.find({})
        .populate({
          path: "employeeId",
          select: "employeeId userId department",
          populate: [
            { path: "userId", select: "name" },
            { path: "department", select: "dep_name" },
          ],
        })
        .sort({ createdAt: -1 })
        .lean(),
      LibraryAsset.find({}, "materialName department").lean(),
    ]);

    const libraryAssetNames = new Set(
      libraryAssets
        .map((asset) => asset.materialName)
        .filter(Boolean)
        .map((name) => String(name).trim().toLowerCase()),
    );

    const formattedRequests = requests
      .filter((request) => {
        const departmentName = String(request.department || request.employeeId?.department?.dep_name || '').trim().toLowerCase();
        const materialName = String(request.materialName || '').trim().toLowerCase();
        return departmentName === 'library' || libraryAssetNames.has(materialName);
      })
      .map((request) => ({
        ...request,
        employeeName: request.employeeId?.userId?.name || "N/A",
        employeeNumber: request.employeeId?.employeeId || "N/A",
        department: request.department || request.employeeId?.department?.dep_name || "N/A",
        materialName: request.materialName || "N/A",
        quantity: Number(request.quantity || 1),
        purpose: request.purpose || "",
        status: request.status || "Pending",
      }));

    return res.status(200).json({ success: true, requests: formattedRequests });
  } catch (error) {
    console.error("Error fetching library material requests:", error);
    return res.status(500).json({ success: false, error: "Server Error fetching material requests" });
  }
};

// 4.2 Get Return Requests
export const getLibraryReturnRequests = async (req, res) => {
  try {
    const requests = await MaterialReturnRequest.find({ department: 'Library' })
      .populate({
        path: "employeeId",
        select: "employeeId userId department",
        populate: [
          { path: "userId", select: "name" },
          { path: "department", select: "dep_name" },
        ],
      })
      .sort({ createdAt: -1 })
      .lean();

    const formattedRequests = requests.map((request) => ({
      ...request,
      employeeName: request.employeeId?.userId?.name || "N/A",
      department: request.department || request.employeeId?.department?.dep_name || "N/A",
      material: request.material || "N/A",
      assetNo: request.assetNo || "",
      returnStatus: request.returnStatus || "Pending",
      paymentStatus: request.paymentStatus || "Unpaid",
      officerRemarks: request.officerRemarks || "",
      repairReplacementCost: Number(request.repairReplacementCost || 0),
      createdAt: request.createdAt,
    }));

    return res.status(200).json({ success: true, requests: formattedRequests });
  } catch (error) {
    console.error("Error fetching library return requests:", error);
    return res.status(500).json({ success: false, error: "Server Error fetching return requests" });
  }
};

// 4.3 Register Library Material
export const registerLibraryAsset = async (req, res) => {
  try {
    const {
      materialName,
      department,
      materialType,
      code,
      quantity,
      condition,
      location,
      status,
    } = req.body;

    if (!materialName || !code || !department) {
      return res.status(400).json({ success: false, error: "Material name, department, and code are required." });
    }
    const allowedStatuses = ["Available", "Unavailable", "Damaged", "Lost"];
    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: "Please select a valid material status." });
    }
    const existingCode = await LibraryAsset.exists({ code: code.trim() });
    if (existingCode) {
      return res.status(409).json({ success: false, error: "This Code / Asset ID already exists. Please use a unique value." });
    }

    const asset = await LibraryAsset.create({
      materialName,
      department,
      materialType: materialType || "Book / Reference",
      code: code,
      quantity: Number(quantity || 1),
      availableQty: Number(quantity || 1),
      assignedQty: 0,
      condition: condition || "New",
      location: location || "",
      status: status || "Available",
      bookTitle: materialName,
      bookAccessionNo: code,
      issueDate: new Date(),
      dueDate: new Date(),
      employeeId: null,
    });

    return res.status(201).json({
      success: true,
      message: "Material registered successfully.",
      asset: normalizeLibraryAsset(asset.toObject ? asset.toObject() : asset),
    });
  } catch (error) {
    console.error("Error registering library asset:", error);
    return res.status(500).json({ success: false, error: "Server Error registering material" });
  }
};

// 4.4 Approve Library Material Request
export const approveLibraryMaterialRequest = async (req, res) => {
  try {
    const request = await MaterialRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ success: false, error: "Material request not found." });
    }

    request.status = "Approved";
    await request.save();

    return res.status(200).json({ success: true, message: "Material request approved.", request });
  } catch (error) {
    console.error("Error approving material request:", error);
    return res.status(500).json({ success: false, error: "Server Error approving material request" });
  }
};

// 4.5 Reject Library Material Request
export const rejectLibraryMaterialRequest = async (req, res) => {
  try {
    const request = await MaterialRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ success: false, error: "Material request not found." });
    }

    request.status = "Rejected";
    request.remarks = req.body?.remarks || "Rejected by Library Officer";
    await request.save();

    return res.status(200).json({ success: true, message: "Material request rejected.", request });
  } catch (error) {
    console.error("Error rejecting material request:", error);
    return res.status(500).json({ success: false, error: "Server Error rejecting material request" });
  }
};

// 4.6 Inspect Return Request
export const inspectReturnRequest = async (req, res) => {
  try {
    const { returnStatus, condition, officerRemarks } = req.body || {};
    const repairReplacementCost = Number(req.body?.repairReplacementCost);
    const validConditions = ['New', 'Good', 'Fair', 'Damaged'];
    if (!['Returned', 'Damaged', 'Lost'].includes(returnStatus)) {
      return res.status(400).json({ success: false, error: 'Return status must be Returned, Damaged, or Lost.' });
    }
    if (!validConditions.includes(condition)) {
      return res.status(400).json({ success: false, error: 'Select a valid material condition.' });
    }
    if (!String(officerRemarks || '').trim()) {
      return res.status(400).json({ success: false, error: 'Inspection note is required.' });
    }
    if (!Number.isFinite(repairReplacementCost) || repairReplacementCost < 0 || (['Damaged', 'Lost'].includes(returnStatus) && repairReplacementCost <= 0)) {
      return res.status(400).json({ success: false, error: 'A positive repair or replacement cost is required for damaged or lost materials.' });
    }

    const request = await MaterialReturnRequest.findOne({ _id: req.params.id, department: 'Library' });

    if (!request) {
      return res.status(404).json({ success: false, error: "Return request not found." });
    }

    request.returnStatus = returnStatus;
    request.inspectionCondition = condition;
    request.repairReplacementCost = repairReplacementCost;
    request.officerRemarks = String(officerRemarks).trim();
    request.status = returnStatus === 'Returned' ? 'Returned' : 'Approved';
    request.paymentStatus = returnStatus === 'Returned'
      ? 'Unpaid'
      : 'Paid';
    request.receiptVerified = returnStatus !== 'Returned';
    request.resolved = true;
    await request.save();

    const assignment = request.assignedMaterialId
      ? await AssignedMaterial.findById(request.assignedMaterialId)
      : null;
    if (assignment) {
      assignment.status = returnStatus;
      assignment.condition = condition;
      await assignment.save();
    }

    const assetQuery = request.assetNo
      ? { $or: [{ code: request.assetNo }, { bookAccessionNo: request.assetNo }] }
      : { materialName: request.material };
    const asset = await LibraryAsset.findOne(assetQuery)
      || await LibraryAsset.findById(request.assignedMaterialId);
    if (asset) {
      const returnedQuantity = Number(request.quantity || assignment?.quantity || 1);
      asset.assignedQty = Math.max(0, Number(asset.assignedQty || 0) - returnedQuantity);
      if (returnStatus === 'Returned') {
        asset.availableQty = Math.min(Number(asset.quantity || 0), Number(asset.availableQty || 0) + returnedQuantity);
      }
      asset.condition = condition;
      if (returnStatus === 'Returned') {
        asset.status = asset.assignedQty > 0 ? 'Partially Available' : 'Available';
        asset.returnDate = new Date();
        if (asset.assignedQty === 0) asset.employeeId = null;
      } else if (asset.availableQty > 0) {
        asset.status = 'Partially Available';
      } else {
        asset.status = returnStatus;
      }
      await asset.save();
    }

    return res.status(200).json({ success: true, message: "Inspection saved.", request });
  } catch (error) {
    console.error("Error inspecting return request:", error);
    return res.status(500).json({ success: false, error: "Server Error saving inspection" });
  }
};

// 5. Approve Library Clearance
export const approveClearance = async (req, res) => {
  try {
    const { id } = req.params;
    const { remarks, recordChecked } = req.body;

    const clearance = await Clearance.findById(id).populate({
      path: "employeeId",
      select: "userId employeeId department",
      populate: [
        { path: "userId", select: "name" },
        { path: "department", select: "dep_name" },
      ],
    });

    if (!clearance) {
      return res.status(404).json({ success: false, error: "Clearance request not found" });
    }
    if (clearance.approvals?.deptHead?.status !== 'Approved') {
      return res.status(409).json({ success: false, error: 'Department Head approval is required before Library can process this request.' });
    }
    if (recordChecked !== true) {
      return res.status(409).json({ success: false, error: 'Check the employee library materials before approving this request.' });
    }

    const unreturnedBooks = await LibraryAsset.countDocuments({
      employeeId: clearance.employeeId._id,
      status: { $in: ["Assigned", "Borrowed", "Overdue"] },
    });

    const unpaidFines = await LibraryAsset.countDocuments({
      employeeId: clearance.employeeId._id,
      isFinePaid: false,
      fineAmount: { $gt: 0 },
    });

    if (unreturnedBooks > 0 || unpaidFines > 0) {
      return res.status(400).json({
        success: false,
        error: `Cannot approve! Employee has ${unreturnedBooks} unreturned book(s) and ${unpaidFines} unpaid fine(s).`,
      });
    }

    clearance.status = "In Progress";
    clearance.overallStatus = "In Progress";
    clearance.remarks = remarks || "Approved by Library Officer.";
    
    clearance.approvals = clearance.approvals || {};
    clearance.approvals.library = {
      status: "Approved",
      approvedAt: new Date(),
      reason: remarks || "Approved by Library Officer"
    };

    await clearance.save();

    await ApprovalHistory.create({
      clearanceId: clearance._id,
      employeeName: clearance.employeeId?.userId?.name || clearance.employeeId?.employeeId || "N/A",
      department: clearance.employeeId?.department?.dep_name || "N/A",
      approvedBy: req.user?.name || req.user?.fullName || "Library Officer",
      action: "Approved",
      status: "Approved",
      remarks: remarks || "Approved by Library Officer",
      clearanceType: "Library",
    });

    await notifyEmployeeOfClearanceDecision({ clearance, department: 'library', status: 'Approved', reason: remarks });

    return res.status(200).json({
      success: true,
      message: "Library clearance approved successfully!",
      clearance,
    });
  } catch (error) {
    console.error("Error approving clearance:", error);
    return res.status(500).json({ success: false, error: "Server Error approving clearance" });
  }
};

export const saveClearanceDraft = async (req, res) => {
  try {
    const { remarks = '' } = req.body;
    const clearance = await Clearance.findByIdAndUpdate(
      req.params.id,
      { $set: { remarks, 'approvals.library.reason': remarks } },
      { new: true, runValidators: true }
    );
    if (!clearance) return res.status(404).json({ success: false, error: 'Clearance request not found' });
    return res.status(200).json({ success: true, message: 'Library clearance draft saved.', clearance });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Server Error saving draft' });
  }
};

// 6. Reject Library Clearance
export const rejectClearance = async (req, res) => {
  try {
    const { id } = req.params;
    const { remarks } = req.body;

    if (!remarks) {
      return res.status(400).json({ success: false, error: "Rejection reason (remarks) is required." });
    }

    const clearance = await Clearance.findById(id).populate({
      path: "employeeId",
      select: "userId employeeId department",
      populate: [
        { path: "userId", select: "name" },
        { path: "department", select: "dep_name" },
      ],
    });

    if (!clearance) {
      return res.status(404).json({ success: false, error: "Clearance request not found" });
    }

    clearance.status = "Rejected";
    clearance.overallStatus = "Rejected";
    clearance.remarks = remarks;

    clearance.approvals = clearance.approvals || {};
    clearance.approvals.library = {
      status: "Rejected",
      approvedAt: new Date(),
      reason: remarks
    };

    await clearance.save();

    await ApprovalHistory.create({
      clearanceId: clearance._id,
      employeeName: clearance.employeeId?.userId?.name || clearance.employeeId?.employeeId || "N/A",
      department: clearance.employeeId?.department?.dep_name || "N/A",
      approvedBy: req.user?.name || req.user?.fullName || "Library Officer",
      action: "Rejected",
      status: "Rejected",
      remarks,
      clearanceType: "Library",
    });

    await notifyEmployeeOfClearanceDecision({ clearance, department: 'library', status: 'Rejected', reason: remarks });

    return res.status(200).json({
      success: true,
      message: "Library clearance rejected successfully.",
      clearance,
    });
  } catch (error) {
    console.error("Error rejecting clearance:", error);
    return res.status(500).json({ success: false, error: "Server Error rejecting clearance" });
  }
};

// 7. Issue Library Asset
export const issueLibraryAsset = async (req, res) => {
  try {
    const {
      employeeId,
      materialId,
      materialName,
      code,
      quantity,
      condition,
      assignedDate,
      requestId,
    } = req.body;

    if (!employeeId || (!materialId && !materialName)) {
      return res.status(400).json({
        success: false,
        error: "Employee and material are required",
      });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, error: "Employee not found" });
    }

    const requestedQty = Number(quantity || 1);
    const materialRequest = requestId ? await MaterialRequest.findById(requestId) : null;
    if (requestId && !materialRequest) {
      return res.status(404).json({ success: false, error: "Material request not found." });
    }
    if (materialRequest && materialRequest.status !== "Approved") {
      return res.status(409).json({ success: false, error: "Only approved material requests can be issued." });
    }
    if (materialRequest && String(materialRequest.employeeId) !== String(employeeId)) {
      return res.status(403).json({ success: false, error: "This request belongs to another employee." });
    }
    if (materialRequest && Number(materialRequest.quantity || 1) !== requestedQty) {
      return res.status(400).json({ success: false, error: "Issued quantity must match the approved request." });
    }

    let asset;

    if (materialId) {
      asset = await LibraryAsset.findById(materialId);
      if (!asset) {
        return res.status(404).json({ success: false, error: "Material not found" });
      }

      if (materialRequest && String(asset.materialName || asset.bookTitle || "").trim().toLowerCase() !== String(materialRequest.materialName || "").trim().toLowerCase()) {
        return res.status(400).json({ success: false, error: "Selected Library material does not match the approved request." });
      }

      if (Number(asset.availableQty || 0) < requestedQty) {
        return res.status(400).json({
          success: false,
          error: `Only ${asset.availableQty || 0} materials are available.`,
        });
      }

      const nextAvailableQty = Math.max(Number(asset.availableQty || 0) - requestedQty, 0);
      const nextAssignedQty = Number(asset.assignedQty || 0) + requestedQty;

      asset.employeeId = employeeId;
      asset.materialName = materialName || asset.materialName;
      asset.materialType = req.body.materialType || asset.materialType || "Book / Reference";
      asset.code = code || asset.code;
      asset.quantity = Number(asset.quantity || requestedQty);
      asset.availableQty = nextAvailableQty;
      asset.assignedQty = nextAssignedQty;
      asset.condition = condition || asset.condition || "Good";
      asset.status = nextAvailableQty === 0 ? "Assigned" : nextAvailableQty < Number(asset.quantity || 0) ? "Partially Available" : "Assigned";
      asset.issueDate = assignedDate ? new Date(assignedDate) : new Date();
      asset.dueDate = new Date(asset.issueDate.getTime() + 14 * 24 * 60 * 60 * 1000);
      asset.location = req.body.location || asset.location || "";
      asset.department = req.body.department || asset.department || "Library";

      await asset.save();
    } else {
      const nextDate = assignedDate ? new Date(assignedDate) : new Date();
      const dueDate = new Date(nextDate.getTime() + 14 * 24 * 60 * 60 * 1000);

      asset = await LibraryAsset.create({
        employeeId,
        materialName,
        materialType: req.body.materialType || "Book / Reference",
        code: code || `LIB-${Date.now()}`,
        quantity: Number(quantity || 1),
        availableQty: 0,
        assignedQty: Number(quantity || 1),
        condition: condition || "Good",
        status: "Assigned",
        bookTitle: materialName,
        bookAccessionNo: code || `LIB-${Date.now()}`,
        issueDate: nextDate,
        dueDate,
        location: req.body.location || "",
        department: req.body.department || "Library",
      });
    }

    const assignedMaterialPayload = {
      employeeId,
      department: req.body.department || "Library",
      material: materialName || asset.materialName,
      assetNo: code || asset.code,
      quantity: requestedQty,
      condition: condition || asset.condition || "Good",
      assignedDate: assignedDate ? new Date(assignedDate) : new Date(),
      status: "Assigned",
      requestStatus: "Assigned",
      remarks: "Issued from library materials",
    };

    await AssignedMaterial.findOneAndUpdate(
      {
        employeeId,
        assetNo: assignedMaterialPayload.assetNo,
        material: assignedMaterialPayload.material,
      },
      assignedMaterialPayload,
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    );

    if (materialRequest) {
      materialRequest.status = "Assigned";
      materialRequest.materialDepartment = "Library";
      await materialRequest.save();
    }

    return res.status(201).json({
      success: true,
      message: "Asset issued successfully",
      asset: normalizeLibraryAsset(asset.toObject ? asset.toObject() : asset),
    });
  } catch (error) {
    console.error("Error issuing library asset:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// 8. Return Library Asset
export const returnLibraryAsset = async (req, res) => {
  try {
    const asset = await LibraryAsset.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: "Returned",
          returnDate: new Date(),
          availableQty: Number(req.body?.availableQty ?? 1),
          condition: req.body?.condition || "Good",
        },
      },
      { new: true, runValidators: true }
    );
    if (!asset) return res.status(404).json({ success: false, error: "Library material not found" });
    return res.status(200).json({ success: true, message: "Material returned successfully", asset: normalizeLibraryAsset(asset.toObject ? asset.toObject() : asset) });
  } catch (error) {
    console.error("Error returning library asset:", error);
    return res.status(500).json({ success: false, error: "Server error" });
  }
};

// 9. Get Employees for Library
export const getEmployees = async (req, res) => {
  try {
    const employees = await Employee.find()
      .populate("userId", { password: 0 })
      .populate("department");

    return res.status(200).json({ success: true, employees });
  } catch (error) {
    console.error("Error fetching employees:", error);
    return res.status(500).json({ success: false, error: "Server Error fetching employees" });
  }
};

export const markLibraryAssetLost = async (req, res) => {
  try {
    const fineAmount = Number(req.body?.fineAmount || 500);
    const asset = await LibraryAsset.findByIdAndUpdate(
      req.params.id,
      { $set: { status: 'Lost', fineAmount, isFinePaid: false } },
      { new: true, runValidators: true }
    );
    if (!asset) return res.status(404).json({ success: false, error: 'Library material not found' });
    return res.status(200).json({ success: true, message: 'Material marked as lost.', asset });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Server Error marking material lost' });
  }
};