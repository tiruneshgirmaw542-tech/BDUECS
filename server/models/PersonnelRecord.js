import mongoose from "mongoose";

const personnelRecordSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    recordType: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      default: "Personnel Record",
      trim: true,
    },
    documentUrl: {
      type: String,
      required: true,
    },
    uploadDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

const PersonnelRecord = mongoose.model("PersonnelRecord", personnelRecordSchema);
export default PersonnelRecord;
