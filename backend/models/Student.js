const mongoose = require('mongoose');

const StudentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add student name'],
    trim: true
  },
  rollNo: {
    type: Number,
    required: [true, 'Please add roll number']
  },
  dob: {
    type: Date,
    required: [true, 'Please add date of birth']
  },
  class: {
    type: Number,
    required: [true, 'Please add standard/class'],
    min: 1,
    max: 9
  },
  division: {
    type: String,
    required: [true, 'Please add division/section'],
    trim: true,
    uppercase: true
  },
  grNo: {
    type: String,
    required: [true, 'Please add General Register (GR) Number'],
    unique: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['Active', 'Transferred'],
    default: 'Active'
  },
  tcNo: {
    type: String,
    default: ''
  },
  tcDate: {
    type: Date,
    default: null
  },
  tcRemarks: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Ensure a student has unique Roll No within the same class & division
StudentSchema.index({ class: 1, division: 1, rollNo: 1 }, { unique: true });

module.exports = mongoose.model('Student', StudentSchema);
