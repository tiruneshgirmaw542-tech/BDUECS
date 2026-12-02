import PersonnelRecord from "../models/PersonnelRecord.js";
import Employee from "../models/Employee.js";
import fs from "fs";
import path from "path";

// Get all personnel records
export const getPersonnelRecords = async (req, res) => {
  try {
    const records = await PersonnelRecord.find()
      .populate({
        path: "employee",
        select: "employeeId name department position",
        populate: { path: "department", select: "dep_name" },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, records });
  } catch (error) {
    console.error("Error fetching personnel records:", error);
    return res.status(500).json({ success: false, error: "Server error while fetching records" });
  }
};

// Add/Upload new personnel record document
export const addPersonnelRecord = async (req, res) => {
  try {
    const { employeeId, recordType, title } = req.body;

    if (!employeeId || !recordType) {
      return res.status(400).json({ success: false, error: "Employee and Record Type are required." });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, error: "Please upload a document file." });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, error: "Employee not found." });
    }

    const newRecord = new PersonnelRecord({
      employee: employeeId,
      recordType,
      title: title || `${recordType} Document`,
      documentUrl: `/uploads/${req.file.filename}`,
      uploadDate: new Date(),
    });

    await newRecord.save();

    return res.status(201).json({
      success: true,
      message: "Personnel record uploaded successfully.",
      record: newRecord,
    });
  } catch (error) {
    console.error("Error adding personnel record:", error);
    return res.status(500).json({ success: false, error: "Server error while uploading record" });
  }
};

// Delete a personnel record
export const deletePersonnelRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const record = await PersonnelRecord.findById(id);

    if (!record) {
      return res.status(404).json({ success: false, error: "Record not found." });
    }

    // Unlink local file if exists
    if (record.documentUrl) {
      const filePath = path.join(process.cwd(), "public", record.documentUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await PersonnelRecord.findByIdAndDelete(id);

    return res.status(200).json({ success: true, message: "Record deleted successfully." });
  } catch (error) {
    console.error("Error deleting personnel record:", error);
    return res.status(500).json({ success: false, error: "Server error while deleting record" });
  }
};