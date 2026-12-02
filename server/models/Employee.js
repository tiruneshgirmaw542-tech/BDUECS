import mongoose from "mongoose";
import { Schema } from "mongoose";

const employeeSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  employeeId: { type: String, required: true, unique: true },
  phone: { type: String, default: "" },
  country: { type: String, default: "Ethiopia" },
  region: { type: String, default: "" },
  city: { type: String, default: "" },
  subCity: { type: String, default: "" },
  woreda: { type: String, default: "" },
  kebele: { type: String, default: "" },
  houseNumber: { type: String, default: "" },
  streetAddress: { type: String, default: "" },
  dob: { type: Date },
  gender: { type: String },
  maritalStatus: { type: String },
  designation: { type: String },
  position: { type: String },
  campus: { type: String, default: "" },
  employmentType: { type: String, default: "" },
  hireDate: { type: Date, default: null },
  department: { type: Schema.Types.ObjectId, ref: "Department", required: true },
  supervisor: { type: Schema.Types.ObjectId, ref: "Employee", default: null }, // ሱፐርቫይዘር ለመመዝገብ
  salary: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const Employee = mongoose.model("Employee", employeeSchema);
export default Employee;