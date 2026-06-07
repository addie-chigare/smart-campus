const mongoose = require('mongoose');

const ExamSchema = new mongoose.Schema({
  examName: {
    type: String,
    required: [true, 'Please add exam name'],
    trim: true
  },
  class: {
    type: Number,
    required: true,
    min: 1,
    max: 9
  },
  year: {
    type: String,
    required: [true, 'Please add academic year (e.g., 2025-2026)'],
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Enforce unique exam names per class and academic year
ExamSchema.index({ examName: 1, class: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Exam', ExamSchema);
