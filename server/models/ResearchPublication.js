import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    path: { type: String, default: "" },
    originalName: { type: String, default: "" },
    mimeType: { type: String, default: "" },
  },
  { _id: false }
);

const researchPublicationSchema = new mongoose.Schema(
  {
    publicationId: { type: String, unique: true, index: true },
    publicationTitle: { type: String, required: true, trim: true, maxlength: 300 },
    authors: { type: [String], required: true, validate: [(authors) => authors.length > 0, "At least one author is required."] },
    department: { type: String, required: true, trim: true, maxlength: 160 },
    journalName: { type: String, required: true, trim: true, maxlength: 200 },
    publicationType: {
      type: String,
      required: true,
      enum: ["Journal Article", "Conference Paper", "Book", "Book Chapter", "Thesis", "Other"],
    },
    doi: { type: String, default: "", trim: true, maxlength: 200 },
    issn: { type: String, default: "", trim: true, maxlength: 30 },
    publicationDate: { type: Date, required: true },
    researchProject: { type: String, default: "", trim: true, maxlength: 200 },
    documentAttachment: { type: attachmentSchema, default: () => ({}) },
    verificationStatus: {
      type: String,
      enum: ["Pending Verification", "Verified", "Returned", "Rejected"],
      default: "Pending Verification",
    },
    verificationNotes: { type: String, default: "", maxlength: 2000 },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    verifiedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

researchPublicationSchema.pre("validate", function assignPublicationId() {
  if (!this.publicationId && this._id) {
    this.publicationId = `PUB-${new Date().getFullYear()}-${this._id.toString().slice(-8).toUpperCase()}`;
  }
});

export default mongoose.model("ResearchPublication", researchPublicationSchema);
