import User from "../models/User.js";
import Employee from "../models/Employee.js";
import Department from "../models/Department.js";
import bcrypt from "bcrypt";
import RolePermission from "../models/RolePermission.js";

const canonicalRoleKey = (role) => {
  const roleKey = String(role || "").trim().toLowerCase().replace(/[\s_-]+/g, "");
  return roleKey === "departmenthead" ? "depthead" : roleKey;
};

const hasConfiguredPermissions = async (user) => {
  if (Array.isArray(user.permissions) && user.permissions.length > 0) return true;
  if (user.role === "admin") return true;
  const roles = await RolePermission.find().lean();
  const rolePermission = roles.find((role) => canonicalRoleKey(role.roleName) === canonicalRoleKey(user.role));
  return Object.values(rolePermission?.permissions || {}).some((modulePermissions) =>
    Object.values(modulePermissions || {}).some(Boolean)
  );
};

const enrichUsersWithDepartments = async (users) => {
  const userIds = users.map((user) => user._id);
  const employees = await Employee.find({ userId: { $in: userIds } })
    .select("userId employeeId department")
    .populate("department", "dep_name dep_code")
    .lean();
  
  const departmentsByUserId = new Map(
    employees.map((employee) => [String(employee.userId), employee.department])
  );
  const employeeIdsByUserId = new Map(
    employees.map((employee) => [String(employee.userId), employee.employeeId])
  );

  return users.map((user) => {
    const plainUser = user.toObject ? user.toObject() : user;
    
    // 💡 ከ Employee ሰንጠረዥ ወይም ከ User ራሱ የዲፓርትመንት መረጃውን መፈለግ
    const assignedDept = departmentsByUserId.get(String(user._id)) || plainUser.department;
    
    // 💡 ዲፓርትመንቱ Object ከሆነ ስሙን ማውጣት፣ ካልሆነም ቀጥሎ ያለውን ቴክስት መጠቀም
    let departmentName = "-";
    if (assignedDept) {
      if (typeof assignedDept === "object" && assignedDept.dep_name) {
        departmentName = assignedDept.dep_name;
      } else if (typeof assignedDept === "string") {
        departmentName = assignedDept;
      }
    }

    return {
      ...plainUser,
      employeeId: employeeIdsByUserId.get(String(user._id)) || plainUser.employeeId || null,
      department: departmentName !== "-" ? departmentName : null, // ፍሮንትንድ ላይ "-" ወይም ስሙ እንዲታይ
      departmentCode: assignedDept?.dep_code || null,
    };
  });
};

// Get All Users
export const getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").populate("department", "dep_name dep_code");
    const enrichedUsers = await enrichUsersWithDepartments(users);
    return res.status(200).json({ success: true, users: enrichedUsers });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || "Server Error" });
  }
};

// Create New User
export const addUser = async (req, res) => {
  try {
    const payload = req.body || {};
    const name = String(payload.name ?? payload.fullName ?? "").trim();
    const employeeId = String(payload.employeeId ?? "").trim();
    const username = String(payload.username ?? payload.userName ?? employeeId).trim();
    const email = String(payload.email ?? "").trim();
    const password = String(payload.password ?? "");
    const rawRole = String(payload.role ?? "employee").trim();
    const department = payload.department || null;
    const loginEnabled = payload.loginEnabled !== false;
    const mustChangePassword = payload.mustChangePassword === true;

    const roleMap = {
      admin: "admin",
      employee: "employee",
      hr: "hr_officer",
      hr_officer: "hr_officer",
      "hr officer": "hr_officer",
      academic: "academic_officer",
      academic_officer: "academic_officer",
      "academic officer": "academic_officer",
      sport: "sport_officer",
      sport_officer: "sport_officer",
      "sport officer": "sport_officer",
      research_community_engagement_officer: "research_community_engagement_officer",
      "research community engagement officer": "research_community_engagement_officer",
      "research and community engagement directorate": "research_community_engagement_officer",
      finance: "finance_officer",
      finance_officer: "finance_officer",
      "finance officer": "finance_officer",
      property: "property_officer",
      property_officer: "property_officer",
      "property officer": "property_officer",
      ict: "ict_officer",
      ict_officer: "ict_officer",
      "ict officer": "ict_officer",
      library: "library_officer",
      library_officer: "library_officer",
      "library officer": "library_officer",
      depthead: "Department Head",
      departmenthead: "Department Head",
      "department-head": "Department Head",
      dept_head: "Department Head",
      department_head: "Department Head",
      "department head": "Department Head",
      head: "Department Head",
    };

    const normalizedRole = (roleMap[rawRole.toLowerCase()] || rawRole.toLowerCase() || "employee").trim();
    const isEmployee = normalizedRole === "employee";

    if (!name || !username || !email || !password) {
      return res.status(400).json({ success: false, error: "Name, username, email, and password are required." });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, error: "A valid email is required." });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, error: "Password must be at least 6 characters long." });
    }

    const employee = employeeId ? await Employee.findOne({ employeeId }).populate("userId") : null;
    const existingEmployeeUser = employee?.userId;
    const existingUser = existingEmployeeUser || await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      if (!employee || String(existingUser._id) !== String(existingEmployeeUser?._id)) {
        return res.status(400).json({ success: false, error: "Email or username is already registered" });
      }

      let departmentRecord = null;
      if (department) {
        departmentRecord = await Department.findById(department);
        if (!departmentRecord) {
          return res.status(404).json({ success: false, error: "Department not found." });
        }
      } else if (isEmployee && !employee.department) {
        return res.status(400).json({
          success: false,
          error: "Assign this employee to a department before activating the account.",
        });
      }

      existingUser.name = name;
      existingUser.email = email;
      existingUser.username = username;
      existingUser.password = await bcrypt.hash(password, 10);
      existingUser.role = normalizedRole;
      existingUser.status = normalizedRole === "employee" ? (loginEnabled ? "ACTIVE" : "INACTIVE") : (payload.status || "ACTIVE");
      existingUser.permissions = [];
      existingUser.loginEnabled = loginEnabled;
      existingUser.mustChangePassword = mustChangePassword;
      if (departmentRecord) {
        existingUser.department = departmentRecord._id;
        employee.department = departmentRecord._id;
        await employee.save();
      }
      await existingUser.save();
      const userResponse = existingUser.toObject();
      delete userResponse.password;
      return res.status(200).json({ success: true, message: "Employee account activated successfully", user: userResponse });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      name,
      employeeId,
      username,
      email,
      password: hashedPassword,
      role: normalizedRole,
      status: normalizedRole === "employee" ? (loginEnabled ? "ACTIVE" : "INACTIVE") : (payload.status || "ACTIVE"),
      department,
      phone: String(payload.phone ?? "").trim(),
      dateOfBirth: payload.dateOfBirth || null,
      gender: String(payload.gender ?? "").trim(),
      address: String(payload.address ?? "").trim(),
      permissions: [],
      loginEnabled,
      mustChangePassword,
      profileImage: payload.profileImage || null,
    });

    await newUser.save();

    const userResponse = newUser.toObject();
    delete userResponse.password;

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      user: userResponse,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || "Server Error" });
  }
};

// Get Single User by ID
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select("-password").populate("department", "dep_name dep_code");

    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    const [enrichedUser] = await enrichUsersWithDepartments([user]);
    return res.status(200).json({ success: true, user: enrichedUser });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || "Server Error" });
  }
};

// Update User (Name, Role, and/or Reset Password)
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, password, status } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    if (name) user.name = name;
    if (role) user.role = role;
    if (status && ["ACTIVE", "INACTIVE", "Active", "Inactive"].includes(status)) {
      if (status === "ACTIVE" || status === "Active") {
        if (!user.role) {
          return res.status(400).json({ success: false, error: "Assign a role before activating the account." });
        }
        if (!(await hasConfiguredPermissions(user))) {
          return res.status(400).json({ success: false, error: "Configure permissions before activating the account." });
        }
        user.status = "ACTIVE";
      } else {
        if (String(user._id) === String(req.user?._id)) {
          return res.status(400).json({ success: false, error: "You cannot deactivate your own account." });
        }
        user.status = "INACTIVE";
      }
    }
    if (password && password.trim() !== "") {
      user.password = await bcrypt.hash(password, 10);
    }

    await user.save();

    return res.status(200).json({ success: true, message: "User updated successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || "Server Error" });
  }
};

// Delete User
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    await Employee.deleteMany({ userId: user._id });
    const { deletedCount } = await User.deleteOne({ _id: user._id });
    if (!deletedCount) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    return res.status(200).json({ success: true, message: "User deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || "Server Error" });
  }
};