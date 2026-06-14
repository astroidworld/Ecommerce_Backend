const cloudinary = require("cloudinary").v2;

const isCloudinaryConfigured =
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_CLOUD_NAME !== "mock" &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_KEY !== "mock" &&
  process.env.CLOUDINARY_API_SECRET &&
  process.env.CLOUDINARY_API_SECRET !== "mock";

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log("✅ Cloudinary Configured Successfully");
} else {
  console.log("⚠️  Cloudinary not configured or set to 'mock'. Running in DEV mock mode.");
}

/**
 * Uploads a file buffer to Cloudinary
 * @param {Buffer} buffer - File buffer from multer
 * @param {string} folder - Destination folder on Cloudinary
 * @returns {Promise<string>} Secure URL of the uploaded file
 */
const uploadFromBuffer = (buffer, folder) => {
  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured) {
      // DEV MOCK MODE
      const mockUrl = `https://res.cloudinary.com/mock-cloud/image/upload/v1234567890/${folder}/${Date.now()}_mock_doc.png`;
      console.log(`[MOCK CLOUDINARY] File uploaded mock URL: ${mockUrl}`);
      return resolve(mockUrl);
    }

    const stream = cloudinary.uploader.upload_stream(
      { folder: folder },
      (error, result) => {
        if (error) {
          console.error("❌ Cloudinary upload failed:", error);
          return reject(new Error(`Cloudinary upload failed: ${error.message}`));
        }
        resolve(result.secure_url);
      }
    );

    stream.end(buffer);
  });
};

module.exports = {
  cloudinary,
  uploadFromBuffer,
  isCloudinaryConfigured,
};
