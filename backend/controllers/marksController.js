const Marks = require('../models/Marks');
const Student = require('../models/Student');
const Exam = require('../models/Exam');
const Subject = require('../models/Subject');

// Calculate grade based on percentage for Std 1-8
const calculateGrade = (percentage) => {
  if (percentage >= 80) return 'A';
  if (percentage >= 60) return 'B';
  if (percentage >= 35) return 'C';
  return 'D'; // Fail
};

// @desc    Enter or update marks for a student in an exam
// @route   POST /api/marks/enter
// @access  Private
exports.enterMarks = async (req, res) => {
  try {
    const { studentId, examId, subjectMarks } = req.body;

    if (!studentId || !examId || !subjectMarks || !Array.isArray(subjectMarks)) {
      return res.status(400).json({ success: false, error: 'Please provide studentId, examId, and subjectMarks array' });
    }

    // Fetch Student and Exam
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, error: 'Exam not found' });
    }

    // Validate marks and compute totals
    let totalMarksObtained = 0;
    let totalMaxMarks = 0;
    let hasFailedAnySubject = false;

    // Fetch all subjects for this class to validate max marks
    const subjects = await Subject.find({ class: student.class });
    const subjectMap = new Map(subjects.map(s => [s._id.toString(), s]));

    for (const markItem of subjectMarks) {
      const subject = subjectMap.get(markItem.subjectId.toString());
      if (!subject) {
        return res.status(400).json({
          success: false,
          error: `Subject with ID ${markItem.subjectId} is not assigned to Class ${student.class}`
        });
      }

      if (markItem.marksObtained > subject.maxMarks) {
        return res.status(400).json({
          success: false,
          error: `Marks obtained (${markItem.marksObtained}) in ${subject.subjectName} exceeds max marks (${subject.maxMarks})`
        });
      }

      totalMarksObtained += Number(markItem.marksObtained);
      totalMaxMarks += Number(subject.maxMarks);

      if (Number(markItem.marksObtained) < subject.minPassingMarks) {
        hasFailedAnySubject = true;
      }
    }

    const percentage = totalMaxMarks > 0 ? (totalMarksObtained / totalMaxMarks) * 100 : 0;
    const roundedPercentage = Math.round(percentage * 100) / 100;

    let grade = undefined;
    let result = 'Pass';

    // Apply specific grading logic based on Standard
    if (student.class >= 1 && student.class <= 8) {
      grade = calculateGrade(roundedPercentage);
      // Under Maharashtra rules, if they score D (fail), result is Fail
      result = (grade === 'D' || hasFailedAnySubject) ? 'Fail' : 'Pass';
    } else if (student.class === 9) {
      // Percentage system for Std 9
      result = (roundedPercentage < 35 || hasFailedAnySubject) ? 'Fail' : 'Pass';
    }

    // Upsert marks entry
    let marks = await Marks.findOne({ studentId, examId });
    if (marks) {
      marks.subjectMarks = subjectMarks;
      marks.totalMarks = totalMarksObtained;
      marks.percentage = roundedPercentage;
      marks.grade = grade;
      marks.result = result;
      await marks.save();
    } else {
      marks = await Marks.create({
        studentId,
        examId,
        subjectMarks,
        totalMarks: totalMarksObtained,
        percentage: roundedPercentage,
        grade,
        result
      });
    }

    res.status(200).json({ success: true, data: marks });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get marksheet details for a student in a specific exam
// @route   GET /api/marks/marksheet/:studentId
// @access  Private
exports.getStudentMarksheet = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { examId } = req.query;

    if (!examId) {
      return res.status(400).json({ success: false, error: 'Please specify examId as query parameter' });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, error: 'Exam not found' });
    }

    const marksRecord = await Marks.findOne({ studentId, examId });
    if (!marksRecord) {
      return res.status(404).json({
        success: false,
        error: 'No marks recorded for this student in the selected exam'
      });
    }

    // Populate subject names and max marks
    const subjects = await Subject.find({ class: student.class });
    const subjectMap = new Map(subjects.map(s => [s._id.toString(), s]));

    const populatedMarks = marksRecord.subjectMarks.map((mark) => {
      const subject = subjectMap.get(mark.subjectId.toString());
      return {
        subjectName: subject ? subject.subjectName : 'Unknown Subject',
        maxMarks: subject ? subject.maxMarks : 100,
        minPassingMarks: subject ? subject.minPassingMarks : 35,
        marksObtained: mark.marksObtained,
        status: mark.marksObtained >= (subject ? subject.minPassingMarks : 35) ? 'Pass' : 'Fail'
      };
    });

    res.status(200).json({
      success: true,
      data: {
        student: {
          id: student._id,
          name: student.name,
          rollNo: student.rollNo,
          class: student.class,
          division: student.division,
          grNo: student.grNo
        },
        exam: {
          id: exam._id,
          examName: exam.examName,
          year: exam.year
        },
        marks: populatedMarks,
        totalMarksObtained: marksRecord.totalMarks,
        totalMaxMarks: subjects.reduce((sum, s) => sum + s.maxMarks, 0),
        percentage: marksRecord.percentage,
        grade: marksRecord.grade,
        result: marksRecord.result
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get entered marks list for a specific exam, class and division
// @route   GET /api/marks/exam/:examId
// @access  Private
exports.getExamMarksList = async (req, res) => {
  try {
    const { examId } = req.params;
    const { division } = req.query;

    if (!division) {
      return res.status(400).json({ success: false, error: 'Please specify division' });
    }

    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ success: false, error: 'Exam not found' });
    }

    // Get all students in class & division
    const students = await Student.find({
      class: exam.class,
      division: division.toUpperCase()
    }).sort({ rollNo: 1 });

    const studentIds = students.map(s => s._id);

    // Get all marks for these students in this exam
    const marksRecords = await Marks.find({
      examId,
      studentId: { $in: studentIds }
    });

    const marksMap = new Map(marksRecords.map(m => [m.studentId.toString(), m]));

    const data = students.map((student) => {
      const record = marksMap.get(student._id.toString());
      return {
        student: {
          id: student._id,
          name: student.name,
          rollNo: student.rollNo,
          grNo: student.grNo
        },
        marks: record ? {
          id: record._id,
          subjectMarks: record.subjectMarks,
          totalMarks: record.totalMarks,
          percentage: record.percentage,
          grade: record.grade,
          result: record.result
        } : null
      };
    });

    res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
