import Department from "../models/Department.js";
import Employee from "../models/Employee.js";
import User from "../models/User.js";

// Get all departments
const getDepartments = async (req, res) => {
  try {
    const departments = await Department.find().sort({ dep_name: 1 });
    return res.status(200).json({ success: true, departments });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Get one department
const getDepartment = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({ success: false, error: "Department not found." });
    }

    return res.status(200).json({ success: true, department });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Add Department (ተስተካክሏል)
const addDepartment = async (req, res) => {
  try {
    const { dep_name, dep_code, description, dep_head, campus, email, phone, location, status } = req.body;
    
    // የ dep_code መደጋገም አለመኖሩን ማረጋገጥ (Duplicate Check)
    const existingDep = await Department.findOne({ dep_code });
    if (existingDep) {
      return res.status(409).json({ success: false, error: "Department code already exists." });
    }

    const newDep = new Department({
      dep_name, 
      dep_code, 
      description, 
      dep_head: dep_head || null, 
      campus: campus || "",
      email, 
      phone, 
      location, 
      status
    });
    
    await newDep.save();
    return res.status(201).json({ success: true, department: newDep });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Update Department
const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const hasHeadUpdate = Object.hasOwn(req.body, "dep_head");
    const { dep_head: requestedHead } = req.body;
    const department = await Department.findById(id).select("dep_head");

    if (!department) {
      return res.status(404).json({ success: false, error: "Department not found." });
    }

    let headUserId = hasHeadUpdate ? null : department.dep_head;

    if (requestedHead) {
      const employee = await Employee.findOne({ userId: requestedHead }).select("department userId")
        || await Employee.findById(requestedHead).select("department userId");
      if (!employee?.userId) {
        return res.status(404).json({ success: false, error: "Selected department head was not found." });
      }
      if (String(employee.department) !== String(id)) {
        return res.status(400).json({ success: false, error: "Department head must belong to this department." });
      }
      headUserId = employee.userId;
      const alreadyAssigned = await Department.findOne({ dep_head: headUserId, _id: { $ne: id } }).select("dep_name");
      if (alreadyAssigned) {
        return res.status(409).json({ success: false, error: "This employee is already assigned as head of another department." });
      }
      const headAccount = await User.findById(headUserId).select("status loginEnabled department");
      if (!headAccount || !["ACTIVE", "Active"].includes(headAccount.status) || headAccount.loginEnabled === false) {
        return res.status(409).json({
          success: false,
          error: "Activate the selected employee's account before assigning them as Department Head.",
        });
      }
      if (headAccount.department && String(headAccount.department) !== String(id)) {
        return res.status(409).json({ success: false, error: "This employee is already assigned to another department." });
      }
    }

    const previousHeadId = department.dep_head;
    const updateDep = await Department.findByIdAndUpdate(
      id, 
      { ...req.body, ...(hasHeadUpdate ? { dep_head: headUserId || null } : {}), updatedAt: Date.now() }, 
      { new: true }
    );

    if (hasHeadUpdate && previousHeadId && String(previousHeadId) !== String(headUserId)) {
      await User.updateOne(
        { _id: previousHeadId, department: id },
        { $set: { department: null, role: "employee" } }
      );
    }
    if (hasHeadUpdate && headUserId) {
      await User.updateOne(
        { _id: headUserId },
        { $set: { department: id, role: "Department Head" } }
      );
    }

    return res.status(200).json({ success: true, department: updateDep });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Delete Department
const deleteDepartment = async (req, res) => {
  try {
    const department = await Department.findByIdAndDelete(req.params.id);

    if (!department) {
      return res.status(404).json({ success: false, error: "Department not found." });
    }

    return res.status(200).json({ success: true, message: "Department deleted successfully." });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Assign Department Head (new endpoint)
const assignDepartmentHead = async (req, res) => {
  try {
    const { id } = req.params; // department id
    const { employeeId } = req.body; // employee _id to become head

    if (!employeeId) {
      return res.status(400).json({ success: false, error: 'employeeId is required.' });
    }

    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({ success: false, error: 'Department not found.' });
    }
    const previousHeadId = department.dep_head;

    // Verify employee exists and belongs to this department
    const employee = await Employee.findById(employeeId).select('department userId');
    if (!employee) {
      return res.status(404).json({ success: false, error: 'Employee not found.' });
    }
    if (String(employee.department) !== String(id)) {
      return res.status(400).json({ success: false, error: 'Employee does not belong to this department.' });
    }
    const headUserId = employee.userId;
    const headAccount = await User.findById(headUserId).select('status loginEnabled department');
    if (!headAccount || !['ACTIVE', 'Active'].includes(headAccount.status) || headAccount.loginEnabled === false) {
      return res.status(409).json({
        success: false,
        error: "Activate the selected employee's account before assigning them as Department Head.",
      });
    }
    if (headAccount.department && String(headAccount.department) !== String(id)) {
      return res.status(409).json({ success: false, error: 'This employee is already assigned to another department.' });
    }

    // Ensure the user is not already head of another department
    const alreadyHead = await Department.findOne({ dep_head: headUserId, _id: { $ne: id } });
    if (alreadyHead) {
      return res.status(409).json({ success: false, error: 'This user is already head of another department.' });
    }

    // Update department head
    department.dep_head = headUserId;
    await department.save();

    // Update User role and department reference
    await User.updateOne({ _id: headUserId }, { $set: { department: id, role: 'Department Head' } });

    // If previous head existed, clear its department reference
    if (previousHeadId && String(previousHeadId) !== String(headUserId)) {
      await User.updateOne(
        { _id: previousHeadId, department: id },
        { $set: { department: null, role: 'employee' } }
      );
    }

    return res.status(200).json({ success: true, department });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export {
  getDepartments,
  getDepartment,
  addDepartment,
  updateDepartment,
  deleteDepartment,
  assignDepartmentHead,
};
