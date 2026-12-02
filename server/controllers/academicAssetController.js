import AcademicAsset from '../models/AcademicAsset.js';
import Employee from '../models/Employee.js';
import MaterialRequest from '../models/MaterialRequest.js';
import MaterialReturnRequest from '../models/MaterialReturnRequest.js';

const messageFrom = (error) => Object.values(error.errors || {}).map((item) => item.message).join(', ') || error.message;
const academicRequestFilter = { materialDepartment: 'Academic' };
const populateEmployee = { path: 'employeeId', populate: [{ path: 'userId', select: 'name email' }, { path: 'department', select: 'dep_name' }] };

export const listAssets = async (req, res) => {
  try {
    const { search, status, department } = req.query;
    const query = {};
    if (status) query.status = status;
    if (department) query.department = department;
    if (search) query.$or = [
      { assetName: { $regex: search, $options: 'i' } },
      { assetCode: { $regex: search, $options: 'i' } },
      { serialNumber: { $regex: search, $options: 'i' } },
      { department: { $regex: search, $options: 'i' } },
    ];
    const assets = await AcademicAsset.find(query).populate('assignedTo', 'employeeId name userId department').sort({ createdAt: -1 });
    return res.json({ success: true, data: assets });
  } catch (error) { return res.status(500).json({ success: false, message: 'Unable to load academic assets', error: error.message }); }
};

export const createAsset = async (req, res) => {
  try {
    const body = { ...req.body, assetCode: String(req.body.assetCode || '').trim().toUpperCase(), serialNumber: String(req.body.serialNumber || '').trim().toUpperCase(), quantity: Number(req.body.quantity) };
    if (!body.assetName?.trim() || !body.assetType?.trim() || !body.assetCode || !body.department || !Number.isInteger(body.quantity) || body.quantity < 1) return res.status(400).json({ success: false, message: 'Asset name, type, code, department, and a positive integer quantity are required.' });
    const duplicate = await AcademicAsset.findOne({ assetCode: body.assetCode });
    if (duplicate) return res.status(409).json({ success: false, field: 'assetCode', message: 'Asset code already exists.' });
    const serialDuplicate = body.serialNumber && await AcademicAsset.findOne({ serialNumber: body.serialNumber });
    if (serialDuplicate) return res.status(409).json({ success: false, field: 'serialNumber', message: 'Serial number already exists.' });
    const asset = await AcademicAsset.create({ ...body, status: 'Available', availableQuantity: body.quantity });
    return res.status(201).json({ success: true, message: 'Academic asset registered successfully.', data: asset });
  } catch (error) { return res.status(400).json({ success: false, message: messageFrom(error) }); }
};

export const updateAsset = async (req, res) => {
  try {
    const current = await AcademicAsset.findById(req.params.id);
    if (!current) return res.status(404).json({ success: false, message: 'Academic asset not found.' });
    const changes = { ...req.body };
    if (changes.assetCode) changes.assetCode = String(changes.assetCode).trim().toUpperCase();
    if (changes.serialNumber) changes.serialNumber = String(changes.serialNumber).trim().toUpperCase();
    if (changes.assetCode || changes.serialNumber) {
      const duplicate = await AcademicAsset.findOne({ _id: { $ne: current._id }, $or: [{ assetCode: changes.assetCode || current.assetCode }, { serialNumber: changes.serialNumber || current.serialNumber }] });
      if (duplicate?.assetCode === (changes.assetCode || current.assetCode)) return res.status(409).json({ success: false, message: 'Asset code already exists.' });
      if (duplicate) return res.status(409).json({ success: false, message: 'Serial number already exists.' });
    }
    const asset = await AcademicAsset.findByIdAndUpdate(req.params.id, changes, { new: true, runValidators: true }).populate('assignedTo', 'employeeId name userId department');
    return res.json({ success: true, data: asset });
  } catch (error) { return res.status(400).json({ success: false, message: messageFrom(error) }); }
};

export const assignAsset = async (req, res) => {
  try {
    const { employeeId, quantity, assignedDate, condition, notes } = req.body;
    const asset = await AcademicAsset.findById(req.params.id);
    if (!asset) return res.status(404).json({ success: false, message: 'Academic asset not found.' });
    const employee = await Employee.findById(employeeId);
    if (!employee || !employeeId) return res.status(400).json({ success: false, message: 'A valid employee is required.' });
    const amount = Number(quantity);
    if (!Number.isInteger(amount) || amount < 1 || amount > asset.availableQuantity) return res.status(400).json({ success: false, message: `Quantity must be between 1 and ${asset.availableQuantity}.` });
    const nextAvailableQuantity = asset.availableQuantity - amount;
    const updated = await AcademicAsset.findByIdAndUpdate(asset._id, {
      assignedTo: employeeId,
      assignedDate: assignedDate || new Date(),
      assignmentNotes: notes || '',
      condition: condition || asset.condition,
      availableQuantity: nextAvailableQuantity,
      status: 'Assigned',
    }, { new: true, runValidators: true }).populate('assignedTo', 'employeeId name userId department');
    return res.json({ success: true, message: 'Academic asset assigned successfully.', data: updated });
  } catch (error) { return res.status(400).json({ success: false, message: messageFrom(error) }); }
};

export const updateReturn = async (req, res) => {
  try {
    const { returnDate, returnCondition, returnRemark } = req.body;
    if (!returnDate || !returnCondition || !returnRemark?.trim()) return res.status(400).json({ success: false, message: 'Return date, condition, and remark are required.' });
    const asset = await AcademicAsset.findById(req.params.id);
    if (!asset) return res.status(404).json({ success: false, message: 'Academic asset not found.' });
    const updated = await AcademicAsset.findByIdAndUpdate(asset._id, { returnDate, returnCondition, returnRemark, assignedTo: null, availableQuantity: Math.min(asset.quantity, asset.availableQuantity + 1), status: 'Available' }, { new: true, runValidators: true });
    return res.json({ success: true, message: 'Return inspected successfully.', data: updated });
  } catch (error) { return res.status(400).json({ success: false, message: messageFrom(error) }); }
};

export const listReturnRequests = async (req, res) => {
  try {
    const requests = await MaterialReturnRequest.find({ department: 'Academic' })
      .populate({
        path: 'employeeId',
        select: 'employeeId userId department',
        populate: [
          { path: 'userId', select: 'name' },
          { path: 'department', select: 'dep_name' },
        ],
      })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      data: requests.map((request) => ({
        ...request,
        employeeName: request.employeeId?.userId?.name || 'N/A',
        employeeNumber: request.employeeId?.employeeId || 'N/A',
      })),
    });
  } catch (error) {
    console.error('Unable to load Academic return requests:', error);
    return res.status(500).json({ success: false, message: 'Unable to load Academic return requests.' });
  }
};

export const inspectReturnRequest = async (req, res) => {
  try {
    const { returnStatus, condition, repairReplacementCost = 0, officerRemarks } = req.body;
    if (!['Returned', 'Damaged', 'Lost'].includes(returnStatus)) {
      return res.status(400).json({ success: false, message: 'Return status must be Returned, Damaged, or Lost.' });
    }
    if (!['Good', 'Fair', 'Poor'].includes(condition)) {
      return res.status(400).json({ success: false, message: 'Select a valid Academic asset condition.' });
    }
    if (!String(officerRemarks || '').trim()) {
      return res.status(400).json({ success: false, message: 'Inspection remarks are required.' });
    }
    const cost = Number(repairReplacementCost);
    if (!Number.isFinite(cost) || cost < 0 || (['Damaged', 'Lost'].includes(returnStatus) && cost <= 0)) {
      return res.status(400).json({ success: false, message: 'A positive repair or replacement cost is required for damaged or lost assets.' });
    }

    const returnRequest = await MaterialReturnRequest.findOne({ _id: req.params.id, department: 'Academic' });
    if (!returnRequest) return res.status(404).json({ success: false, message: 'Academic return request not found.' });
    if (returnRequest.resolved) return res.status(409).json({ success: false, message: 'This return request has already been resolved.' });

    const asset = await AcademicAsset.findById(returnRequest.assignedMaterialId);
    if (!asset) return res.status(404).json({ success: false, message: 'The Academic asset linked to this return request was not found.' });
    if (String(asset.assignedTo || '') !== String(returnRequest.employeeId)) {
      return res.status(409).json({ success: false, message: 'This Academic asset is no longer assigned to the requesting employee.' });
    }

    if (returnStatus === 'Returned') {
      asset.availableQuantity = Math.min(asset.quantity, asset.availableQuantity + returnRequest.quantity);
      asset.status = asset.availableQuantity >= asset.quantity ? 'Available' : 'Assigned';
      if (asset.status === 'Available') asset.assignedTo = null;
    } else {
      asset.status = returnStatus;
      asset.assignedTo = null;
    }
    asset.returnDate = new Date();
    asset.returnCondition = condition;
    asset.returnRemark = String(officerRemarks).trim();
    asset.condition = condition;
    await asset.save();

    returnRequest.returnStatus = returnStatus;
    returnRequest.inspectionCondition = condition;
    returnRequest.status = returnStatus === 'Returned' ? 'Returned' : 'Approved';
    returnRequest.repairReplacementCost = cost;
    returnRequest.officerRemarks = String(officerRemarks).trim();
    returnRequest.paymentStatus = returnStatus === 'Returned' ? 'Paid' : 'Pending';
    returnRequest.resolved = returnStatus === 'Returned';
    await returnRequest.save();

    return res.json({ success: true, message: 'Academic return inspection saved.', data: returnRequest });
  } catch (error) {
    console.error('Unable to inspect Academic return request:', error);
    return res.status(400).json({ success: false, message: messageFrom(error) || 'Unable to save Academic return inspection.' });
  }
};

export const updateMaintenance = async (req, res) => {
  try {
    const { maintenanceIssue, maintenanceDate, repairCost, technician, maintenanceStatus, repairNotes } = req.body;
    if (!maintenanceIssue?.trim() || !maintenanceDate || !technician?.trim() || !maintenanceStatus) return res.status(400).json({ success: false, message: 'Issue, date, technician, and maintenance status are required.' });
    const asset = await AcademicAsset.findByIdAndUpdate(req.params.id, { maintenanceIssue, maintenanceDate, repairCost: Number(repairCost || 0), technician, maintenanceStatus, repairNotes: repairNotes || '', status: maintenanceStatus === 'Completed' ? 'Available' : 'Under Maintenance' }, { new: true, runValidators: true });
    if (!asset) return res.status(404).json({ success: false, message: 'Academic asset not found.' });
    return res.json({ success: true, message: 'Maintenance record updated.', data: asset });
  } catch (error) { return res.status(400).json({ success: false, message: messageFrom(error) }); }
};

export const updateIncident = async (req, res) => {
  try {
    const { incidentType, incidentDate, incidentDescription, incidentCost } = req.body;
    if (!['Lost', 'Damaged'].includes(incidentType) || !incidentDate || !incidentDescription?.trim()) return res.status(400).json({ success: false, message: 'Incident type, date, and description are required.' });
    const asset = await AcademicAsset.findByIdAndUpdate(req.params.id, { incidentType, incidentDate, incidentDescription, incidentCost: Number(incidentCost || 0), status: incidentType }, { new: true, runValidators: true });
    if (!asset) return res.status(404).json({ success: false, message: 'Academic asset not found.' });
    return res.json({ success: true, message: 'Incident reported successfully.', data: asset });
  } catch (error) { return res.status(400).json({ success: false, message: messageFrom(error) }); }
};

export const listRequests = async (req, res) => {
  try {
    const requests = await MaterialRequest.find(academicRequestFilter).populate(populateEmployee).sort({ createdAt: -1 });
    return res.json({ success: true, data: requests });
  } catch (error) {
    console.error('Unable to load Academic asset requests:', error);
    return res.status(500).json({ success: false, message: 'Unable to load Academic asset requests.' });
  }
};

export const updateRequest = async (req, res) => {
  try {
    const { status, remarks } = req.body;
    if (!['Approved', 'Returned', 'Pending'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid request status.' });
    const request = await MaterialRequest.findOneAndUpdate({ _id: req.params.id, ...academicRequestFilter }, { status, remarks: remarks || '' }, { new: true, runValidators: true }).populate(populateEmployee);
    if (!request) return res.status(404).json({ success: false, message: 'Academic asset request not found.' });
    return res.json({ success: true, data: request });
  } catch (error) {
    console.error('Unable to update Academic asset request:', error);
    return res.status(400).json({ success: false, message: 'Unable to update Academic asset request.' });
  }
};
