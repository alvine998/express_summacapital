const multer = require('multer');
const path = require('path');
const fs = require('fs');

const createImageUpload = (folder, maxFileSizeMB = 10) => {
  const dir = path.join(process.cwd(), 'uploads', folder);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + path.extname(file.originalname).toLowerCase());
    },
  });

  const fileFilter = (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'), false);
    }
  };

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: maxFileSizeMB * 1024 * 1024 },
  });
};

const getFileUrl = (req, filePath) => {
  const relative = filePath.replace(process.cwd(), '').replace(/\\/g, '/');
  return `${req.protocol}://${req.get('host')}${relative}`;
};

const deleteFile = (filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    fs.unlink(filePath, (err) => {
      if (err) console.error('Failed to delete file:', err.message);
    });
  }
};

module.exports = { createImageUpload, getFileUrl, deleteFile };
