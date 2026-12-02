import AssignedMaterial from '../models/AssignedMaterial.js';
import MaterialRequest from '../models/MaterialRequest.js';
import MaterialReturnRequest from '../models/MaterialReturnRequest.js';
import Employee from '../models/Employee.js';
import LibraryAsset from '../models/LibraryAsset.js';
import Asset from '../models/Asset.js';
import ICTAsset from '../models/ICTAsset.js';
import AcademicAsset from '../models/AcademicAsset.js';
import SportEquipment from '../models/SportEquipment.js';
import SportEquipmentAssignment from '../models/SportEquipmentAssignment.js';
import Department from '../models/Department.js';
import Clearance from '../models/Clearance.js';
import path from 'path';

export const isClearanceAllApproved = (clearance) => {
  if (!clearance) return false;

  const overall = String(clearance.overallStatus || clearance.status || '').toLowerCase();
  if (['completed', 'approved'].includes(overall)) {
    return true;
  }

  const approvals = clearance.approvals || {};
  const requiredDepts = ['deptHead', 'library', 'finance', 'property', 'ict', 'sport'];
  if (approvals.academic?.isRequired) {
    requiredDepts.push('academic');
  }

  const allDeptsApproved = requiredDepts.every((dept) => {
    const status = String(approvals[dept]?.status || '').toLowerCase();
    return ['approved', 'completed', 'cleared'].includes(status);
  });

  return allDeptsApproved;
};

export const getEmployeeMaterialData = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    let employee = await Employee.findOne({
      $or: [{ userId }, ...(req.user?.employeeId ? [{ employeeId: req.user.employeeId }] : [])],
    })
      .populate('department', 'dep_name')
      .populate('userId', 'name');

    if (!employee) {
      const departmentId = req.user?.department || (await Department.findOne().select('_id'))?._id;
      if (!departmentId) return res.status(404).json({ success: false, error: 'Employee profile not found and no department is configured.' });
      employee = await Employee.create({
        userId,
        employeeId: req.user?.employeeId || `EMP-${Date.now().toString().slice(-6)}`,
        department: departmentId,
        designation: 'Employee',
        salary: 0,
      });
      employee = await Employee.findById(employee._id)
        .populate('department', 'dep_name')
        .populate('userId', 'name');
    }

    const [assignedMaterialRecords, requests, returnRequests, assets, libraryAssignedAssets, propertyAssets, ictAssets, academicAvailableAssets, ictAssignedAssets, academicAssignedAssets, sportEquipmentInventory, sportAssignments] = await Promise.all([
      AssignedMaterial.find({ employeeId: employee._id }).sort({ assignedDate: -1 }).lean(),
      MaterialRequest.find({ employeeId: employee._id }).sort({ createdAt: -1 }).lean(),
      MaterialReturnRequest.find({ employeeId: employee._id }).sort({ createdAt: -1 }).lean(),
      LibraryAsset.find({}).sort({ materialName: 1 }).lean(),
      LibraryAsset.find({ employeeId: employee._id }).sort({ issueDate: -1 }).lean(),
      Asset.find({ status: { $nin: ['Retired', 'Lost'] }, $or: [{ availableQty: { $gt: 0 } }, { availableQty: { $exists: false }, quantity: { $gt: 0 } }] }).sort({ assetName: 1 }).lean(),
      ICTAsset.find({ status: 'Available', quantity: { $gt: 0 } }).sort({ assetName: 1 }).lean(),
      AcademicAsset.find({ status: 'Available', availableQuantity: { $gt: 0 } }).sort({ assetName: 1 }).lean(),
      ICTAsset.find({ assignedTo: employee._id }).sort({ assignmentDate: -1, createdAt: -1 }).lean(),
      AcademicAsset.find({ assignedTo: employee._id }).sort({ assignedDate: -1, createdAt: -1 }).lean(),
      SportEquipment.find({}).sort({ name: 1 }).lean(),
      SportEquipmentAssignment.find({ employee: employee._id, status: 'Assigned' })
        .populate('equipment', 'name category quantity available status condition')
        .sort({ assignedDate: -1 })
        .lean(),
    ]);

    const findLibraryAssetForItem = (item) => {
      const itemCode = String(item.assetNo || item.code || item.bookAccessionNo || '').trim().toLowerCase();
      const itemName = String(item.material || item.materialName || item.bookTitle || '').trim().toLowerCase();
      return assets.find((asset) => {
        const assetCodes = [asset.code, asset.bookAccessionNo].filter(Boolean).map((code) => String(code).trim().toLowerCase());
        const assetName = String(asset.materialName || asset.bookTitle || '').trim().toLowerCase();
        return (itemCode && assetCodes.includes(itemCode)) || (!itemCode && itemName && assetName === itemName);
      });
    };

    const normalizedAssignedRecords = assignedMaterialRecords.map((item) => (
      findLibraryAssetForItem(item) ? { ...item, department: 'Library', materialDepartment: 'Library' } : item
    ));
    const mergedAssignedMaterials = [];
    const libraryAssignmentGroups = new Map();
    normalizedAssignedRecords.forEach((item) => {
      const assignmentId = String(item._id);
      if (item.materialDepartment !== 'Library') {
        mergedAssignedMaterials.push({ ...item, assignedMaterialIds: [assignmentId] });
        return;
      }

      const groupKey = `${String(item.assetNo || '').trim().toLowerCase()}|${String(item.material || '').trim().toLowerCase()}|${String(item.status || 'Assigned').toLowerCase()}`;
      const existingGroup = libraryAssignmentGroups.get(groupKey);
      if (existingGroup) {
        existingGroup.quantity += Number(item.quantity || 1);
        existingGroup.assignedMaterialIds.push(assignmentId);
      } else {
        const group = {
          ...item,
          _id: `library-assignment-${groupKey}`,
          quantity: Number(item.quantity || 1),
          assignedMaterialIds: [assignmentId],
        };
        libraryAssignmentGroups.set(groupKey, group);
        mergedAssignedMaterials.push(group);
      }
    });

    const existingAssignedIds = new Set(normalizedAssignedRecords.map((item) => String(item._id)));
    const existingAssignedKeys = new Set(mergedAssignedMaterials.map((item) =>
      `${String(item.assetNo || '').trim().toLowerCase()}|${String(item.material || '').trim().toLowerCase()}`
    ));

    libraryAssignedAssets.forEach((asset) => {
      const assetKey = String(asset._id);
      const material = asset.materialName || asset.bookTitle || 'Unnamed Material';
      const assetNo = asset.code || asset.bookAccessionNo || 'N/A';
      const assignedKey = `${String(assetNo).trim().toLowerCase()}|${String(material).trim().toLowerCase()}`;
      if (existingAssignedIds.has(assetKey) || existingAssignedKeys.has(assignedKey)) {
        return;
      }

      mergedAssignedMaterials.push({
        _id: asset._id,
        employeeId: employee._id,
        department: asset.department || employee.department?.dep_name || 'N/A',
        material,
        assetNo,
        quantity: Number(asset.quantity ?? 1),
        condition: asset.condition || 'Good',
        assignedDate: asset.issueDate || asset.createdAt,
        status: asset.status === 'Returned' ? 'Returned' : 'Assigned',
        requestStatus: 'Assigned',
        remarks: asset.location || '',
        materialDepartment: 'Library',
        assignedMaterialIds: [assetKey],
      });
      existingAssignedKeys.add(assignedKey);
    });

    sportAssignments.forEach((assignment) => {
      const equipment = assignment.equipment;
      if (!equipment) return;
      mergedAssignedMaterials.push({
        _id: `sport-assignment-${assignment._id}`,
        sportAssignmentId: String(assignment._id),
        employeeId: employee._id,
        department: 'Sport',
        materialDepartment: 'Sport',
        material: equipment.name || 'Sport equipment',
        assetNo: '',
        quantity: Number(assignment.quantity || 1),
        condition: assignment.condition || equipment.condition || 'Good',
        assignedDate: assignment.assignedDate || assignment.createdAt,
        status: assignment.status || 'Assigned',
        requestStatus: 'Assigned',
        remarks: assignment.remarks || '',
        assignedMaterialIds: [String(assignment._id)],
      });
    });

    ictAssignedAssets.forEach((asset) => {
      const assetKey = String(asset._id);
      if (existingAssignedIds.has(assetKey)) return;
      mergedAssignedMaterials.push({
        _id: asset._id,
        employeeId: employee._id,
        department: 'ICT',
        material: asset.assetName || 'ICT asset',
        assetNo: asset.assetNumber || asset.serialNumber || 'N/A',
        quantity: Number(asset.quantity || 1),
        condition: asset.condition || 'Good',
        assignedDate: asset.assignmentDate || asset.updatedAt || asset.createdAt,
        status: 'Assigned',
        requestStatus: 'Assigned',
        remarks: asset.location || asset.remarks || '',
      });
    });

    academicAssignedAssets.forEach((asset) => {
      const assetKey = String(asset._id);
      if (existingAssignedIds.has(assetKey)) return;
      mergedAssignedMaterials.push({
        _id: asset._id,
        employeeId: employee._id,
        department: 'Academic',
        material: asset.assetName || 'Academic asset',
        assetNo: asset.assetCode || asset.serialNumber || 'N/A',
        quantity: Number(asset.quantity - asset.availableQuantity || 1),
        condition: asset.condition || 'Good',
        assignedDate: asset.assignedDate || asset.updatedAt || asset.createdAt,
        status: 'Assigned',
        requestStatus: 'Assigned',
        remarks: asset.assignmentNotes || asset.department || '',
      });
    });

    const availableMaterials = [
      ...assets.map((asset) => ({
      _id: asset._id,
      materialName: asset.materialName,
      materialType: asset.materialType,
      availableQty: asset.availableQty ?? asset.quantity ?? 0,
      quantity: asset.quantity ?? asset.availableQty ?? 0,
      code: asset.code,
      condition: asset.condition,
      status: asset.status,
      department: asset.department || 'Library',
      })),
      ...propertyAssets.map((asset) => ({
        _id: asset._id,
        materialName: asset.assetName,
        materialType: asset.assetType,
        department: 'Property',
        availableQty: asset.availableQty ?? asset.quantity ?? 0,
        quantity: asset.quantity ?? 1,
        code: asset.serialNumber,
        condition: asset.condition,
        status: asset.status,
      })),
      ...ictAssets.map((asset) => ({
        _id: asset._id,
        materialName: asset.assetName,
        materialType: asset.deviceType,
        department: 'ICT',
        availableQty: asset.quantity,
        quantity: asset.quantity,
        code: asset.assetNumber || asset.serialNumber,
        condition: asset.condition,
        status: asset.status,
      })),
      ...academicAvailableAssets.map((asset) => ({
        _id: asset._id,
        materialName: asset.assetName,
        materialType: asset.assetType,
        department: 'Academic',
        availableQty: asset.availableQuantity ?? asset.quantity ?? 0,
        quantity: asset.quantity ?? asset.availableQuantity ?? 0,
        code: asset.assetCode || asset.serialNumber,
        condition: asset.condition,
        status: asset.status,
      })),
      ...sportEquipmentInventory
        .filter((item) => Number(item.available || 0) > 0 && ['Available', 'In Use'].includes(item.status))
        .map((item) => ({
          _id: item._id,
          materialName: item.name,
          materialType: item.category,
          department: 'Sport',
          availableQty: item.available,
          quantity: item.quantity,
          code: String(item._id),
          condition: item.condition,
          status: item.status,
        })),
    ];

    const clearances = await Clearance.find({
      $or: [
        { employeeId: employee._id },
        ...(employee.userId ? [{ employeeId: employee.userId }] : []),
      ],
    }).sort({ createdAt: -1 }).lean();
    const allApprovedClearance = clearances.find((c) => isClearanceAllApproved(c));
    const clearanceAllApproved = Boolean(allApprovedClearance);

    return res.status(200).json({
      success: true,
      employee: {
        _id: employee._id,
        employeeId: employee.employeeId,
        name: employee.userId?.name || employee.name || '',
        department: employee.department?.dep_name || 'N/A',
      },
      departments: ['Property', 'ICT', 'Library', 'Finance', 'Academic'],
      assignedMaterials: mergedAssignedMaterials,
      requests,
      returnRequests,
      availableMaterials,
      clearanceAllApproved,
      clearanceStatus: allApprovedClearance?.overallStatus || allApprovedClearance?.status || null,
      canRequestMaterial: !clearanceAllApproved,
      clearanceBlockReason: clearanceAllApproved
        ? 'Your clearance request has been approved by all departments. New material requests are not permitted.'
        : null,
    });
  } catch (error) {
    console.error('Error fetching employee material data:', error);
    return res.status(500).json({ success: false, error: 'Server Error fetching material data' });
  }
};

export const createMaterialRequest = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const employee = await Employee.findOne({ userId }).populate('department', 'dep_name');

    if (!employee) {
      return res.status(404).json({ success: false, error: 'Employee profile not found.' });
    }

    const clearances = await Clearance.find({
      $or: [
        { employeeId: employee._id },
        ...(employee.userId ? [{ employeeId: employee.userId }] : []),
      ],
    }).sort({ createdAt: -1 }).lean();
    const allApprovedClearance = clearances.find((c) => isClearanceAllApproved(c));

    if (allApprovedClearance) {
      return res.status(403).json({
        success: false,
        error: 'Cannot submit material request: Your clearance request has already been approved by all departments.',
      });
    }

    const { materialId, quantity, purpose } = req.body;

    if (!materialId) {
      return res.status(400).json({ success: false, error: 'Please select a material before submitting.' });
    }

    const employeeDepartment = employee.department?.dep_name || employee.department || 'N/A';
    const materialAsset = await LibraryAsset.findById(materialId);
    const propertyAsset = materialAsset ? null : await Asset.findById(materialId);
    const propertyOrIctAsset = materialAsset || propertyAsset;
    const ictAsset = propertyOrIctAsset ? null : await ICTAsset.findById(materialId);
    const academicAsset = propertyOrIctAsset || ictAsset ? null : await AcademicAsset.findById(materialId);
    const sportEquipment = propertyOrIctAsset || ictAsset || academicAsset ? null : await SportEquipment.findById(materialId);
    const selectedAsset = propertyOrIctAsset || ictAsset || academicAsset || sportEquipment;

    if (!selectedAsset) {
      return res.status(404).json({ success: false, error: 'Selected material was not found.' });
    }
    if (propertyAsset && ['Retired', 'Disposed', 'Lost', 'Damaged', 'Under Maintenance'].includes(propertyAsset.status)) {
      return res.status(409).json({ success: false, error: 'This Property asset is not available for requests.' });
    }
    if (ictAsset && ictAsset.status !== 'Available') return res.status(409).json({ success: false, error: 'This ICT asset is not available for requests.' });
    if (academicAsset && academicAsset.status !== 'Available') return res.status(409).json({ success: false, error: 'This Academic asset is not available for requests.' });
    if (sportEquipment && !['Available', 'In Use'].includes(sportEquipment.status)) return res.status(409).json({ success: false, error: 'This Sport equipment is not available for requests.' });
    if (!String(purpose || '').trim()) {
      return res.status(400).json({ success: false, error: 'Purpose is required.' });
    }

    const requestedQuantity = Number(quantity || 1);
    const availableQty = Number(selectedAsset.availableQty ?? selectedAsset.availableQuantity ?? selectedAsset.available ?? selectedAsset.quantity ?? 0);

    if (!Number.isInteger(requestedQuantity) || requestedQuantity < 1) {
      return res.status(400).json({ success: false, error: 'Quantity must be at least 1.' });
    }

    if (requestedQuantity > availableQty) {
      return res.status(400).json({
        success: false,
        error: `Only ${availableQty} units are available for this material.`,
      });
    }

    const requestMaterialName = materialAsset?.materialName || propertyAsset?.assetName || ictAsset?.assetName || academicAsset?.assetName || sportEquipment?.name;
    const existingPendingRequest = await MaterialRequest.findOne({
      employeeId: employee._id,
      department: employeeDepartment,
      materialName: requestMaterialName,
      status: 'Pending',
    });

    if (existingPendingRequest) {
      return res.status(400).json({
        success: false,
        error: 'You already have a pending request for this material.',
      });
    }

    const request = await MaterialRequest.create({
      employeeId: employee._id,
      materialName: requestMaterialName,
      materialDepartment: materialAsset ? 'Library' : propertyAsset ? 'Property' : ictAsset ? 'ICT' : academicAsset ? 'Academic' : sportEquipment ? 'Sport' : '',
      materialType: materialAsset?.materialType || propertyAsset?.assetType || ictAsset?.deviceType || academicAsset?.assetType || sportEquipment?.category || '',
      quantity: requestedQuantity,
      department: employeeDepartment,
      assetNo: propertyAsset?.serialNumber || ictAsset?.assetNumber || ictAsset?.serialNumber || academicAsset?.assetCode || academicAsset?.serialNumber || sportEquipment?._id?.toString() || '',
      purpose: purpose || '',
      status: 'Pending',
    });

    return res.status(201).json({ success: true, message: 'Material request submitted successfully.', request });
  } catch (error) {
    console.error('Error creating material request:', error);
    return res.status(500).json({ success: false, error: 'Server Error creating material request' });
  }
};

export const createReturnRequest = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const employee = await Employee.findOne({ userId });

    if (!employee) {
      return res.status(404).json({ success: false, error: 'Employee profile not found.' });
    }

    const assignedMaterialIds = [...new Set(
      (Array.isArray(req.body.assignedMaterialIds) ? req.body.assignedMaterialIds : [req.body.assignedMaterialId])
        .filter(Boolean)
        .map(String)
    )];
    const { returnRemark } = req.body;

    if (!assignedMaterialIds.length) {
      return res.status(400).json({ success: false, error: 'Please select a material to return.' });
    }
    if (!String(returnRemark || '').trim()) return res.status(400).json({ success: false, error: 'Return remark is required.' });

    const returnPayloads = [];
    for (const assignedMaterialId of assignedMaterialIds) {
      const assignedMaterial = await AssignedMaterial.findById(assignedMaterialId);
      const libraryAsset = assignedMaterial ? null : await LibraryAsset.findById(assignedMaterialId);
      const academicAsset = assignedMaterial || libraryAsset
        ? null
        : await AcademicAsset.findById(assignedMaterialId);
      const ictAsset = assignedMaterial || libraryAsset || academicAsset
        ? null
        : await ICTAsset.findById(assignedMaterialId);
      const sportAssignment = assignedMaterial || libraryAsset || academicAsset || ictAsset
        ? null
        : await SportEquipmentAssignment.findById(assignedMaterialId).populate('equipment', 'name');

      if (!assignedMaterial && !libraryAsset && !academicAsset && !ictAsset && !sportAssignment) {
        return res.status(400).json({ success: false, error: 'You cannot return this material.' });
      }

      const ownerId = assignedMaterial?.employeeId || libraryAsset?.employeeId || academicAsset?.assignedTo || ictAsset?.assignedTo || sportAssignment?.employee;
      if (String(ownerId) !== String(employee._id)) {
        return res.status(400).json({ success: false, error: 'This material is not assigned to you.' });
      }

      const currentStatus = assignedMaterial?.status || libraryAsset?.status || academicAsset?.status || ictAsset?.status || sportAssignment?.status;
      if (['Returned', 'Lost', 'Damaged'].includes(currentStatus) || (sportAssignment && currentStatus !== 'Assigned')) {
        return res.status(400).json({ success: false, error: 'You cannot return this material.' });
      }

      const existingReturnRequest = await MaterialReturnRequest.findOne({
        employeeId: employee._id,
        assignedMaterialId,
        resolved: false,
      });
      if (existingReturnRequest) {
        return res.status(400).json({ success: false, error: 'A return request for this material is already pending.' });
      }

      const material = assignedMaterial?.material || libraryAsset?.materialName || libraryAsset?.bookTitle || academicAsset?.assetName || ictAsset?.assetName || sportAssignment?.equipment?.name || 'Unnamed Material';
      const assetNo = assignedMaterial?.assetNo || libraryAsset?.code || libraryAsset?.bookAccessionNo || academicAsset?.assetCode || academicAsset?.serialNumber || ictAsset?.assetNumber || ictAsset?.serialNumber || '';
      const libraryCodeQuery = assetNo
        ? [{ code: assetNo }, { bookAccessionNo: assetNo }]
        : [{ materialName: material }];
      const librarySource = libraryAsset || (!academicAsset && !ictAsset && !sportAssignment && await LibraryAsset.findOne({ $or: libraryCodeQuery }).select('_id'));

      returnPayloads.push({
        employeeId: employee._id,
        department: ictAsset ? 'ICT' : academicAsset ? 'Academic' : sportAssignment ? 'Sport' : librarySource ? 'Library' : assignedMaterial?.department || libraryAsset?.department || 'N/A',
        material,
        assetNo,
        returnRemark: returnRemark.trim(),
        quantity: Number(assignedMaterial?.quantity || libraryAsset?.assignedQty || (academicAsset && academicAsset.quantity - academicAsset.availableQuantity) || ictAsset?.quantity || sportAssignment?.quantity || 1),
        assignedMaterialId,
        status: 'Pending',
        returnStatus: 'Pending',
        paymentStatus: 'Unpaid',
        repairReplacementCost: 0,
      });
    }

    const returnRequests = await MaterialReturnRequest.insertMany(returnPayloads);
    return res.status(201).json({
      success: true,
      message: 'Material return request submitted successfully.',
      returnRequest: returnRequests[0],
      returnRequests,
    });
  } catch (error) {
    console.error('Error creating return request:', error);
    return res.status(500).json({ success: false, error: 'Server Error creating return request' });
  }
};

export const submitPaymentReceipt = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Payment receipt is required.' });
    }
    const receiptExtension = path.extname(req.file.originalname || '').toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.pdf'].includes(receiptExtension)) {
      return res.status(400).json({ success: false, error: 'Receipt must be JPG, PNG, or PDF.' });
    }

    const returnRequest = await MaterialReturnRequest.findById(id);
    if (!returnRequest) {
      return res.status(404).json({ success: false, error: 'Return request not found.' });
    }
    const userId = req.user?._id || req.user?.id;
    const employee = await Employee.findOne({ userId }).select('_id');
    if (!employee || String(returnRequest.employeeId) !== String(employee._id)) return res.status(403).json({ success: false, error: 'You can upload a receipt only for your own return request.' });
    if (returnRequest.paymentReceiptUrl) {
      return res.status(409).json({ success: false, error: 'A payment receipt has already been uploaded for this return request.' });
    }
    returnRequest.paymentReceiptUrl = `/uploads/${req.file.filename}`;
    returnRequest.paymentReceiptName = req.file.originalname;
    returnRequest.paymentStatus = 'Pending';
    returnRequest.receiptVerified = false;
    returnRequest.financeVerified = false;
    await returnRequest.save();

    return res.status(200).json({
      success: true,
      message: 'Receipt uploaded and sent to Finance for verification.',
      returnRequest,
    });
  } catch (error) {
    console.error('Error submitting payment receipt:', error);
    return res.status(500).json({ success: false, error: 'Server Error uploading payment receipt' });
  }
};

export const verifyReturnRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { returnStatus, repairReplacementCost, officerRemarks } = req.body;

    const returnRequest = await MaterialReturnRequest.findById(id);
    if (!returnRequest) {
      return res.status(404).json({ success: false, error: 'Return request not found.' });
    }

    if (returnStatus) {
      returnRequest.returnStatus = returnStatus;
    }

    if (repairReplacementCost !== undefined) {
      returnRequest.repairReplacementCost = Number(repairReplacementCost || 0);
    }

    if (officerRemarks !== undefined) {
      returnRequest.officerRemarks = officerRemarks;
    }

    await returnRequest.save();

    return res.status(200).json({
      success: true,
      message: 'Return request verified successfully.',
      returnRequest,
    });
  } catch (error) {
    console.error('Error verifying return request:', error);
    return res.status(500).json({ success: false, error: 'Server Error verifying return request' });
  }
};

export const getAssignedMaterialsForEmployee = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const employee = await Employee.findOne({ userId });

    if (!employee) {
      return res.status(404).json({ success: false, error: 'Employee profile not found.' });
    }

    const assignedMaterials = await AssignedMaterial.find({ employeeId: employee._id }).sort({ assignedDate: -1 }).lean();
    return res.status(200).json({ success: true, data: assignedMaterials });
  } catch (error) {
    console.error('Error fetching assigned materials:', error);
    return res.status(500).json({ success: false, error: 'Server Error fetching assigned materials' });
  }
};

export const addAssignedMaterial = async (req, res) => {
  try {
    const { employeeId, department, material, assetNo, quantity, condition, status } = req.body;

    if (!employeeId || !department || !material || !assetNo) {
      return res.status(400).json({ success: false, error: 'Employee, department, material, and asset number are required.' });
    }

    const materialRecord = await AssignedMaterial.create({
      employeeId,
      department,
      material,
      assetNo,
      quantity: Number(quantity || 1),
      condition: condition || 'Good',
      status: status || 'Assigned',
      requestStatus: 'Assigned',
    });

    return res.status(201).json({ success: true, message: 'Assigned material created successfully.', materialRecord });
  } catch (error) {
    console.error('Error creating assigned material:', error);
    return res.status(500).json({ success: false, error: 'Server Error creating assigned material' });
  }
};
