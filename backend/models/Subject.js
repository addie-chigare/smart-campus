const mongoose = require('mongoose');

const SubjectSchema = new mongoose.Schema({
  class: {
    type: Number,
    required: true,
    min: 1,
    max: 9
  },
  subjectName: {
    type: String,
    required: true,
    trim: true
  },
  maxMarks: {
    type: Number,
    default: 100
  },
  minPassingMarks: {
    type: Number,
    default: 35
  }
});

// Unique subject name per class
SubjectSchema.index({ class: 1, subjectName: 1 }, { unique: true });

module.exports = mongoose.model('Subject', SubjectSchema);
