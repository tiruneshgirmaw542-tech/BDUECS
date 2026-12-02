import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    // ከ User Schema ጋር ማገናኛ (Authentication & Login Info)
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },

    // የሰራተኛው መለያ ቁጥር (ለምሳሌ፦ BDU-EMP-2024-1238)
    employeeId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    // የሚሰራበት ክፍል/ዲፓርትመንት (ለምሳሌ፦ Information Technology, HR, Finance)
    department: {
      type: String,
      required: true,
      trim: true
    },

    // የሰራተኛው የሥራ መደብ / የሥራ ድርሻ (ለምሳሌ፦ System Analyst, Lecturer)
    designation: {
      type: String,
      required: true,
      trim: true
    },

    // ስልክ ቁጥር
    phone: {
      type: String,
      default: ''
    },

    // መሠረታዊ ደመወዝ (Basic Salary)
    salary: {
      type: Number,
      required: true,
      min: 0
    },

    // የሥራ ሁኔታ (ለምሳሌ፦ Active, Resigned, Retired)
    status: {
      type: String,
      enum: ['Active', 'Resigned', 'Retired', 'Terminated'],
      default: 'Active'
    }
  },
  {
    timestamps: true // createdAt እና updatedAt ቀናትን በራሱ ይመዘግባል
  }
);

export default mongoose.model('Employee', employeeSchema);