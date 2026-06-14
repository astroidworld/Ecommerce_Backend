const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { generateSecret, verify, generateURI } = require("otplib");
const qrcode = require("qrcode");
const Seller = require("../models/seller.model");
const otpService = require("./otp.service");
const { generateToken } = require("../utils/jwt.util");
const { uploadFromBuffer } = require("../config/cloudinary");

/**
 * Register a new seller using pre-verified email and phone tokens
 * @param {Object} data - Registration data fields including emailToken and phoneToken
 */
const registerSeller = async (data) => {
  const {
    firstName,
    middleName,
    lastName,
    country,
    countryCode,
    phoneNumber,
    email,
    password,
    emailToken,
    phoneToken,
    isBusinessRegistered,
    gstNumber,
    panNumber,
    acceptedTerms,
  } = data;

  // Validation
  if (
    !firstName ||
    !lastName ||
    !country ||
    !countryCode ||
    !phoneNumber ||
    !email ||
    !password ||
    !emailToken ||
    !phoneToken ||
    isBusinessRegistered === undefined ||
    acceptedTerms === undefined
  ) {
    throw new Error("Missing required fields");
  }

  // Terms Acceptance Validation
  if (acceptedTerms !== true) {
    throw new Error("You must accept the terms and policies to register");
  }

  // Business Fields and Format Validation
  const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

  let finalGst = undefined;
  let finalPan = undefined;

  if (isBusinessRegistered) {
    if (!gstNumber) {
      throw new Error("GST Number is required for registered businesses");
    }
    finalGst = gstNumber.toUpperCase().trim();
    if (!GST_REGEX.test(finalGst)) {
      throw new Error("Invalid GST Number format");
    }
  } else {
    if (!panNumber) {
      throw new Error("PAN Number is required for unregistered businesses");
    }
    finalPan = panNumber.toUpperCase().trim();
    if (!PAN_REGEX.test(finalPan)) {
      throw new Error("Invalid PAN Number format");
    }
  }

  // Verify Email Token
  try {
    const decodedEmail = jwt.verify(emailToken, process.env.JWT_SECRET);
    if (decodedEmail.purpose !== "email_verification" || decodedEmail.email !== email.toLowerCase()) {
      throw new Error("Invalid email verification token");
    }
  } catch (error) {
    throw new Error("Email verification token is invalid or expired");
  }

  // Verify Phone Token
  try {
    const decodedPhone = jwt.verify(phoneToken, process.env.JWT_SECRET);
    if (decodedPhone.purpose !== "phone_verification" || decodedPhone.phoneNumber !== phoneNumber) {
      throw new Error("Invalid phone verification token");
    }
  } catch (error) {
    throw new Error("Phone verification token is invalid or expired");
  }

  // Check unique constraints
  const existingEmail = await Seller.findOne({ email });
  if (existingEmail) {
    throw new Error("Email already registered");
  }

  const existingPhone = await Seller.findOne({ phoneNumber });
  if (existingPhone) {
    throw new Error("Phone number already registered");
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create Seller
  const seller = await Seller.create({
    firstName,
    middleName,
    lastName,
    country,
    countryCode,
    phoneNumber,
    email,
    password: hashedPassword,
    isEmailVerified: true,
    isPhoneVerified: true,
    verified: false, // will be true when documents are verified later
    isBusinessRegistered,
    gstNumber: finalGst,
    panNumber: finalPan,
    acceptedTerms,
  });

  // Clear password from returned object
  seller.password = undefined;

  // Generate session token
  const token = generateToken({
    id: seller._id,
    email: seller.email,
    role: "seller",
  });

  return { seller, token };
};

/**
 * Verify seller's email address and return verification token
 * @param {string} email - Seller email
 * @param {string} code - OTP code
 */
const verifyEmailOTP = async (email, code) => {
  if (!email || !code) {
    throw new Error("Email and OTP code are required");
  }

  const isVerified = await otpService.verifyOTP(email, code, "email");
  if (!isVerified) {
    throw new Error("Invalid or expired email verification code");
  }

  // Generate short-lived email verification token (valid for 15 minutes)
  const emailToken = jwt.sign(
    { email: email.toLowerCase(), purpose: "email_verification" },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );

  return emailToken;
};

/**
 * Verify seller's phone number and return verification token
 * @param {string} phoneNumber - Seller phone number
 * @param {string} code - OTP code
 */
const verifyPhoneOTP = async (phoneNumber, code) => {
  if (!phoneNumber || !code) {
    throw new Error("Phone number and OTP code are required");
  }

  const isVerified = await otpService.verifyOTP(phoneNumber, code, "phone");
  if (!isVerified) {
    throw new Error("Invalid or expired phone verification code");
  }

  // Generate short-lived phone verification token (valid for 15 minutes)
  const phoneToken = jwt.sign(
    { phoneNumber, purpose: "phone_verification" },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );

  return phoneToken;
};

/**
 * Login seller using email or phone (initiates 2FA flow)
 * @param {string} emailOrPhone - Login identifier (email or phone number)
 * @param {string} password - Input password
 */
const loginSeller = async (emailOrPhone, password) => {
  if (!emailOrPhone || !password) {
    throw new Error("Email/Phone and password are required");
  }

  // Find seller matching email or phone
  const seller = await Seller.findOne({
    $or: [{ email: emailOrPhone }, { phoneNumber: emailOrPhone }],
  }).select("+password");

  if (!seller) {
    throw new Error("Invalid credentials");
  }

  // Compare passwords
  const isMatch = await bcrypt.compare(password, seller.password);
  if (!isMatch) {
    throw new Error("Invalid credentials");
  }

  // Ensure contact verifications are complete
  if (!seller.isEmailVerified || !seller.isPhoneVerified) {
    throw new Error("Please verify your email and phone number first");
  }

  // Generate a SHORT-LIVED temporary 2FA token (valid for 15 mins)
  const tempToken = jwt.sign(
    { id: seller._id, email: seller.email, purpose: "2fa_pending" },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );

  return {
    twoFactorSetupRequired: !seller.twoFactorEnabled,
    twoFactorVerifyRequired: seller.twoFactorEnabled,
    tempToken,
  };
};

/**
 * Initiate 2FA setup by generating a TOTP secret and converting the key URI to a QR Code
 * @param {string} sellerId
 * @returns {Promise<Object>} Base64 QR Code and raw secret text
 */
const setup2FA = async (sellerId) => {
  const seller = await Seller.findById(sellerId);
  if (!seller) {
    throw new Error("Seller not found");
  }

  // Generate secret
  const secret = generateSecret();
  
  // Store it temporarily
  seller.twoFactorTempSecret = secret;
  await seller.save();

  // Create key URI
  const otpauthUrl = generateURI({
    secret,
    label: seller.email,
    issuer: "Ecommerce Seller Portal",
  });

  // Convert key URI to Base64 QR code image
  const qrCodeUrl = await qrcode.toDataURL(otpauthUrl);

  return { qrCodeUrl, secret };
};

/**
 * Verify 2FA code for the first-time setup and activate 2FA
 * @param {string} sellerId
 * @param {string} code
 * @returns {Promise<Object>} Created seller and full session JWT token
 */
const verify2FASetup = async (sellerId, code) => {
  const seller = await Seller.findById(sellerId);
  if (!seller || !seller.twoFactorTempSecret) {
    throw new Error("2FA setup not initiated");
  }

  // Verify TOTP code
  const check = await verify({
    token: code,
    secret: seller.twoFactorTempSecret,
  });

  if (!check || !check.valid) {
    throw new Error("Invalid verification code");
  }

  // Commit changes
  seller.twoFactorSecret = seller.twoFactorTempSecret;
  seller.twoFactorTempSecret = undefined;
  seller.twoFactorEnabled = true;
  await seller.save();

  // Generate full session token
  const token = generateToken({ id: seller._id, email: seller.email, role: "seller" });

  return { seller, token };
};

/**
 * Verify 2FA code during login for active 2FA accounts
 * @param {string} sellerId
 * @param {string} code
 * @returns {Promise<Object>} Created seller and full session JWT token
 */
const verify2FA = async (sellerId, code) => {
  const seller = await Seller.findById(sellerId);
  if (!seller || !seller.twoFactorSecret) {
    throw new Error("2FA not configured for this account");
  }

  // Verify TOTP code
  const check = await verify({
    token: code,
    secret: seller.twoFactorSecret,
  });

  if (!check || !check.valid) {
    throw new Error("Invalid verification code");
  }

  // Generate full session token
  const token = generateToken({ id: seller._id, email: seller.email, role: "seller" });

  return { seller, token };
};

/**
 * Send OTP to the seller's email address (if not already registered)
 * @param {string} email
 */
const sendEmailOTP = async (email) => {
  if (!email) throw new Error("Email is required");
  const existingSeller = await Seller.findOne({ email });
  if (existingSeller) {
    throw new Error("Email already registered");
  }
  
  await otpService.sendOTP(email, "email");
  return true;
};

/**
 * Send OTP to the seller's phone number (if not already registered)
 * @param {string} phoneNumber
 */
const sendPhoneOTP = async (phoneNumber) => {
  if (!phoneNumber) throw new Error("Phone number is required");
  const existingSeller = await Seller.findOne({ phoneNumber });
  if (existingSeller) {
    throw new Error("Phone number already registered");
  }

  await otpService.sendOTP(phoneNumber, "phone");
  return true;
};

/**
 * Upload seller documents to Cloudinary and set verification status to pending
 * @param {string} sellerId
 * @param {Object} files - Uploaded files containing file fields
 */
const uploadSellerDocuments = async (sellerId, files) => {
  const seller = await Seller.findById(sellerId);
  if (!seller) {
    throw new Error("Seller not found");
  }

  // Ensure files parameter exists
  if (!files) {
    throw new Error("No files uploaded");
  }

  // 1. Validate required files
  if (!files.profilePhoto || files.profilePhoto.length === 0) {
    throw new Error("Profile Photo is required");
  }
  if (!files.panCardDoc || files.panCardDoc.length === 0) {
    throw new Error("PAN Card document is required");
  }
  if (!files.adharCardDoc || files.adharCardDoc.length === 0) {
    throw new Error("Aadhaar Card document is required");
  }

  // If business is registered, GST certificate is required
  if (seller.isBusinessRegistered && (!files.gstCertificateDoc || files.gstCertificateDoc.length === 0)) {
    throw new Error("GST Certificate document is required for registered businesses");
  }

  // 2. Upload files to Cloudinary and collect URLs
  const uploadPromises = [];
  const uploadFieldsMap = {};

  // Helper to schedule a file upload
  const scheduleUpload = (field, fileObj) => {
    const promise = uploadFromBuffer(fileObj.buffer, `seller_documents/${sellerId}`).then(url => {
      uploadFieldsMap[field] = url;
    });
    uploadPromises.push(promise);
  };

  scheduleUpload("profilePhoto", files.profilePhoto[0]);
  scheduleUpload("panCardDoc", files.panCardDoc[0]);
  scheduleUpload("adharCardDoc", files.adharCardDoc[0]);

  if (files.gstCertificateDoc && files.gstCertificateDoc.length > 0) {
    scheduleUpload("gstCertificateDoc", files.gstCertificateDoc[0]);
  }

  // Wait for all uploads to complete
  await Promise.all(uploadPromises);

  // 3. Update seller document in DB
  seller.profilePhoto = uploadFieldsMap.profilePhoto;
  seller.panCardDoc = uploadFieldsMap.panCardDoc;
  seller.adharCardDoc = uploadFieldsMap.adharCardDoc;
  
  if (uploadFieldsMap.gstCertificateDoc) {
    seller.gstCertificateDoc = uploadFieldsMap.gstCertificateDoc;
  }

  seller.verificationStatus = "pending";
  await seller.save();

  return seller;
};

module.exports = {
  registerSeller,
  verifyEmailOTP,
  verifyPhoneOTP,
  loginSeller,
  setup2FA,
  verify2FASetup,
  verify2FA,
  sendEmailOTP,
  sendPhoneOTP,
  uploadSellerDocuments,
};
