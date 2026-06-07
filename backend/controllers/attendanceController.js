const Attendance = require('../models/Attendance');
const Student = require('../models/Student');

// Normalize date to YYYY-MM-DD at 00:00:00.000 UTC
const normalizeDate = (dateVal) => {
  const d = new Date(dateVal);
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

// @desc    Mark attendance for a class & division
// @route   POST /api/attendance/mark
// @access  Private
exports.markAttendance = async (req, res) => {
  try {
    const { date, class: std, division, records } = req.body;

    if (!date || !std || !division || !records) {
      return res.status(400).json({ success: false, error: 'Please provide date, class, division and records' });
    }

    const attendanceDate = normalizeDate(date);

    // Find and update or create
    let attendance = await Attendance.findOne({
      date: attendanceDate,
      class: Number(std),
      division: division.toUpperCase()
    });

    if (attendance) {
      attendance.records = records;
      await attendance.save();
    } else {
      attendance = await Attendance.create({
        date: attendanceDate,
        class: Number(std),
        division: division.toUpperCase(),
        records
      });
    }

    res.status(200).json({ success: true, data: attendance });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get attendance sheet by date, class and division
// @route   GET /api/attendance/sheet
// @access  Private
exports.getAttendanceByDate = async (req, res) => {
  try {
    const { date, class: std, division } = req.query;

    if (!date || !std || !division) {
      return res.status(400).json({ success: false, error: 'Please specify date, class, and division' });
    }

    const attendanceDate = normalizeDate(date);

    const attendance = await Attendance.findOne({
      date: attendanceDate,
      class: Number(std),
      division: division.toUpperCase()
    });

    if (!attendance) {
      return res.status(200).json({ success: true, data: null });
    }

    res.status(200).json({ success: true, data: attendance });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get monthly attendance report for a class and division
// @route   GET /api/attendance/report
// @access  Private
exports.getAttendanceReport = async (req, res) => {
  try {
    const { class: std, division, year, month } = req.query; // month is 1-indexed, e.g. 5 for May

    if (!std || !division || !year || !month) {
      return res.status(400).json({ success: false, error: 'Please specify class, division, year, and month' });
    }

    // Get all students in this class/division
    const students = await Student.find({
      class: Number(std),
      division: division.toUpperCase()
    }).sort({ rollNo: 1 });

    // Calculate month date range
    const startOfMonth = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
    const endOfMonth = new Date(Date.UTC(Number(year), Number(month), 0, 23, 59, 59, 999));

    // Get attendance records in range
    const attendanceSheets = await Attendance.find({
      class: Number(std),
      division: division.toUpperCase(),
      date: { $gte: startOfMonth, $lte: endOfMonth }
    });

    const totalDays = attendanceSheets.length;

    // Build statistics
    const reportData = students.map((student) => {
      let present = 0;
      let absent = 0;
      let leave = 0;

      attendanceSheets.forEach((sheet) => {
        const record = sheet.records.find(
          (r) => r.studentId.toString() === student._id.toString()
        );
        if (record) {
          if (record.status === 'P') present++;
          else if (record.status === 'A') absent++;
          else if (record.status === 'L') leave++;
        }
      });

      const attendancePercentage = totalDays > 0 ? Math.round((present / totalDays) * 100) : 100;

      return {
        student: {
          id: student._id,
          name: student.name,
          rollNo: student.rollNo,
          grNo: student.grNo
        },
        present,
        absent,
        leave,
        totalDays,
        percentage: attendancePercentage
      };
    });

    // Get all sheets with physical uploads in this month
    const uploadedSheets = attendanceSheets
      .filter((sheet) => sheet.physicalSheetUrl)
      .map((sheet) => ({
        date: sheet.date,
        physicalSheetUrl: sheet.physicalSheetUrl
      }));

    res.status(200).json({
      success: true,
      data: {
        totalDays,
        month: Number(month),
        year: Number(year),
        report: reportData,
        uploadedSheets
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Upload physical attendance sheet
// @route   POST /api/attendance/upload
// @access  Private
exports.uploadPhysicalSheet = async (req, res) => {
  try {
    const { date, class: std, division } = req.body;

    if (!date || !std || !division) {
      return res.status(400).json({ success: false, error: 'Please provide date, class and division' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Please upload a physical sheet file' });
    }

    const attendanceDate = normalizeDate(date);
    const fileUrl = `/uploads/attendance/${req.file.filename}`;

    // Find and update or create
    let attendance = await Attendance.findOne({
      date: attendanceDate,
      class: Number(std),
      division: division.toUpperCase()
    });

    if (attendance) {
      attendance.physicalSheetUrl = fileUrl;
      await attendance.save();
    } else {
      attendance = await Attendance.create({
        date: attendanceDate,
        class: Number(std),
        division: division.toUpperCase(),
        records: [], // Empty records since we're just uploading the physical scan
        physicalSheetUrl: fileUrl
      });
    }

    res.status(200).json({ success: true, data: attendance });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
