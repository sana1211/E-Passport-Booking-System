import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    applicationId: { type: mongoose.Schema.Types.ObjectId, ref: "Application", index: true },
    kind: String,      // NIC_FRONT, NIC_BACK, BC, PHOTO, K35A
    fileKey: String,   // local path or s3 key
    fileName: String,
    mimeType: String,
    size: Number,
  },
  { timestamps: true }
);

export default mongoose.model("Document", documentSchema);
