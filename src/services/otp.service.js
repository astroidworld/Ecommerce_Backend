const twilio = require("twilio");
const nodemailer = require("nodemailer");
const Otp = require("../models/otp.model");

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

const isTwilioConfigured =
  accountSid &&
  accountSid !== "mock" &&
  authToken &&
  authToken !== "mock" &&
  verifyServiceSid &&
  verifyServiceSid !== "mock";

let client;
if (isTwilioConfigured) {
  client = twilio(accountSid, authToken);
}

// SMTP Configuration for email verification
const smtpHost = process.env.SMTP_HOST;
const smtpPort = process.env.SMTP_PORT || 587;
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const smtpFrom = process.env.SMTP_FROM || smtpUser;

const isSmtpConfigured =
  smtpHost &&
  smtpHost !== "mock" &&
  smtpUser &&
  smtpUser !== "mock" &&
  smtpPass &&
  smtpPass !== "mock";

let transporter;
if (isSmtpConfigured) {
  transporter = nodemailer.createTransport({
    host: smtpHost,
    port: parseInt(smtpPort, 10),
    secure: parseInt(smtpPort, 10) === 465, // true for 465, false for other ports
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });
}

/**
 * Sends a fallback/mock OTP and logs it to the terminal console
 * @param {string} target - The email or phone number
 * @param {string} type - 'email' or 'phone'
 * @returns {Promise<boolean>}
 */
const sendMockOTP = async (target, type) => {
  const code = Math.floor(100000 + Math.random() * 900000).toString();

  // Clear any existing OTPs for the same target and type
  await Otp.deleteMany({ target, type });

  // Store new OTP with 5 minute expiration
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
  await Otp.create({ target, code, type, expiresAt });

  console.log("\n========================================================");
  console.log(`[DEV OTP LOG] Verification Code for ${type} (${target}):`);
  console.log(`🔑 OTP: \x1b[32m${code}\x1b[0m (Expires in 5 mins)`);
  console.log("========================================================\n");

  return true;
};

/**
 * Sends an OTP to the target (email or phone number)
 * @param {string} target - The email address or phone number
 * @param {string} type - The verification type ('email' or 'phone')
 * @returns {Promise<boolean>} - True if successful
 */
const sendOTP = async (target, type) => {
  if (type === "phone") {
    if (isTwilioConfigured) {
      try {
        await client.verify.v2
          .services(verifyServiceSid)
          .verifications.create({ to: target, channel: "sms" });
        console.log(`[Twilio Verify] OTP sent to ${target} via sms`);
        return true;
      } catch (error) {
        console.error(`❌ Twilio OTP sending failed for ${target}:`, error);
        throw new Error(`Failed to send verification code: ${error.message}`);
      }
    } else {
      return sendMockOTP(target, "phone");
    }
  } else if (type === "email") {
    if (isSmtpConfigured) {
      try {
        const code = Math.floor(100000 + Math.random() * 900000).toString();

        // Clear any existing OTPs for the same target and type
        await Otp.deleteMany({ target, type });

        // Store new OTP with 5 minute expiration
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
        await Otp.create({ target, code, type, expiresAt });

        const mailOptions = {
          from: smtpFrom,
          to: target,
          subject: "Verify Your Email - OTP Verification Code",
          text: `Your email verification code is: ${code}. This code will expire in 5 minutes.`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
              <h2 style="color: #4F46E5; text-align: center;">Verify Your Email Address</h2>
              <p>Hello,</p>
              <p>Thank you for registering. Please use the following One-Time Password (OTP) to complete your email verification process:</p>
              <div style="font-size: 24px; font-weight: bold; letter-spacing: 2px; text-align: center; margin: 30px 0; padding: 15px; background-color: #f7f9fa; border-radius: 4px; color: #4F46E5; border: 1px dashed #4F46E5;">
                ${code}
              </div>
              <p>This code is valid for <strong>5 minutes</strong>. If you did not request this verification code, please ignore this email.</p>
              <hr style="border: 0; border-top: 1px solid #e0e0e0; margin: 30px 0;" />
              <p style="font-size: 12px; color: #777777; text-align: center;">This is an automated message, please do not reply directly to this email.</p>
            </div>
          `,
        };

        await transporter.sendMail(mailOptions);
        console.log(`[SMTP Nodemailer] Verification OTP email sent successfully to ${target}`);
        return true;
      } catch (error) {
        console.error(`❌ SMTP OTP sending failed for ${target}:`, error);
        throw new Error(`Failed to send email verification code: ${error.message}`);
      }
    } else {
      return sendMockOTP(target, "email");
    }
  } else {
    throw new Error(`Invalid verification type: ${type}`);
  }
};

/**
 * Verifies an OTP code for the target (email or phone number)
 * @param {string} target - The email address or phone number
 * @param {string} code - The user-submitted OTP code
 * @param {string} type - The verification type ('email' or 'phone')
 * @returns {Promise<boolean>} - True if verification is successful
 */
const verifyOTP = async (target, code, type) => {
  if (type === "phone" && isTwilioConfigured) {
    try {
      const check = await client.verify.v2
        .services(verifyServiceSid)
        .verificationChecks.create({ to: target, code });
      return check.status === "approved";
    } catch (error) {
      console.error(`❌ Twilio OTP check failed for ${target}:`, error);
      return false;
    }
  } else {
    // Fallback/Email OTP verification via local MongoDB
    const otpDoc = await Otp.findOne({ target, code, type });
    if (!otpDoc) return false;

    // Double check expiration time
    if (otpDoc.expiresAt < new Date()) {
      await Otp.deleteOne({ _id: otpDoc._id });
      return false;
    }

    // OTP matched and is valid, consume it
    await Otp.deleteOne({ _id: otpDoc._id });
    return true;
  }
};

module.exports = {
  sendOTP,
  verifyOTP,
};
