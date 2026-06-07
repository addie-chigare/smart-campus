const express = require('express');
const multer = require('multer');
const path = require('path');
const {
  markAttendance,
  getAttendanceByDate,
  getAttendanceReport,
  uploadPhysicalSheet
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../uploads/attendance'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// File filter (images, PDF, Word, and Excel)
const fileFilter = (req, file, cb) => {
  const allowedExts = /jpeg|jpg|png|pdf|xls|xlsx|doc|docx/;
  const allowedMime = /jpeg|jpg|png|pdf|excel|spreadsheet|msword|wordprocessingml|officedocument/;

  const extname = allowedExts.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedMime.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only JPG, JPEG, PNG images, PDF documents, Word (DOC/DOCX), and Excel (XLS/XLSX) sheets are allowed!'));
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB Limit
  fileFilter: fileFilter
});

router.use(protect); 

router.post('/mark', markAttendance);
router.get('/sheet', getAttendanceByDate);
router.get('/report', getAttendanceReport);
router.post('/upload', upload.single('physicalSheet'), uploadPhysicalSheet);

module.exports = router;
