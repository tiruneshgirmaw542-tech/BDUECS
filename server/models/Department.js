import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema({
  dep_name: { type: String, required: true },
  dep_code: { type: String, required: true, unique: true },
  description: { type: String },
  campus: { type: String, default: "" },
  dep_head: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  email: { type: String },
  phone: { type: String },
  location: { type: String },
  status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const Department = mongoose.model("Department", departmentSchema);
export default Department;