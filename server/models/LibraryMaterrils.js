import mongoose from "mongoose";
import { Schema } from "mongoose";

const libraryAssetSchema = new Schema(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: "Employee", required: false },
    materialName: { type: String, required: true, trim: true },
    department: {
      type: String,
      required: true,
      trim: true,
    },
    materialType: {
      type: String,
      required: true,
      trim: true,
      enum: ["Asset / Device", "Equipment", "Network Equipment", "Furniture", "Accessory", "Consumable", "Stationery", "Book / Reference"],
    },
    code: { type: String, required: true, trim: true, unique: true },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    availableQty: {
      type: Number,
      required: true,
      min: 0,
      default: 1,
    },
    assignedQty: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    condition: {
      type: String,
      required: true,
      trim: true,
      enum: ["New", "Good", "Fair", "Damaged"],
      default: "New",
    },
    location: { type: String, trim: true, default: "" },
    bookTitle: { type: String, trim: true },
    bookAccessionNo: { type: String, trim: true },
    issueDate: { type: Date },
    dueDate: { type: Date },
    returnDate: { type: Date },
    status: {
      type: String,
      enum: ["Available", "Assigned", "Partially Available", "Unavailable", "Damaged", "Lost", "Returned"],
      default: "Available",
    },
    fineAmount: { type: Number, default: 0 },
    isFinePaid: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const LibraryAsset = mongoose.model("LibraryAsset", libraryAssetSchema);
export default LibraryAsset;