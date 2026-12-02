import ICTAsset from '../models/ICTAsset.js';
import Employee from '../models/Employee.js';
import MaterialRequest from '../models/MaterialRequest.js';
import AssignedMaterial from '../models/AssignedMaterial.js';
import MaterialReturnRequest from '../models/MaterialReturnRequest.js';

const allowedStatuses = ['Assigned', 'Returned', 'Lost', 'Damaged', 'Available', 'Under Maintenance', 'Repaired', 'Not Repairable'];
const ictRequestFilter = {
  $or: [
    { materialDepartment: 'ICT' },
    { department: 'ICT', materialDepartment: { $in: ['', null] } },
  ],
};
const normalize = (value) => String(value || '').trim().toUpperCase();
const validationMessage = (error) => Object.values(error.errors || {}).map((item) => item.message).join(', ') || error.message;

// @desc    Get all ICT Assets with optional filtering and search
// @route   GET /api/ict/assets
// @access  Private (ICT Officer, Admin)
export const getAssets = async (req, res) => {
  try {
    const { status, deviceType, search } = req.query;
    let query = {};

    if (status) {
      query.status = status;
    }

    if (deviceType) {
      query.deviceType = deviceType;
    }

    if (search) {
      query.$or = [
        { assetName: { $regex: search, $options: 'i' } },
        { assetNumber: { $regex: search, $options: 'i' } },
        { serialNumber: { $regex: search, $options: 'i' } },
        { 'assignedTo.employeeId': { $regex: search, $options: 'i' } },
      ];
    }

    const assets = await ICTAsset.find(query)
      .populate('assignedTo', 'employeeId name department position email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: assets.length,
      data: assets,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve assets',
      error: error.message,
    });
  }
};

// @desc    Get single ICT Asset by ID
// @route   GET /api/ict/assets/:id
// @access  Private (ICT Officer, Admin)
export const getAssetById = async (req, res) => {
  try {
    const asset = await ICTAsset.findById(req.params.id).populate(
      'assignedTo',
      'employeeId name department position'
    );

    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }

    res.status(200).json({ success: true, data: asset });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching asset details', error: error.message });
  }
};

// @desc    Create new ICT Asset
// @route   POST /api/ict/assets
// @access  Private (ICT Officer, Admin)
export const createAsset = async (req, res) => {
  try {
    const { assetName, assetNumber, serialNumber, deviceType, quantity, location, condition, remarks } = req.body;

    if (!assetName?.trim() || assetName.trim().length < 2 || !assetNumber?.trim() || !serialNumber?.trim() || !deviceType || !location?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Asset name, asset number, serial number, type, and location are required',
      });
    }

    if (!Number.isInteger(Number(quantity)) || Number(quantity) <= 0) return res.status(400).json({ success: false, message: 'Quantity must be an integer greater than 0' });
    const normalizedAssetNumber = normalize(assetNumber);
    const normalizedSerialNumber = String(serialNumber).trim().toUpperCase();
    const existingAsset = await ICTAsset.findOne({ $or: [{ assetNumber: normalizedAssetNumber }, { serialNumber: normalizedSerialNumber }] });
    if (existingAsset?.assetNumber === normalizedAssetNumber) return res.status(400).json({ success: false, field: 'assetNumber', message: 'Asset number already exists' });
    if (existingAsset) return res.status(400).json({ success: false, field: 'serialNumber', message: 'Serial number already exists' });

    const asset = await ICTAsset.create({
      assetName,
      assetNumber: normalizedAssetNumber,
      serialNumber: normalizedSerialNumber,
      deviceType,
      quantity: Number(quantity),
      location,
      status: 'Available',
      condition,
      remarks,
      imagePath: req.file ? `/uploads/${req.file.filename}` : null,
      imageOriginalName: req.file?.originalname || null,
      imageMimeType: req.file?.mimetype || null,
    });

    res.status(201).json({
      success: true,
      message: 'ICT Asset registered successfully',
      data: asset,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: validationMessage(error) || 'Failed to create asset', error: error.message });
  }
};

// @desc    Update ICT Asset details
// @route   PUT /api/ict/assets/:id
// @access  Private (ICT Officer, Admin)
export const updateAsset = async (req, res) => {
  try {
    let asset = await ICTAsset.findById(req.params.id);

    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }

    const changes = { ...req.body };
    if (changes.assetNumber) changes.assetNumber = normalize(changes.assetNumber);
    if (changes.serialNumber) changes.serialNumber = normalize(changes.serialNumber);
    if (changes.status === 'Assigned' && !changes.assignedTo && !asset.assignedTo) return res.status(400).json({ success: false, message: 'An employee is required before assigning an asset' });
    if (changes.quantity !== undefined && (!Number.isInteger(Number(changes.quantity)) || Number(changes.quantity) <= 0)) return res.status(400).json({ success: false, message: 'Quantity must be an integer greater than 0' });
    if (changes.assetNumber || changes.serialNumber) {
      const duplicate = await ICTAsset.findOne({ _id: { $ne: req.params.id }, $or: [{ assetNumber: changes.assetNumber || asset.assetNumber }, { serialNumber: changes.serialNumber || asset.serialNumber }] });
      if (duplicate?.assetNumber === (changes.assetNumber || asset.assetNumber)) return res.status(400).json({ success: false, field: 'assetNumber', message: 'Asset number already exists' });
      if (duplicate) return res.status(400).json({ success: false, field: 'serialNumber', message: 'Serial number already exists' });
    }
    asset = await ICTAsset.findByIdAndUpdate(req.params.id, changes, {
      new: true,
      runValidators: true,
    }).populate('assignedTo', 'employeeId name department');

    res.status(200).json({
      success: true,
      message: 'Asset details updated successfully',
      data: asset,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: validationMessage(error) || 'Failed to update asset', error: error.message });
  }
};

export const assignAsset = async (req, res) => {
  try {
    const { employeeId, department, assignmentDate, quantity } = req.body;
    if (!employeeId || !department || !assignmentDate) return res.status(400).json({ success: false, message: 'Employee, department, and assignment date are required' });
    const asset = await ICTAsset.findById(req.params.id);
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });
    if (asset.status !== 'Available') return res.status(400).json({ success: false, message: 'Only Available assets can be assigned' });
    if (!Number.isInteger(Number(quantity)) || Number(quantity) <= 0 || Number(quantity) > asset.quantity) return res.status(400).json({ success: false, message: `Quantity must be between 1 and ${asset.quantity}` });
    const employee = await Employee.findById(employeeId);
    if (!employee) return res.status(400).json({ success: false, message: 'Selected employee does not exist' });
    const updated = await ICTAsset.findByIdAndUpdate(req.params.id, { assignedTo: employeeId, assignedDepartment: department, assignmentDate: new Date(assignmentDate), status: 'Assigned' }, { new: true, runValidators: true }).populate('assignedTo', 'employeeId name department position email');
    return res.json({ success: true, message: 'Asset assigned successfully', data: updated });
  } catch (error) { return res.status(400).json({ success: false, message: validationMessage(error) || 'Asset assignment failed' }); }
};

// @desc    Update Asset status (Return, Damaged, Lost)
// @route   PATCH /api/ict/assets/:id/status
// @access  Private (ICT Officer, Admin)
export const updateAssetStatus = async (req, res) => {
  try {
    const { status, condition, remarks, maintenanceReason, maintenanceDescription, maintenanceDate, issueType, issueDescription, reportedBy, reportDate } = req.body;
    if (!allowedStatuses.includes(status)) return res.status(400).json({ success: false, message: 'Invalid asset status' });
    if (status === 'Under Maintenance' && (!maintenanceReason?.trim() || !maintenanceDescription?.trim() || !maintenanceDate)) return res.status(400).json({ success: false, message: 'Maintenance reason, description, and date are required' });
    if (['Lost', 'Damaged'].includes(status) && (!issueType || !issueDescription?.trim() || !reportedBy?.trim() || !reportDate)) return res.status(400).json({ success: false, message: 'Issue type, description, reported by, and report date are required' });

    const asset = await ICTAsset.findById(req.params.id);
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });
    let updateFields = { status, condition, remarks };
    if (status === 'Under Maintenance') updateFields = { ...updateFields, previousStatus: asset.status, maintenanceReason, maintenanceDescription, maintenanceDate: new Date(maintenanceDate) };
    if (['Lost', 'Damaged'].includes(status)) updateFields = { ...updateFields, issueType, issueDescription, reportedBy, reportDate: new Date(reportDate) };
    if (condition) updateFields.condition = condition;
    if (remarks) updateFields.remarks = remarks;

    if (status === 'Returned' || status === 'Available') {
      updateFields.assignedTo = null;
    }

    const updatedAsset = await ICTAsset.findByIdAndUpdate(req.params.id, updateFields, {
      new: true,
      runValidators: true,
    }).populate('assignedTo', 'employeeId name department position email');

    res.status(200).json({
      success: true,
      message: `Asset status updated to ${status}`,
      data: updatedAsset,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Status update failed', error: error.message });
  }
};

export const getReturnRequests = async (req, res) => {
  try {
    const requests = await MaterialReturnRequest.find({ department: 'ICT' })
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
    const assetNumbers = [...new Set(requests.map((request) => request.assetNo).filter(Boolean))];
    const linkedAssets = await ICTAsset.find({
      $or: [
        { _id: { $in: requests.map((request) => request.assignedMaterialId).filter(Boolean) } },
        { assetNumber: { $in: assetNumbers } },
        { serialNumber: { $in: assetNumbers } },
      ],
    }).select('_id assignedTo assetNumber serialNumber condition').lean();

    return res.json({
      success: true,
      data: requests.map((request) => {
        const asset = linkedAssets.find((item) => (
          String(item._id) === String(request.assignedMaterialId)
          || (
            String(item.assignedTo) === String(request.employeeId?._id || request.employeeId)
            && [item.assetNumber, item.serialNumber].includes(request.assetNo)
          )
        ));
        return {
          ...request,
          employeeName: request.employeeId?.userId?.name || 'N/A',
          employeeNumber: request.employeeId?.employeeId || 'N/A',
          assetCondition: asset?.condition || request.inspectionCondition || 'N/A',
        };
      }),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve ICT return requests', error: error.message });
  }
};

export const inspectReturnRequest = async (req, res) => {
  try {
    const { returnStatus, condition, repairReplacementCost = 0, officerRemarks } = req.body;
    if (!['Returned', 'Damaged', 'Lost'].includes(returnStatus)) {
      return res.status(400).json({ success: false, message: 'Return status must be Returned, Damaged, or Lost.' });
    }
    if (!['Good', 'Fair', 'Poor', 'Damaged', 'Non-Functional'].includes(condition)) {
      return res.status(400).json({ success: false, message: 'Select a valid ICT asset condition.' });
    }
    if (!String(officerRemarks || '').trim()) {
      return res.status(400).json({ success: false, message: 'Inspection remarks are required.' });
    }
    const cost = Number(repairReplacementCost);
    if (!Number.isFinite(cost) || cost < 0 || (['Damaged', 'Lost'].includes(returnStatus) && cost <= 0)) {
      return res.status(400).json({ success: false, message: 'A positive repair or replacement cost is required for damaged or lost assets.' });
    }

    const returnRequest = await MaterialReturnRequest.findOne({ _id: req.params.id, department: 'ICT' });
    if (!returnRequest) return res.status(404).json({ success: false, message: 'ICT return request not found.' });
    if (returnRequest.resolved) return res.status(409).json({ success: false, message: 'This return request has already been resolved.' });

    returnRequest.returnStatus = returnStatus;
    returnRequest.inspectionCondition = condition;
    returnRequest.status = returnStatus === 'Returned' ? 'Returned' : 'Approved';
    returnRequest.repairReplacementCost = cost;
    returnRequest.officerRemarks = String(officerRemarks).trim();
    returnRequest.paymentStatus = returnStatus === 'Returned' ? 'Paid' : 'Pending';
    returnRequest.resolved = returnStatus === 'Returned';
    await returnRequest.save();

    const assignment = await AssignedMaterial.findById(returnRequest.assignedMaterialId);
    if (assignment) {
      assignment.status = returnStatus;
      assignment.condition = condition;
      await assignment.save();
    }

    const assetQuery = assignment
      ? {
        assignedTo: returnRequest.employeeId,
        $or: [{ assetNumber: returnRequest.assetNo }, { serialNumber: returnRequest.assetNo }],
      }
      : { _id: returnRequest.assignedMaterialId };
    const asset = await ICTAsset.findOne(assetQuery);
    if (asset) {
      asset.status = returnStatus === 'Returned' ? 'Available' : returnStatus;
      asset.condition = condition;
      asset.assignedTo = null;
      asset.remarks = String(officerRemarks).trim();
      await asset.save();
    }

    return res.json({ success: true, message: 'ICT return inspection saved.', data: returnRequest });
  } catch (error) {
    return res.status(400).json({ success: false, message: validationMessage(error) || 'Failed to inspect ICT return request', error: error.message });
  }
};

// @desc    Delete ICT Asset
// @route   DELETE /api/ict/assets/:id
// @access  Private (ICT Officer, Admin)
export const deleteAsset = async (req, res) => {
  try {
    const asset = await ICTAsset.findByIdAndDelete(req.params.id);

    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }

    res.status(200).json({ success: true, message: 'Asset removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete asset', error: error.message });
  }
};

export const getAssetRequests = async (req, res) => {
  try {
    const requests = await MaterialRequest.find(ictRequestFilter)
      .populate({ path: 'employeeId', populate: [{ path: 'userId', select: 'name email' }, { path: 'department', select: 'dep_name' }] })
      .sort({ createdAt: -1 });
    return res.json({ success: true, data: requests });
  } catch (error) { return res.status(500).json({ success: false, message: 'Failed to retrieve ICT asset requests', error: error.message }); }
};

export const updateAssetRequest = async (req, res) => {
  try {
    const { status, remarks } = req.body;
    if (!['Approved', 'Returned', 'Pending'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid request status' });
    const request = await MaterialRequest.findOne({ _id: req.params.id, ...ictRequestFilter });
    if (!request) return res.status(404).json({ success: false, message: 'ICT asset request not found' });
    if (status === 'Approved') {
      const asset = await ICTAsset.findOne({ $or: [{ assetNumber: request.assetNo }, { serialNumber: request.assetNo }], status: 'Available' });
      if (!asset) return res.status(409).json({ success: false, message: 'The requested ICT asset is no longer available' });
      if (request.quantity > asset.quantity) return res.status(409).json({ success: false, message: 'Requested quantity is no longer available' });
      const existingAssignment = await AssignedMaterial.findOne({ employeeId: request.employeeId, assetNo: asset.assetNumber || asset.serialNumber, status: 'Assigned' });
      if (!existingAssignment) {
        await AssignedMaterial.create({
          employeeId: request.employeeId,
          department: 'ICT',
          material: asset.assetName,
          assetNo: asset.assetNumber || asset.serialNumber,
          quantity: request.quantity,
          condition: asset.condition || 'Good',
          requestStatus: 'Assigned',
          remarks: remarks || request.purpose || 'Assigned by ICT officer',
        });
      }
      await ICTAsset.findByIdAndUpdate(asset._id, { assignedTo: request.employeeId, assignedDepartment: request.department, assignmentDate: new Date(), status: 'Assigned' });
      request.status = 'Approved';
      request.remarks = remarks || 'Approved and assigned by ICT officer';
    } else {
      request.status = status;
    }
    if (remarks !== undefined) request.remarks = remarks;
    await request.save();
    return res.json({ success: true, message: `ICT request ${status.toLowerCase()}`, data: request });
  } catch (error) { return res.status(400).json({ success: false, message: 'Failed to update ICT request', error: error.message }); }
};