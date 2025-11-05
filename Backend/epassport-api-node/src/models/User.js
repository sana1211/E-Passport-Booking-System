import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const UserSchema = new mongoose.Schema(
  {
    // name parts from your form
    surname:     { type: String, trim: true },
    firstName:   { type: String, trim: true },
    middleName:  { type: String, trim: true },
    lastName:    { type: String, trim: true },

    nic:         { type: String, trim: true },
    dob:         { type: String, trim: true },       
    address:     { type: String, trim: true },
    city:        { type: String, trim: true },
    postalCode:  { type: String, trim: true },


    fullName:    { type: String, trim: true },

    email:       { type: String, required: true, unique: true, trim: true },
    password:    { type: String, required: true }
  },
  { timestamps: true }
);


UserSchema.pre("save", async function (next) {
 
  if (!this.fullName) {
    const parts = [this.firstName, this.middleName, this.lastName].filter(Boolean);
    this.fullName = parts.join(" ").trim() || this.surname || "";
  }

 
  if (this.isModified("password")) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
  next();
});

UserSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

export default mongoose.model("User", UserSchema);
