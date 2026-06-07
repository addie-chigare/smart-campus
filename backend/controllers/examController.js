const Exam = require('../models/Exam');
const Subject = require('../models/Subject');

// @desc    Create new exam
// @route   POST /api/exams
// @access  Private
exports.createExam = async (req, res) => {
  try {
    const { examName, class: std, year } = req.body;

    if (!examName || !std || !year) {
      return res.status(400).json({ success: false, error: 'Please provide examName, class, and year' });
    }

    const examExists = await Exam.findOne({
      examName,
      class: Number(std),
      year
    });

    if (examExists) {
      return res.status(400).json({ success: false, error: 'Exam already exists for this class and year' });
    }

    const exam = await Exam.create({
      examName,
      class: Number(std),
      year
    });

    res.status(201).json({ success: true, data: exam });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get all exams
// @route   GET /api/exams
// @access  Private
exports.getExams = async (req, res) => {
  try {
    const query = {};
    if (req.query.class) query.class = Number(req.query.class);
    if (req.query.year) query.year = req.query.year;

    const exams = await Exam.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: exams.length,
      data: exams
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Create a new subject
// @route   POST /api/subjects
// @access  Private
exports.createSubject = async (req, res) => {
  try {
    const { class: std, subjectName, maxMarks, minPassingMarks } = req.body;

    if (!std || !subjectName) {
      return res.status(400).json({ success: false, error: 'Please specify class and subjectName' });
    }

    const subjectExists = await Subject.findOne({
      class: Number(std),
      subjectName
    });

    if (subjectExists) {
      return res.status(400).json({ success: false, error: 'Subject already exists for this class' });
    }

    const subject = await Subject.create({
      class: Number(std),
      subjectName,
      maxMarks: maxMarks || 100,
      minPassingMarks: minPassingMarks || 35
    });

    res.status(201).json({ success: true, data: subject });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get subjects for a standard
// @route   GET /api/subjects
// @access  Private
exports.getSubjects = async (req, res) => {
  try {
    const query = {};
    if (req.query.class) query.class = Number(req.query.class);

    const subjects = await Subject.find(query).sort({ subjectName: 1 });

    res.status(200).json({
      success: true,
      count: subjects.length,
      data: subjects
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Seed default subjects for all classes (Helper)
// @route   POST /api/subjects/seed
// @access  Private
exports.seedSubjects = async (req, res) => {
  try {
    const defaultSubjects = {
      // Standards 1-5: Primary
      1: ['Marathi', 'English', 'Mathematics', 'Art & Craft', 'Physical Education'],
      2: ['Marathi', 'English', 'Mathematics', 'Art & Craft', 'Physical Education'],
      3: ['Marathi', 'English', 'Mathematics', 'EVS', 'Art & Craft', 'Physical Education'],
      4: ['Marathi', 'English', 'Mathematics', 'EVS', 'Art & Craft', 'Physical Education'],
      5: ['Marathi', 'English', 'Mathematics', 'EVS', 'Art & Craft', 'Physical Education'],
      // Standards 6-8: Upper Primary
      6: ['Marathi', 'Hindi', 'English', 'Mathematics', 'Science', 'Social Science', 'Art', 'Physical Education'],
      7: ['Marathi', 'Hindi', 'English', 'Mathematics', 'Science', 'Social Science', 'Art', 'Physical Education'],
      8: ['Marathi', 'Hindi', 'English', 'Mathematics', 'Science', 'Social Science', 'Art', 'Physical Education'],
      // Standard 9: High School (Percentage base)
      9: ['Marathi First Language', 'Hindi Second Language', 'English Third Language', 'Mathematics Algebra', 'Mathematics Geometry', 'Science & Technology', 'Social Science History', 'Social Science Geography']
    };

    let count = 0;
    for (const [std, subjects] of Object.entries(defaultSubjects)) {
      for (const subName of subjects) {
        const exists = await Subject.findOne({ class: Number(std), subjectName: subName });
        if (!exists) {
          await Subject.create({
            class: Number(std),
            subjectName: subName,
            maxMarks: 100,
            minPassingMarks: 35
          });
          count++;
        }
      }
    }

    res.status(200).json({ success: true, message: `Successfully seeded ${count} default subjects.` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
