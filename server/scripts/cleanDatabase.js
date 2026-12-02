import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import connectToDatabase from '../db/db.js';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import Clearance from '../models/Clearance.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

/**
 * Cleanup Database Script
 * Removes test/mock data while preserving essential system records
 * 
 * Test data to remove:
 * - Test employees: Abebe Kebede, Almaz Desta, Tadele Abebe
 * - Their corresponding users
 * - Their clearance requests
 * 
 * Preserved:
 * - Default users (admin, hr, academic, library, finance, property, ict, depthead, employee)
 * - Department heads and their records
 * - Real clearance requests submitted by actual users
 */

const cleanTestData = async () => {
  try {
    console.log('🧹 Starting database cleanup...\n');

    // Test email addresses to remove
    const testEmails = [
      'abebe@bdu.edu.et',      // Abebe Kebede
      'almaz@bdu.edu.et',      // Almaz Desta
      'tadele@bdu.edu.et',     // Tadele Abebe
    ];

    let removedUsers = 0;
    let removedEmployees = 0;
    let removedClearances = 0;

    // Step 1: Remove test employees and their clearances
    for (const email of testEmails) {
      console.log(`Processing: ${email}`);

      // Find the user
      const user = await User.findOne({ email });
      if (!user) {
        console.log(`  ℹ️ User not found: ${email}`);
        continue;
      }

      // Find and remove associated employee record
      const employee = await Employee.findOne({ userId: user._id });
      if (employee) {
        // Remove clearance requests for this employee
        const clearances = await Clearance.find({ employeeId: employee._id });
        if (clearances.length > 0) {
          await Clearance.deleteMany({ employeeId: employee._id });
          removedClearances += clearances.length;
          console.log(`  ✅ Removed ${clearances.length} clearance request(s)`);
        }

        // Remove the employee record
        await Employee.deleteOne({ _id: employee._id });
        removedEmployees += 1;
        console.log(`  ✅ Removed employee record`);
      }

      // Remove the user record
      await User.deleteOne({ _id: user._id });
      removedUsers += 1;
      console.log(`  ✅ Removed user: ${email}\n`);
    }

    // Summary
    console.log('\n📊 Cleanup Summary:');
    console.log(`  • Users removed: ${removedUsers}`);
    console.log(`  • Employee records removed: ${removedEmployees}`);
    console.log(`  • Clearance requests removed: ${removedClearances}`);
    console.log('\n✅ Database cleanup completed successfully!');
    console.log('\n⚠️  Preserved:');
    console.log('  • All default system users (admin, hr, academic, etc.)');
    console.log('  • Department head records');
    console.log('  • All real clearance requests and departments');

    return {
      success: true,
      summary: {
        usersRemoved: removedUsers,
        employeesRemoved: removedEmployees,
        clearancesRemoved: removedClearances,
      },
    };
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    throw error;
  }
};

// Run cleanup if this script is executed directly
const main = async () => {
  try {
    console.log('🔌 Connecting to MongoDB...\n');
    await connectToDatabase();
    console.log('✅ Connected to MongoDB\n');

    await cleanTestData();

    console.log('\n🔌 Disconnecting from database...');
    process.exit(0);
  } catch (error) {
    console.error('❌ Cleanup failed:', error);
    process.exit(1);
  }
};

const clearAllClearanceRecords = async () => {
  try {
    await connectToDatabase();
    const result = await Clearance.deleteMany({});
    console.log(`🧹 Deleted ${result.deletedCount} clearance document(s).`);
    return result;
  } catch (error) {
    console.error('❌ Could not clear Clearance collection:', error.message);
    throw error;
  }
};

// Export for use as a module
export { cleanTestData, clearAllClearanceRecords };

// Run if executed as main script
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const shouldClearAll = process.argv.includes('--clear-clearances');
  if (shouldClearAll) {
    clearAllClearanceRecords()
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  } else {
    main();
  }
}
