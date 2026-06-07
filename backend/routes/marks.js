const express = require('express');
const {
  enterMarks,
  getStudentMarksheet,
  getExamMarksList
} = require('../controllers/marksController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect); 

router.post('/enter', enterMarks);
router.get('/marksheet/:studentId', getStudentMarksheet);
router.get('/exam/:examId', getExamMarksList);

module.exports = router;
