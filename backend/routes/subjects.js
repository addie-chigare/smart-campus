const express = require('express');
const {
  createSubject,
  getSubjects,
  seedSubjects
} = require('../controllers/examController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect); // Protected routes

router.route('/')
  .get(getSubjects)
  .post(createSubject);

router.post('/seed', seedSubjects);

module.exports = router;
