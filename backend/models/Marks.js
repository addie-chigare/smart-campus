const mongoose = require('mongoose');

const SubjectMarkSchema = new mongoose.Schema({
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  marksObtained: {
    type: Number,
    required: true,
    min: 0
  }
}, { _id: false });

const MarksSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  examId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exam',
    required: true
  },
  subjectMarks: [SubjectMarkSchema],
  totalMarks: {
    type: Number,
    required: true
  },
  percentage: {
    type: Number // Standard 9
  },
  grade: {
    type: String // Standards 1-8: A, B, C, D
  },
  result: {
    type: String, // Pass, Fail
    enum: ['Pass', 'Fail'],
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// A student can only have one marks entry per exam
MarksSchema.index({ studentId: 1, examId: 1 }, { unique: true });

module.exports = mongoose.model('Marks', MarksSchema);
