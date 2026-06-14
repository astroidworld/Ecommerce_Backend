const express = require("express");
const router = express.Router();
const sellerController = require("../controllers/seller.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const twoFactorAuthMiddleware = require("../middlewares/twoFactorAuth.middleware");
const { sellerDocumentsUpload } = require("../middlewares/upload.middleware");

/**
 * @openapi
 * /api/seller/register:
 *   post:
 *     summary: Register a new seller with verified email and phone tokens
 *     tags:
 *       - Seller Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - country
 *               - countryCode
 *               - phoneNumber
 *               - email
 *               - password
 *               - emailToken
 *               - phoneToken
 *               - isBusinessRegistered
 *               - acceptedTerms
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Jane
 *               middleName:
 *                 type: string
 *                 example: Marie
 *               lastName:
 *                 type: string
 *                 example: Smith
 *               country:
 *                 type: string
 *                 example: USA
 *               countryCode:
 *                 type: string
 *                 example: "+1"
 *               phoneNumber:
 *                 type: string
 *                 example: "+1234567890"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: jane.smith@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: SellerP@ss99
 *               emailToken:
 *                 type: string
 *                 description: Token returned from successful email verification
 *                 example: "eyJhbGciOi..."
 *               phoneToken:
 *                 type: string
 *                 description: Token returned from successful phone verification
 *                 example: "eyJhbGciOi..."
 *               isBusinessRegistered:
 *                 type: boolean
 *                 description: Whether the business is formally registered or not
 *                 example: true
 *               gstNumber:
 *                 type: string
 *                 description: Indian GST Number (Required if isBusinessRegistered is true)
 *                 example: "27ABCDE1234F1Z1"
 *               panNumber:
 *                 type: string
 *                 description: Indian PAN Card Number (Required if isBusinessRegistered is false)
 *                 example: "ABCDE1234F"
 *               acceptedTerms:
 *                 type: boolean
 *                 description: Must be true to accept policies and register
 *                 example: true
 *     responses:
 *       201:
 *         description: Seller registered successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     seller:
 *                       type: object
 *                     token:
 *                       type: string
 *                       description: JWT session token for the logged-in seller
 *       400:
 *         description: Bad Request
 */
router.post("/register", sellerController.register);

/**
 * @openapi
 * /api/seller/send-email-otp:
 *   post:
 *     summary: Send an OTP code to the seller's email address
 *     tags:
 *       - Seller Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: jane.smith@example.com
 *     responses:
 *       200:
 *         description: Email OTP sent successfully
 *       400:
 *         description: Bad request or seller not found
 */
router.post("/send-email-otp", sellerController.sendEmailOtp);

/**
 * @openapi
 * /api/seller/send-phone-otp:
 *   post:
 *     summary: Send an OTP code to the seller's phone number
 *     tags:
 *       - Seller Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 example: "+1234567890"
 *     responses:
 *       200:
 *         description: Phone OTP sent successfully
 *       400:
 *         description: Bad request or seller not found
 */
router.post("/send-phone-otp", sellerController.sendPhoneOtp);

/**
 * @openapi
 * /api/seller/verify-email:
 *   post:
 *     summary: Verify seller's email OTP
 *     tags:
 *       - Seller Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: jane.smith@example.com
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Email verified successfully. Returns email verification token.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     emailToken:
 *                       type: string
 *       400:
 *         description: Invalid/expired OTP or bad request
 */
router.post("/verify-email", sellerController.verifyEmail);

/**
 * @openapi
 * /api/seller/verify-phone:
 *   post:
 *     summary: Verify seller's phone OTP
 *     tags:
 *       - Seller Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *               - otp
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 example: "+1234567890"
 *               otp:
 *                 type: string
 *                 example: "654321"
 *     responses:
 *       200:
 *         description: Phone number verified successfully. Returns phone verification token.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     phoneToken:
 *                       type: string
 *       400:
 *         description: Invalid/expired OTP or bad request
 */
router.post("/verify-phone", sellerController.verifyPhone);


/**
 * @openapi
 * /api/seller/login:
 *   post:
 *     summary: Login an active verified seller (initiates 2FA flow)
 *     tags:
 *       - Seller Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - emailOrPhone
 *               - password
 *             properties:
 *               emailOrPhone:
 *                 type: string
 *                 description: Seller email address or phone number
 *                 example: jane.smith@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: SellerP@ss99
 *     responses:
 *       200:
 *         description: Credentials verified. Follow up with 2FA setup or verification using tempToken.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     twoFactorSetupRequired:
 *                       type: boolean
 *                       example: true
 *                     twoFactorVerifyRequired:
 *                       type: boolean
 *                       example: false
 *                     tempToken:
 *                       type: string
 *                       description: Short-lived token for calling 2FA endpoints
 *       400:
 *         description: Invalid credentials, unverified, or bad request
 */
router.post("/login", sellerController.login);

/**
 * @openapi
 * /api/seller/2fa/setup:
 *   post:
 *     summary: Initiate 2FA setup (returns QR code & secret)
 *     tags:
 *       - Seller 2FA
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: 2FA setup initiated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     qrCodeUrl:
 *                       type: string
 *                       description: Base64 data URL for the QR code image
 *                     secret:
 *                       type: string
 *                       description: Raw secret text for manual entry
 *       401:
 *         description: Unauthorized. Invalid 2FA tempToken.
 */
router.post("/2fa/setup", twoFactorAuthMiddleware, sellerController.setup2FA);

/**
 * @openapi
 * /api/seller/2fa/verify-setup:
 *   post:
 *     summary: Verify and enable 2FA setup
 *     tags:
 *       - Seller 2FA
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *             properties:
 *               code:
 *                 type: string
 *                 description: 6-digit TOTP code from authenticator app
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: 2FA setup verified and activated. Returns full session token.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     seller:
 *                       type: object
 *                     token:
 *                       type: string
 *                       description: Full access session token
 *       400:
 *         description: Invalid TOTP verification code.
 *       401:
 *         description: Unauthorized. Invalid 2FA tempToken.
 */
router.post("/2fa/verify-setup", twoFactorAuthMiddleware, sellerController.verify2FASetup);

/**
 * @openapi
 * /api/seller/2fa/verify:
 *   post:
 *     summary: Verify 2FA code during login
 *     tags:
 *       - Seller 2FA
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *             properties:
 *               code:
 *                 type: string
 *                 description: 6-digit TOTP code from authenticator app
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: 2FA login verification successful. Returns full session token.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     seller:
 *                       type: object
 *                     token:
 *                       type: string
 *                       description: Full access session token
 *       400:
 *         description: Invalid TOTP verification code.
 *       401:
 *         description: Unauthorized. Invalid 2FA tempToken.
 */
router.post("/2fa/verify", twoFactorAuthMiddleware, sellerController.verify2FA);

/**
 * @openapi
 * /api/seller/upload-documents:
 *   post:
 *     summary: Upload seller verification documents to Cloudinary
 *     tags:
 *       - Seller Verification
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - profilePhoto
 *               - panCardDoc
 *               - adharCardDoc
 *             properties:
 *               profilePhoto:
 *                 type: string
 *                 format: binary
 *                 description: Seller profile image
 *               panCardDoc:
 *                 type: string
 *                 format: binary
 *                 description: PAN card image/PDF
 *               gstCertificateDoc:
 *                 type: string
 *                 format: binary
 *                 description: GST registration certificate (Required if seller is registered)
 *               adharCardDoc:
 *                 type: string
 *                 format: binary
 *                 description: Aadhaar card image/PDF
 *     responses:
 *       200:
 *         description: Documents uploaded successfully. Verification status is pending.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     profilePhoto:
 *                       type: string
 *                     panCardDoc:
 *                       type: string
 *                     gstCertificateDoc:
 *                       type: string
 *                     adharCardDoc:
 *                       type: string
 *                     verificationStatus:
 *                       type: string
 *                       example: "pending"
 *       400:
 *         description: Validation error or missing files
 *       401:
 *         description: Unauthorized. Active login session token required.
 */
router.post("/upload-documents", authMiddleware, sellerDocumentsUpload, sellerController.uploadDocuments);

module.exports = router;
