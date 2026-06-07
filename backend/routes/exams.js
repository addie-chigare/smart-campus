const express = require('express');
const {
  createExam,
  getExams
} = require('../controllers/examController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect); // Protected routes

router.route('/')
  .get(getExams)
  .post(createExam);

module.exports = router;
