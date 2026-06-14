const sellerService = require("../services/seller.service");

const register = async (req, res, next) => {
  try {
    const data = await sellerService.registerSeller(req.body);
    res.status(201).json({
      success: true,
      message: "Seller registered successfully. Please request and verify email and phone OTPs.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const verifyEmail = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    const emailToken = await sellerService.verifyEmailOTP(email, otp);
    res.status(200).json({
      success: true,
      message: "Email verified successfully.",
      data: {
        emailToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

const verifyPhone = async (req, res, next) => {
  try {
    const { phoneNumber, otp } = req.body;
    const phoneToken = await sellerService.verifyPhoneOTP(phoneNumber, otp);
    res.status(200).json({
      success: true,
      message: "Phone number verified successfully.",
      data: {
        phoneToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { emailOrPhone, password } = req.body;
    const data = await sellerService.loginSeller(emailOrPhone, password);
    res.status(200).json({
      success: true,
      message: "Seller logged in successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const sendEmailOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    await sellerService.sendEmailOTP(email);
    res.status(200).json({
      success: true,
      message: "Email OTP sent successfully.",
    });
  } catch (error) {
    next(error);
  }
};

const sendPhoneOtp = async (req, res, next) => {
  try {
    const { phoneNumber } = req.body;
    await sellerService.sendPhoneOTP(phoneNumber);
    res.status(200).json({
      success: true,
      message: "Phone OTP sent successfully.",
    });
  } catch (error) {
    next(error);
  }
};

const setup2FA = async (req, res, next) => {
  try {
    const data = await sellerService.setup2FA(req.user.id);
    res.status(200).json({
      success: true,
      message: "2FA setup initiated successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const verify2FASetup = async (req, res, next) => {
  try {
    const { code } = req.body;
    const data = await sellerService.verify2FASetup(req.user.id, code);
    res.status(200).json({
      success: true,
      message: "2FA setup completed successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const verify2FA = async (req, res, next) => {
  try {
    const { code } = req.body;
    const data = await sellerService.verify2FA(req.user.id, code);
    res.status(200).json({
      success: true,
      message: "2FA verification successful.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const uploadDocuments = async (req, res, next) => {
  try {
    const seller = await sellerService.uploadSellerDocuments(req.user.id, req.files);
    res.status(200).json({
      success: true,
      message: "Documents uploaded successfully. Verification status is now pending.",
      data: seller,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  verifyEmail,
  verifyPhone,
  login,
  setup2FA,
  verify2FASetup,
  verify2FA,
  sendEmailOtp,
  sendPhoneOtp,
  uploadDocuments,
};
