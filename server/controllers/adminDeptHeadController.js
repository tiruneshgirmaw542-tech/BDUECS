import User from "../models/User.js";
import Department from "../models/Department.js";
import mongoose from "mongoose";

// Admin: Assign a User (Department Head) to a Department
export const assignDepartmentHead = async (req, res) => {
  try {
    // Verify user is admin
    if (req.user?.role !== "admin" && req.user?.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Only admins can assign department heads." });
    }

    const { userId, departmentId } = req.body;

    // Validate inputs
    if (!userId || !departmentId) {
      return res.status(400).json({ success: false, message: "userId and departmentId are required." });
    }

    if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(departmentId)) {
      return res.status(400).json({ success: false, message: "Invalid userId or departmentId." });
    }

    // Check user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    // Check department exists
    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({ success: false, message: "Department not found." });
    }
    if (!["ACTIVE", "Active"].includes(user.status) || user.loginEnabled === false) {
      return res.status(409).json({
        success: false,
        message: "Activate the selected user's account before assigning them as Department Head.",
      });
    }

    // Check if another user is already head of this department
    // Check if another user is already head of this department
const existingHead = await User.findOne({
  _id: { $ne: userId },
  department: departmentId,
  role: { $in: ["Department Head", "department-head", "department_head", "dept_head"] }
}).select("name email");

if (existingHead) {
  return res.status(409).json({
    success: false,
    message: `${department.dep_name} already has a head: ${existingHead.name}. Remove them first.`
  });
}

// Prevent assigning a user who is already head of another department
if (user.department && String(user.department) !== String(departmentId)) {
  return res.status(409).json({
    success: false,
    message: `${user.name} is already head of another department. Remove them first.`
  });
}

    // Update User to assign to this department
    const oldDept = user.department ? await Department.findById(user.department).select("dep_name") : null;

    await User.updateOne(
      { _id: userId },
      {
        $set: {
          department: departmentId,
          role: "Department Head"
        }
      }
    );

    // Update Department to reference this user
    await Department.updateOne(
      { _id: departmentId },
      { $set: { dep_head: userId } }
    );

    // If user previously had a department assigned, remove them from it
    if (oldDept && String(oldDept._id) !== String(departmentId)) {
      await Department.updateOne(
        { _id: oldDept._id },
        { $set: { dep_head: null } }
      );
    }

    res.status(200).json({
      success: true,
      message: `${user.name} has been assigned as head of ${department.dep_name}.`,
      data: {
        userId,
        userName: user.name,
        departmentId,
        departmentName: department.dep_name,
        previousDepartment: oldDept?.dep_name || null
      }
    });
  } catch (error) {
    console.error("Assign Department Head Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Get all Department Head assignments
export const getDepartmentHeadAssignments = async (req, res) => {
  try {
    // Verify user is admin
    if (req.user?.role !== "admin" && req.user?.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Only admins can view assignments." });
    }

    const assignments = await User.find({
      role: { $in: ["Department Head", "department-head", "department_head", "dept_head"] }
    })
      .populate("department", "dep_name dep_code")
      .select("name email role department createdAt")
      .sort({ createdAt: -1 });

    const formattedAssignments = assignments.map(user => ({
      userId: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      assignedDepartment: user.department?.dep_name || "NOT ASSIGNED",
      departmentCode: user.department?.dep_code || "",
      departmentId: user.department?._id || null,
      assignedAt: user.createdAt
    }));

    res.status(200).json({
      success: true,
      count: formattedAssignments.length,
      data: formattedAssignments
    });
  } catch (error) {
    console.error("Get Department Head Assignments Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Remove department head assignment
export const removeDepartmentHeadAssignment = async (req, res) => {
  try {
    // Verify user is admin
    if (req.user?.role !== "admin" && req.user?.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Only admins can remove assignments." });
    }

    const { userId, departmentId } = req.body;

    if (!userId || !departmentId) {
      return res.status(400).json({ success: false, message: "userId and departmentId are required." });
    }

    const user = await User.findById(userId).select("name department");
    const department = await Department.findById(departmentId).select("dep_name dep_head");

    if (!user || !department) {
      return res.status(404).json({ success: false, message: "User or Department not found." });
    }

    // Verify the user is actually the head of this department
    if (String(department.dep_head) !== String(userId)) {
      return res.status(400).json({
        success: false,
        message: `${user.name} is not the head of ${department.dep_name}.`
      });
    }

    // Remove department assignment from user
    // Remove department assignment from user and clear Department Head role
await User.updateOne(
  { _id: userId },
  { $set: { department: null, role: null } }
);

    // Remove head reference from department
    await Department.updateOne(
      { _id: departmentId },
      { $set: { dep_head: null } }
    );

    res.status(200).json({
      success: true,
      message: `${user.name} has been removed as head of ${department.dep_name}.`,
      data: {
        userId,
        departmentId,
        departmentName: department.dep_name
      }
    });
  } catch (error) {
    console.error("Remove Department Head Assignment Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get available users for department head assignment (users without department assigned)
export const getAvailableHeads = async (req, res) => {
  try {
    const availableHeads = await User.find({
      role: { $in: ["Department Head", "department-head", "department_head", "dept_head"] },
      $or: [
        { department: null },
        { department: { $exists: false } }
      ]
    })
      .select("_id name email")
      .sort({ name: 1 });

    const assignedHeads = await User.find({
      role: { $in: ["Department Head", "department-head", "department_head", "dept_head"] },
      department: { $exists: true, $ne: null }
    })
      .populate("department", "dep_name")
      .select("_id name email department")
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      available: availableHeads,
      assigned: assignedHeads,
      unassignedCount: availableHeads.length,
      assignedCount: assignedHeads.length
    });
  } catch (error) {
    console.error("Get Available Heads Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
