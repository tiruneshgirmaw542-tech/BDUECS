import mongoose from "mongoose";
import { Schema } from "mongoose";

const libraryClearanceSchema = new Schema(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    requestDate: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
    unreturnedBooksCount: { type: Number, default: 0 },
    totalUnpaidFine: { type: Number, default: 0 },
    remarks: { type: String },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

const LibraryClearance = mongoose.model("LibraryClearance", libraryClearanceSchema);
export default LibraryClearance;