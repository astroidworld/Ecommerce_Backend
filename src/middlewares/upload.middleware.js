const multer = require("multer");

// Configure multer to use in-memory storage
const storage = multer.memoryStorage();

// Allowed file types: images and PDF
const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only JPG, PNG, WEBP, and PDF files are allowed."), false);
  }
};

// Multer upload instance
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit per file
  },
});

// Configure the specific document fields for seller verification
const sellerDocumentsUpload = upload.fields([
  { name: "profilePhoto", maxCount: 1 },
  { name: "panCardDoc", maxCount: 1 },
  { name: "gstCertificateDoc", maxCount: 1 },
  { name: "adharCardDoc", maxCount: 1 },
]);

module.exports = {
  sellerDocumentsUpload,
};
