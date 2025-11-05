import mongoose from "mongoose";
const DocSchema = new mongoose.Schema({
  kind: String, 
  url: String,  
}, {_id:false});

const AppointmentSchema = new mongoose.Schema({
  center: String,
  date: String,  
  time: String,  
}, {_id:false});

const ApplicationSchema = new mongoose.Schema({
  user: { type: mongoose.Types.ObjectId, ref: "User", index: true },
  ref: { type: String, index: true },
  email: String,
  mobile: String,
  fullName: String,
  nic: String,
  dob: String,
  address: String,
  city: String,
  postalCode: String,

  passportType: String,   // "Ordinary", "Diplomatic"…
  urgency: String,        // "one day", "normal"
  deliveryMode: String,   // "pickup", "post"
  pickupCenter: String,

  notes: String,
  appointment: AppointmentSchema,

  docs: [DocSchema],
  status: { type: String, default: "submitted", enum: ["draft","submitted","under review","printing","ready","rejected"] }
}, { timestamps: true });

export default mongoose.model("Application", ApplicationSchema);
