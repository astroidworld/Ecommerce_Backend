const mongoose = require("mongoose");

const otpSchema = new mongoose.Schema(
  {
    target: { type: String, required: true, index: true },
    code: { type: String, required: true },
    type: { type: String, enum: ["email", "phone"], required: true },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Otp", otpSchema);
