import Asset from '../models/Asset.js';
import Employee from '../models/Employee.js';
import MaterialRequest from '../models/MaterialRequest.js';
import MaterialReturnRequest from '../models/MaterialReturnRequest.js';
import AssignedMaterial from '../models/AssignedMaterial.js';

const populateEmployee = { path: 'employeeId', populate: { path: 'userId', select: 'name email' } };
const propertyRequestFilter = {
  $or: [
    { materialDepartment: 'Property' },
    { department: 'Property', materialDepartment: { $in: ['', null] } },
  ],
};
const validConditions = ['New', 'Good', 'Fair', 'Damaged', 'Beyond Repair'];
const validAssignmentConditions = ['New', 'Good', 'Fair'];
const isPastOrToday = (value) => {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  date.setHours(23, 59, 59, 999);
  return date <= new Date();
};

export const getPropertyAssets = async (req, res) => {
  try {
    const assets = await Asset.find()
      .populate({ path: 'assignedTo', populate: { path: 'userId', select: 'name email' } })
      .populate('department', 'dep_name')
      .sort({ createdAt: -1 });
    return res.json({ success: true, assets });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getPropertyAssetRequests = async (req, res) => {
  try {
    const requests = await MaterialRequest.find(propertyRequestFilter).populate(populateEmployee).sort({ createdAt: -1 });
    return res.json({ success: true, requests });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePropertyAssetRequest = async (req, res) => {
  try {
    const { status, remarks } = req.body;
    if (!['Approved', 'Returned'].includes(status)) return res.status(400).json({ success: false, message: 'Status must be Approved or Returned.' });
    if (status === 'Returned' && !String(remarks || '').trim()) return res.status(400).json({ success: false, message: 'Return remark is required.' });
    const request = await MaterialRequest.findOneAndUpdate(
      { _id: req.params.id, ...propertyRequestFilter },
      { status, remarks: remarks || '' },
      { new: true, runValidators: true }
    ).populate(populateEmployee);
    if (!request) return res.status(404).json({ success: false, message: 'Property asset request not found.' });
    return res.json({ success: true, request });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const assignPropertyAsset = async (req, res) => {
  try {
    const { employeeId, assetId, quantity = 1, condition = 'Good', assignedDate, requestId, remarks = '' } = req.body;
    const amount = Number(quantity);
    if (!employeeId || !assetId || !Number.isInteger(amount) || amount < 1) return res.status(400).json({ success: false, message: 'Employee, asset and valid quantity are required.' });
    if (!validAssignmentConditions.includes(condition)) return res.status(400).json({ success: false, message: 'Invalid assignment condition.' });
    if (!isPastOrToday(assignedDate)) return res.status(400).json({ success: false, message: 'Assigned date is required and cannot be in the future.' });
    const [employee, asset] = await Promise.all([Employee.findById(employeeId).populate('userId', 'status').populate('department', 'dep_name'), Asset.findById(assetId)]);
    if (!employee || !asset) return res.status(404).json({ success: false, message: 'Employee or asset not found.' });
    if (!['ACTIVE', 'Active'].includes(employee.userId?.status)) return res.status(409).json({ success: false, message: 'Only active employees can receive assets.' });
    if (['Retired', 'Disposed', 'Lost', 'Damaged', 'Under Maintenance'].includes(asset.status)) return res.status(409).json({ success: false, message: 'This asset cannot be assigned in its current status.' });
    if (requestId) {
      const request = await MaterialRequest.findOne({ _id: requestId, ...propertyRequestFilter });
      if (!request || request.status !== 'Approved') return res.status(409).json({ success: false, message: 'Only an approved Property request can be assigned.' });
      if (String(request.employeeId) !== String(employeeId)) return res.status(403).json({ success: false, message: 'The request employee and assignment employee must match.' });
      if (String(request.materialName).trim().toLowerCase() !== String(asset.assetName).trim().toLowerCase()) return res.status(409).json({ success: false, message: 'The selected asset does not match the approved request.' });
      if (amount > request.quantity) return res.status(409).json({ success: false, message: 'Assignment quantity cannot exceed the approved request.' });
    }
    const available = Number(asset.availableQty ?? asset.quantity ?? 1);
    if (amount > available) return res.status(409).json({ success: false, message: `Only ${available} unit(s) are available.` });

    const assignment = await AssignedMaterial.create({
      employeeId,
      department: 'Property',
      material: asset.assetName,
      assetNo: asset.serialNumber,
      quantity: amount,
      condition,
      assignedDate: assignedDate || new Date(),
      status: 'Assigned',
      requestStatus: 'Assigned',
      remarks,
    });
    asset.availableQty = available - amount;
    asset.assignedTo = employeeId;
    asset.status = asset.availableQty > 0 ? 'Partially Assigned' : 'Assigned';
    await asset.save();
    if (requestId) await MaterialRequest.findOneAndUpdate({ _id: requestId, ...propertyRequestFilter }, { status: 'Assigned', assetNo: asset.serialNumber });
    return res.status(201).json({ success: true, message: 'Asset assigned successfully.', assignment, asset });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getPropertyReturnRequests = async (req, res) => {
  try {
    const requests = await MaterialReturnRequest.find({ department: 'Property' }).populate(populateEmployee).populate('assignedMaterialId').sort({ createdAt: -1 });
    return res.json({ success: true, requests });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const inspectPropertyReturn = async (req, res) => {
  try {
    const { returnStatus = 'Returned', officerRemarks = '', repairReplacementCost = 0, condition = 'Good' } = req.body;
    if (!['Returned', 'Damaged', 'Lost'].includes(returnStatus)) return res.status(400).json({ success: false, message: 'Invalid return status.' });
    if (!validConditions.includes(condition)) return res.status(400).json({ success: false, message: 'Invalid inspection condition.' });
    if (!String(officerRemarks || '').trim()) return res.status(400).json({ success: false, message: 'Inspection note is required.' });
    const cost = Number(repairReplacementCost);
    if (!Number.isFinite(cost) || cost < 0 || (['Damaged', 'Lost'].includes(returnStatus) && cost <= 0)) return res.status(400).json({ success: false, message: 'A positive repair or replacement cost is required for damaged or lost assets.' });
    const request = await MaterialReturnRequest.findOne({ _id: req.params.id, department: 'Property' });
    if (!request) return res.status(404).json({ success: false, message: 'Return request not found.' });
    request.returnStatus = returnStatus;
    request.status = returnStatus === 'Returned' ? 'Returned' : 'Approved';
    request.officerRemarks = officerRemarks;
    request.repairReplacementCost = cost;
    request.paymentStatus = returnStatus === 'Returned' ? 'Paid' : 'Pending';
    request.resolved = returnStatus === 'Returned';
    await request.save();

    const assignment = request.assignedMaterialId ? await AssignedMaterial.findById(request.assignedMaterialId) : null;
    const asset = await Asset.findOne({ serialNumber: request.assetNo });
    if (assignment) {
      assignment.status = returnStatus;
      assignment.condition = condition;
      await assignment.save();
    }
    if (asset) {
      asset.condition = condition;
      if (returnStatus === 'Returned') {
        asset.availableQty = Math.min(Number(asset.quantity || 1), Number(asset.availableQty || 0) + Number(request.quantity || assignment?.quantity || 1));
        asset.status = asset.availableQty > 0 ? 'Partially Assigned' : 'Available';
      } else {
        asset.status = returnStatus;
      }
      await asset.save();
    }
    return res.json({ success: true, message: 'Return inspection saved.', request, asset });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePropertyMaintenance = async (req, res) => {
  try {
    const { problem = '', cost = 0, status = 'Pending' } = req.body;
    if (!String(problem || '').trim()) return res.status(400).json({ success: false, message: 'Maintenance problem is required.' });
    if (!['Pending', 'Under Maintenance', 'Repaired', 'Not Repairable'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid maintenance status.' });
    if (!Number.isFinite(Number(cost)) || Number(cost) < 0) return res.status(400).json({ success: false, message: 'Maintenance cost must be zero or greater.' });
    const asset = await Asset.findByIdAndUpdate(req.params.id, { maintenance: { problem, cost: Number(cost) || 0, status, updatedAt: new Date() }, ...(status === 'Under Maintenance' ? { status } : {}) }, { new: true, runValidators: true });
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found.' });
    return res.json({ success: true, asset });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const submitPropertyDisposal = async (req, res) => {
  try {
    const { reason = '', condition = 'Beyond Repair' } = req.body;
    if (!String(reason || '').trim()) return res.status(400).json({ success: false, message: 'Disposal reason is required.' });
    if (!['Damaged', 'Beyond Repair'].includes(condition)) return res.status(400).json({ success: false, message: 'A disposal condition is required.' });
    const asset = await Asset.findByIdAndUpdate(req.params.id, { disposal: { condition, reason, status: 'Pending Approval', submittedAt: new Date() } }, { new: true, runValidators: true });
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found.' });
    return res.json({ success: true, message: 'Disposal submitted for approval.', asset });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const approvePropertyDisposal = async (req, res) => {
  try {
    const { status = 'Disposed' } = req.body;
    if (!['Retired', 'Disposed'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid disposal status.' });
    const asset = await Asset.findOneAndUpdate({ _id: req.params.id, 'disposal.status': 'Pending Approval' }, { status, 'disposal.status': status }, { new: true, runValidators: true });
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found.' });
    return res.json({ success: true, asset });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};