import Asset from "../models/Asset.js";
import AssignedMaterial from "../models/AssignedMaterial.js";

const categories = ['Computer', 'Furniture', 'Equipment', 'Office Equipment', 'Other'];
const conditions = ['New', 'Good', 'Fair', 'Damaged', 'Beyond Repair'];
const validateAssetInput = ({ assetName, assetType, serialNumber, quantity, purchaseDate, purchasePrice, registrationDate, condition, location }) => {
  if (!String(assetName || '').trim() || String(assetName).trim().length < 2) return 'Asset name must contain at least 2 characters.';
  if (!/^[A-Z0-9]+(?:[-_][A-Z0-9]+)*$/i.test(String(serialNumber || '').trim())) return 'Asset number can contain letters, numbers, hyphens, and underscores only.';
  if (!categories.includes(assetType)) return 'Invalid asset category.';
  if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) return 'Quantity must be a positive integer.';
  if (purchaseDate && new Date(purchaseDate) > new Date()) return 'Purchase date cannot be in the future.';
  if (purchasePrice !== undefined && (!Number.isFinite(Number(purchasePrice)) || Number(purchasePrice) < 0)) return 'Purchase price must be zero or greater.';
  if (registrationDate && Number.isNaN(new Date(registrationDate).getTime())) return 'Please enter a valid registration date.';
  if (registrationDate && new Date(registrationDate) > new Date()) return 'Registration date cannot be in the future.';
  if (!conditions.includes(condition)) return 'Invalid asset condition.';
  if (!String(location || '').trim()) return 'Location is required.';
  return null;
};

// Add Asset
export const addAsset = async (req, res) => {
  try {
    const { assetName, assetType, serialNumber, quantity, availableQty, campus, location, condition, status, assignedTo, department, purchaseDate, purchasePrice, registrationDate, description } = req.body;

    const validationError = validateAssetInput(req.body);
    if (validationError) return res.status(400).json({ success: false, error: validationError });
    const normalizedSerialNumber = String(serialNumber).trim().toUpperCase();
    const existingAsset = await Asset.findOne({ serialNumber: normalizedSerialNumber });
    if (existingAsset) {
      return res.status(400).json({ success: false, error: "Serial Number already exists" });
    }

    const newAsset = new Asset({
      assetName,
      assetType,
      serialNumber: normalizedSerialNumber,
      quantity: Number(quantity) || 1,
      availableQty: Number(availableQty ?? quantity) || 1,
      campus: campus || "Main Campus",
      location: location || campus || "Property Store",
      condition: condition || "Good",
      registrationDate: registrationDate || new Date(),
      department: department || null,
      purchaseDate: purchaseDate || null,
      purchasePrice: Number(purchasePrice) || 0,
      status: status || "Available",
      assignedTo: assignedTo || null,
      description,
    });

    await newAsset.save();
    return res.status(201).json({ success: true, message: "Asset added successfully", asset: newAsset });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || "Server Error" });
  }
};

// Get All Assets
export const getAssets = async (req, res) => {
  try {
    const assets = await Asset.find()
      .populate({ path: "assignedTo", populate: { path: "userId", select: "name" } })
      .populate("department", "dep_name");

    return res.status(200).json({ success: true, assets });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || "Server Error" });
  }
};

// Get Single Asset by ID
export const getAssetById = async (req, res) => {
  try {
    const { id } = req.params;
    const asset = await Asset.findById(id)
      .populate({ path: "assignedTo", populate: { path: "userId", select: "name" } })
      .populate("department", "dep_name");

    if (!asset) {
      return res.status(404).json({ success: false, error: "Asset not found" });
    }

    return res.status(200).json({ success: true, asset });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || "Server Error" });
  }
};

// Update Asset
export const updateAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const { assetName, assetType, serialNumber, quantity, availableQty, campus, location, condition, status, assignedTo, department, purchaseDate, purchasePrice, registrationDate, description } = req.body;

    const validationError = validateAssetInput(req.body);
    if (validationError) return res.status(400).json({ success: false, error: validationError });
    const normalizedSerialNumber = String(serialNumber).trim().toUpperCase();
    const duplicate = await Asset.findOne({ serialNumber: normalizedSerialNumber, _id: { $ne: id } });
    if (duplicate) return res.status(400).json({ success: false, error: "Asset number already exists." });
    const updatePayload = {
      assetName,
      assetType,
      serialNumber: normalizedSerialNumber,
      quantity: Number(quantity) || 1,
      availableQty: Number(availableQty ?? quantity) || 1,
      campus: campus || "Main Campus",
      location: location || campus || "Property Store",
      condition: condition || "Good",
      department: department || null,
      purchaseDate: purchaseDate || null,
      purchasePrice: Number(purchasePrice) || 0,
      status,
      assignedTo: assignedTo || null,
      description,
    };
    if (registrationDate) updatePayload.registrationDate = registrationDate;

    const updatedAsset = await Asset.findByIdAndUpdate(id, updatePayload, { new: true });
    if (!updatedAsset) {
      return res.status(404).json({ success: false, error: "Asset not found" });
    }

    return res.status(200).json({ success: true, message: "Asset updated successfully", asset: updatedAsset });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || "Server Error" });
  }
};

// Delete Asset
export const deleteAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const activeAssignment = await AssignedMaterial.exists({ assetNo: { $exists: true }, status: 'Assigned', material: { $exists: true } });
    if (activeAssignment) {
      const asset = await Asset.findById(id).select('serialNumber');
      if (asset && await AssignedMaterial.exists({ assetNo: asset.serialNumber, status: 'Assigned' })) {
        return res.status(409).json({ success: false, error: "Assigned assets cannot be deleted. Return or retire the asset first." });
      }
    }
    const deletedAsset = await Asset.findByIdAndDelete(id);

    if (!deletedAsset) {
      return res.status(404).json({ success: false, error: "Asset not found" });
    }

    return res.status(200).json({ success: true, message: "Asset deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || "Server Error" });
  }
};