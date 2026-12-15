import User from "./models/User.js";
import RolePermission from "./models/RolePermission.js";
import bcrypt from "bcrypt";
import Employee from "./models/Employee.js";
import Department from "./models/Department.js";
import Clearance from "./models/Clearance.js";

const normalizedRoleKey = (role) => String(role || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
const hasEnabledPermissions = (permissions) => {
    const permissionEntries = permissions instanceof Map
        ? Object.fromEntries(permissions)
        : permissions || {};
    return Object.values(permissionEntries).some((modulePermissions) =>
        Object.values(modulePermissions || {}).some(Boolean)
    );
};

export const seedDefaultAdmin = async () => {
    try {
        const existingAdmin = await User.findOne({ email: "admin@bdu.edu.et" });
        if (!existingAdmin) {
            const hashpassword = await bcrypt.hash("admin123", 10);
            const newUser = new User({
                name: "Admin",
                email: "admin@bdu.edu.et",
                username: "admin",
                password: hashpassword,
                role: "admin",
                status: "ACTIVE",
                permissions: ["*"]
            });
            await newUser.save();
            console.log("✅ Admin user created");
        }
    } catch (error) {
        console.error("Error creating admin user:", error);
    }
};

export const seedDefaultHR = async () => {
    try {
        const email = "hr@gmail.com";
        const username = "yihun";
        const existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (!existingUser) {
            const password = await bcrypt.hash("ChangeMe123!", 10);
            await User.create({
                name: "Tirunesh Girmaw",
                employeeId: "hro1",
                email,
                username,
                password,
                role: "hr_officer",
                department:"Human Resources",
                phone: "+251911234567",
                dateOfBirth: new Date("1993-08-15T00:00:00.000Z"),
                gender: "Female",
                address: "Bahir Dar, Ethiopia",
                status: "ACTIVE",
                permissions: [],
                loginEnabled: true,
                mustChangePassword: true,
            });
            console.log("✅ Default HR user created");
        } else {
            const hrDepartment = await Department.findOne({ dep_code: "hr01" }).select("_id");
            await User.updateOne(
                { _id: existingUser._id },
                { $set: { 
                    name: existingUser.name === "HR Officer" ? "Tirunesh Girmaw" : existingUser.name,
                    employeeId: existingUser.employeeId || "hro1",
                    email,
                    username,
                    role: "hr_officer",
                    status: "ACTIVE",
                    department: hrDepartment?._id || existingUser.department,
                    phone: existingUser.phone || "+251911234567",
                    dateOfBirth: existingUser.dateOfBirth || new Date("1993-08-15T00:00:00.000Z"),
                    gender: existingUser.gender || "Female",
                    address: existingUser.address || "Bahir Dar, Ethiopia",
                    loginEnabled: true,
                    mustChangePassword: true,
                } }
            );
            if (hrDepartment) {
                await Department.updateOne({ _id: hrDepartment._id }, { $set: { dep_head: existingUser._id } });
            }
        }
    } catch (error) {
        console.error("Error creating default HR user:", error);
    }
};

export const seedDefaultDeptHead = async () => {
    try {
        const email = "depthead@bdu.edu.et";
        const username = "depthead";
        const passwordHash = await bcrypt.hash("depthead123456", 10);

        let csDepartment = await Department.findOne({
            $or: [{ dep_code: "CS" }, { dep_name: "Computer Science" }]
        });

        if (!csDepartment) {
            csDepartment = await Department.create({
                dep_name: "Computer Science",
                dep_code: "CS",
                description: "Computer Science department",
                email: "computer-science@bdu.edu.et",
                status: "Active",
            });
        }

        const existingUser = await User.findOne({
            $or: [{ email }, { username }, { email: "alemu@gmail.com" }]
        });

        if (!existingUser) {
            const newUser = await User.create({
                name: "Department Head",
                employeeId: "dh01",
                email,
                username,
                password: passwordHash,
                role: "dept_head",
                department: csDepartment._id,
                phone: "+251911987654",
                dateOfBirth: new Date("1985-05-15T00:00:00.000Z"),
                gender: "Male",
                address: "Bahir Dar, Ethiopia",
                status: "ACTIVE",
                permissions: [],
                loginEnabled: true,
                mustChangePassword: false,
            });

            await Department.updateOne(
                { _id: csDepartment._id },
                { $set: { dep_head: newUser._id, head: newUser.name } }
            );
            console.log("✅ Default Department Head user created");
        } else {
            await User.updateOne(
                { _id: existingUser._id },
                {
                    $set: {
                        name: existingUser.name === "alemu" ? "Department Head" : existingUser.name,
                        employeeId: existingUser.employeeId || "dh01",
                        email,
                        username,
                        password: passwordHash,
                        role: "dept_head",
                        status: "ACTIVE",
                        department: csDepartment._id,
                        phone: existingUser.phone || "+251911987654",
                        loginEnabled: true,
                        mustChangePassword: false,
                    }
                }
            );

            await Department.updateOne(
                { _id: csDepartment._id },
                { $set: { dep_head: existingUser._id, head: existingUser.name === "alemu" ? "Department Head" : existingUser.name } }
            );
            console.log("✅ Default Department Head user ensured as depthead@bdu.edu.et");
        }
    } catch (error) {
        console.error("Error creating default Department Head user:", error);
    }
};

export const seedDefaultRoles = async () => {
    try {
        const defaultRoles = ["employee", "admin", "hr_officer", "academic_officer", "finance_officer", "property_officer", "ict_officer", "library_officer", "dept_head", "sport_officer", "research_community_engagement_officer"];
        const libraryPermissions = {
            Dashboard: { view: true },
            "Clearance Requests": { view: true, edit: true, approve: true, reject: true },
            "Library Materials": { view: true, create: true, edit: true, delete: true },
            "Clearance History": { view: true },
            Reports: { view: true, create: true },
            Notifications: { view: true },
            "My Profile": { view: true, edit: true },
        };
        const deptHeadPermissions = {
            Dashboard: { view: true },
            "Clearance Requests": { view: true, edit: true, approve: true, reject: true },
            Employees: { view: true },
            Reports: { view: true, create: true },
            Notifications: { view: true },
            "My Profile": { view: true, edit: true },
        };
        const ictPermissions = {
            Dashboard: { view: true },
            "Clearance Requests": { view: true, edit: true, approve: true, reject: true },
            "ICT Assets": { view: true, create: true, edit: true, delete: true },
            Reports: { view: true, create: true },
            Notifications: { view: true },
            "My Profile": { view: true, edit: true },
        };
        const hrPermissions = {
            Dashboard: { view: true },
            Employees: { view: true, create: true, edit: true, delete: true },
            "Clearance Requests": { view: true, approve: true, reject: true },
            Reports: { view: true, create: true, export: true },
            Notifications: { view: true },
            "My Profile": { view: true, edit: true },
        };
        const employeePermissions = {
            Dashboard: { view: true },
            "Clearance Requests": { view: true, create: true },
            Certificates: { view: true },
            Notifications: { view: true },
            "My Profile": { view: true, edit: true },
        };
        const sportOfficerPermissions = {
            Dashboard: { view: true },
            Sports: { view: true, create: true, edit: true, delete: true },
            "Clearance Requests": { view: true, approve: true, reject: true },
            Reports: { view: true, create: true, export: true },
            Notifications: { view: true },
            "My Profile": { view: true, edit: true },
        };
        const researchOfficerPermissions = {
            Dashboard: { view: true },
            "Clearance Requests": { view: true, approve: true, reject: true },
            "Research Projects": { view: true, create: true, edit: true, delete: true },
            "Community Engagement": { view: true, create: true, edit: true, delete: true },
            "Research Publications": { view: true, create: true, edit: true, delete: true },
            Partnerships: { view: true, create: true, edit: true, delete: true },
            "Research Equipment": { view: true, create: true, edit: true, delete: true },
            Reports: { view: true, create: true, export: true },
            "Clearance History": { view: true },
            Notifications: { view: true },
            "My Profile": { view: true, edit: true },
        };
        const financeOfficerPermissions = {
            Dashboard: { view: true },
            "Clearance Requests": { view: true, edit: true, approve: true, reject: true },
            Employees: { view: true },
            "Finance Records": { view: true, create: true, edit: true },
            "Finance Requests": { view: true, edit: true, approve: true, reject: true },
            "Clearance History": { view: true },
            Reports: { view: true, create: true, export: true },
            Notifications: { view: true },
            "My Profile": { view: true, edit: true },
        };
        const permissionsByRole = {
            employee: employeePermissions,
            hr_officer: hrPermissions,
            finance_officer: financeOfficerPermissions,
            library_officer: libraryPermissions,
            dept_head: deptHeadPermissions,
            ict_officer: ictPermissions,
            sport_officer: sportOfficerPermissions,
            research_community_engagement_officer: researchOfficerPermissions,
        };
        
        for (const roleName of defaultRoles) {
            let existingRole = await RolePermission.findOne({ roleName });
            if (!existingRole && roleName === "finance_officer") {
                const existingRoles = await RolePermission.find();
                existingRole = existingRoles.find((role) =>
                    normalizedRoleKey(role.roleName) === normalizedRoleKey(roleName)
                ) || null;
            }
            if (!existingRole) {
                const newRole = new RolePermission({
                    roleName,
                    permissions: permissionsByRole[roleName] || {}
                });
                await newRole.save();
            } else if (permissionsByRole[roleName]) {
                const hasPermissions = hasEnabledPermissions(existingRole.permissions);
                if (!hasPermissions || roleName === "employee") {
                    existingRole.permissions = permissionsByRole[roleName];
                    await existingRole.save();
                }
            }
        }
        console.log("✅ Default roles seeded");
    } catch (error) {
        console.error("Error seeding roles:", error);
    }
};

export const seedDefaultUsers = async () => {
    try {
        await seedDefaultAdmin();
        await seedDefaultHR();
        await seedDefaultDeptHead();
        await seedDefaultRoles();
    } catch (error) {
        console.error("Error seeding default users:", error);
    }
};

export const seedDefaultDepartments = async () => {
    try {
        const defaultDepartments = [
            {
                dep_name: "Computer Science",
                dep_code: "CS",
                description: "Computer Science department",
                email: "computer-science@bdu.edu.et",
                status: "Active",
            },
            {
                dep_name: "Information and Communication Technology",
                dep_code: "ICT",
                description: "Information and communication technology department",
                email: "ict@bdu.edu.et",
                status: "Active",
            },
            {
                dep_name: "Library",
                dep_code: "LIB",
                description: "Library services department",
                email: "library@bdu.edu.et",
                status: "Active",
            },
        ];

        for (const department of defaultDepartments) {
            const existingDepartment = await Department.findOne({
                $or: [{ dep_code: department.dep_code }, { dep_name: department.dep_name }],
            });

            if (!existingDepartment) {
                await Department.create({ ...department });
                continue;
            }

            const shouldUpdate = !existingDepartment.email || !existingDepartment.dep_code || !existingDepartment.status;
            if (shouldUpdate) {
                await Department.updateOne(
                    { _id: existingDepartment._id },
                    {
                        $set: {
                            dep_code: existingDepartment.dep_code || department.dep_code,
                            email: existingDepartment.email || department.email,
                            status: existingDepartment.status || department.status,
                            description: existingDepartment.description || department.description,
                        },
                    }
                );
            }
        }
    } catch (error) {
        console.error("Error seeding default departments:", error);
    }
};

export const seedTestData = async () => {
    try {
        // Create test department
        let dept = await Department.findOne({ dep_name: "Computer Science" });
        if (!dept) {
            dept = await Department.create({
                dep_name: "Computer Science",
                head: "Department Head",
                phone: "+251-1-2345678",
                location: "Building A, Room 301"
            });
            console.log("✅ Computer Science department created");
        }

        // Create test employees with proper User relationships
        const testEmployees = [
            { name: "Tirunesh Girmaw", email: "tirunesh@bdu.edu.et", empId: "1601217" },
            
        ];

        const createdEmployees = [];
        for (const empData of testEmployees) {
            let user = await User.findOne({ email: empData.email });
            if (!user) {
                const hashpassword = await bcrypt.hash("password123", 10);
                user = await User.create({
                    name: empData.name,
                    email: empData.email,
                    username: empData.email.split("@")[0],
                    password: hashpassword,
                    role: "employee",
                    phone: "+251912345678",
                    dateOfBirth: new Date("1995-01-20T00:00:00.000Z"),
                    gender: "Female",
                    address: "Bahir Dar, Ethiopia"
                });
            }

            let employee = await Employee.findOne({ employeeId: empData.empId });
            if (!employee) {
                employee = await Employee.create({
                    employeeId: empData.empId,
                    userId: user._id,
                    department: dept._id,
                    phone: user.phone || "+251912345678",
                    dob: user.dateOfBirth || new Date("1995-01-20T00:00:00.000Z"),
                    gender: user.gender || "Female",
                    position: "Academic Staff",
                    designation: "Lecturer",
                    salary: 45000
                });
                createdEmployees.push(employee);
            }
        }

        // Create test clearance requests
        for (const employee of createdEmployees) {
            const existingClearance = await Clearance.findOne({ employeeId: employee._id });
            if (!existingClearance) {
                await Clearance.create({
                    employeeId: employee._id,
                    departmentId: dept._id,
                    reason: "Academic clearance request",
                    status: "Pending Dept Head Approval",
                    approvals: {
                        academic: { status: "Pending", isRequired: true }
                    }
                });
            }
        }

        console.log("✅ Test data seeded successfully");
    } catch (error) {
        console.error("Error seeding test data:", error);
    }
};