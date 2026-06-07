const mongoose = require('mongoose');

const AttendanceRecordSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  status: {
    type: String,
    enum: ['P', 'A', 'L'], // Present, Absent, Leave
    default: 'P'
  }
}, { _id: false });

const AttendanceSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true
  },
  class: {
    type: Number,
    required: true,
    min: 1,
    max: 9
  },
  division: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },
  records: [AttendanceRecordSchema],
  physicalSheetUrl: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Compound unique index so only one attendance sheet exists per class & division per day
AttendanceSchema.index({ date: 1, class: 1, division: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', AttendanceSchema);
