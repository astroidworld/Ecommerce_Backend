const mongoose = require("mongoose");

const sellerSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    middleName: { type: String, trim: true },
    lastName: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    countryCode: { type: String, required: true, trim: true },
    phoneNumber: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    verified: { type: Boolean, default: false },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String },
    twoFactorTempSecret: { type: String },
    isBusinessRegistered: { type: Boolean, required: true },
    gstNumber: { type: String, trim: true },
    panNumber: { type: String, trim: true },
    acceptedTerms: { type: Boolean, required: true },
    profilePhoto: { type: String },
    panCardDoc: { type: String },
    gstCertificateDoc: { type: String },
    adharCardDoc: { type: String },
    verificationStatus: {
      type: String,
      enum: ["not_started", "pending", "approved", "rejected"],
      default: "not_started",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Seller", sellerSchema);
