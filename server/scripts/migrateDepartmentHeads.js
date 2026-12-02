import mongoose from 'mongoose';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Employee from '../models/Employee.js';
import dotenv from 'dotenv';

dotenv.config();

const migrateDepartmentHeads = async () => {
  try {
    console.log('🔄 Starting Department Head Migration...\n');

    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/bduecs');
    console.log('✅ Connected to database\n');

    // Get all departments
    const departments = await Department.find().lean();
    console.log(`📊 Found ${departments.length} departments\n`);

    let migratedCount = 0;
    let errorCount = 0;

    for (const dept of departments) {
      try {
        if (!dept.dep_head) {
          console.log(`⏭️  ${dept.dep_name}: No head assigned (skipping)`);
          continue;
        }

        // Check if dep_head is already a User ID (new format)
        if (mongoose.isValidObjectId(dept.dep_head)) {
          const user = await User.findById(dept.dep_head).lean();
          if (user) {
            console.log(`✅ ${dept.dep_name}: Already migrated (head: ${user.name})`);
            
            // Ensure User has department field set
            if (!user.department || String(user.department) !== String(dept._id)) {
              await User.updateOne(
                { _id: dept.dep_head },
                { department: dept._id }
              );
              console.log(`   └─ Updated User.department to ${dept._id}`);
            }
            migratedCount++;
            continue;
          }
        }

        // If here, dep_head is an Employee ID (old format) - needs migration
        const employee = await Employee.findById(dept.dep_head).lean();
        if (!employee) {
          console.log(`❌ ${dept.dep_name}: Employee head not found (${dept.dep_head})`);
          errorCount++;
          continue;
        }

        // Get the User associated with this Employee
        const user = await User.findById(employee.userId).lean();
        if (!user) {
          console.log(`❌ ${dept.dep_name}: No User found for employee ${employee.employeeId}`);
          errorCount++;
          continue;
        }

        // Update Department to reference User instead of Employee
        await Department.updateOne(
          { _id: dept._id },
          { dep_head: user._id }
        );

        // Update User to have department field
        await User.updateOne(
          { _id: user._id },
          {
            department: dept._id,
            role: 'Department Head' // Ensure role is set
          }
        );

        console.log(`✅ ${dept.dep_name}:`);
        console.log(`   ├─ Migrated head: ${employee.employeeId} → ${user.name} (User)`);
        console.log(`   └─ Assigned User to Department: ${dept._id}`);

        migratedCount++;
      } catch (error) {
        console.log(`❌ ${dept.dep_name}: ${error.message}`);
        errorCount++;
      }
    }

    console.log(`\n${'='.repeat(60)}`);
    console.log(`📈 Migration Summary:`);
    console.log(`   ✅ Successfully migrated: ${migratedCount} departments`);
    console.log(`   ❌ Errors: ${errorCount} departments`);
    console.log(`${'='.repeat(60)}\n`);

    // Verification
    console.log('🔍 Verifying migration...\n');
    const verifiedDepts = await Department.find()
      .populate('dep_head', 'name email role department')
      .lean();

    let validCount = 0;
    for (const dept of verifiedDepts) {
      const head = dept.dep_head;
      if (head && head.role === 'Department Head' && String(head.department) === String(dept._id)) {
        console.log(`✅ ${dept.dep_name}: Valid (Head: ${head.name}, Dept assigned)`);
        validCount++;
      } else if (head) {
        console.log(`⚠️  ${dept.dep_name}: Head exists but role/dept may be incorrect`);
        console.log(`   └─ Role: ${head.role || 'NOT SET'}, Department: ${head.department || 'NOT SET'}`);
      } else {
        console.log(`⚠️  ${dept.dep_name}: No head assigned`);
      }
    }

    console.log(`\n✅ Verified: ${validCount}/${verifiedDepts.length} departments are correctly configured\n`);

    if (validCount === verifiedDepts.length) {
      console.log('🎉 Migration completed successfully!\n');
    } else {
      console.log('⚠️  Some departments need manual review\n');
    }

    process.exit(0);
  } catch (error) {
    console.error('💥 Migration failed:', error);
    process.exit(1);
  }
};

migrateDepartmentHeads();
