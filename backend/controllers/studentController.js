const Student = require('../models/Student');

// Helper to check if user has write access to Student Master Data
const canWriteStudentData = (user) => {
  return (
    user.role === 'Principal' ||
    user.role === 'Clerk' ||
    user.isStudentDataManager === true
  );
};

// Helper to check if user has read access to Student Master Data
const canReadStudentData = (user) => {
  return (
    user.role === 'Principal' ||
    user.role === 'Clerk' ||
    user.isStudentDataManager === true ||
    (user.role === 'Teacher' && user.assignedClass && user.assignedClass.class)
  );
};

// @desc    Get all students
// @route   GET /api/students
// @access  Private
exports.getStudents = async (req, res) => {
  try {
    if (!canReadStudentData(req.user)) {
      return res.status(403).json({ success: false, error: 'Not authorized to access student master data' });
    }

    const query = {};

    // If Class Teacher (and not Principal/Clerk/Data Manager), restrict to their assigned class
    const isPrincipalOrClerkOrDM = req.user.role === 'Principal' || req.user.role === 'Clerk' || req.user.isStudentDataManager;
    if (!isPrincipalOrClerkOrDM && req.user.role === 'Teacher' && req.user.assignedClass) {
      query.class = Number(req.user.assignedClass.class);
      query.division = req.user.assignedClass.division.toUpperCase();
    } else {
      // Respect query parameters for admin/clerk
      if (req.query.class) query.class = Number(req.query.class);
      if (req.query.division) query.division = req.query.division.toUpperCase();
    }

    // Default to show active students unless explicitly asking for transferred ones
    if (req.query.includeTransferred !== 'true') {
      query.status = 'Active';
    }

    const students = await Student.find(query).sort({ rollNo: 1 });

    res.status(200).json({
      success: true,
      count: students.length,
      data: students
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get single student
// @route   GET /api/students/:id
// @access  Private
exports.getStudentById = async (req, res) => {
  try {
    if (!canReadStudentData(req.user)) {
      return res.status(403).json({ success: false, error: 'Not authorized to access student master data' });
    }

    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    // Class Teacher check
    const isPrincipalOrClerkOrDM = req.user.role === 'Principal' || req.user.role === 'Clerk' || req.user.isStudentDataManager;
    if (!isPrincipalOrClerkOrDM && req.user.role === 'Teacher' && req.user.assignedClass) {
      if (student.class !== req.user.assignedClass.class || student.division !== req.user.assignedClass.division.toUpperCase()) {
        return res.status(403).json({ success: false, error: 'Not authorized to view students outside your assigned class' });
      }
    }

    res.status(200).json({ success: true, data: student });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Create new student
// @route   POST /api/students
// @access  Private
exports.createStudent = async (req, res) => {
  try {
    if (!canWriteStudentData(req.user)) {
      return res.status(403).json({ success: false, error: 'Not authorized to modify student master data' });
    }

    const { name, rollNo, dob, class: std, division, grNo } = req.body;

    // Check for duplicate grNo
    const grExists = await Student.findOne({ grNo });
    if (grExists) {
      return res.status(400).json({ success: false, error: `Student with GR No ${grNo} already exists` });
    }

    // Check for duplicate Roll No in the same Class & Division
    const rollExists = await Student.findOne({ class: std, division: division.toUpperCase(), rollNo, status: 'Active' });
    if (rollExists) {
      return res.status(400).json({ success: false, error: `Roll No ${rollNo} is already assigned to active student in Class ${std}-${division}` });
    }

    const student = await Student.create({
      name,
      rollNo,
      dob,
      class: std,
      division,
      grNo
    });

    res.status(201).json({ success: true, data: student });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Update student
// @route   PUT /api/students/:id
// @access  Private
exports.updateStudent = async (req, res) => {
  try {
    if (!canWriteStudentData(req.user)) {
      return res.status(403).json({ success: false, error: 'Not authorized to modify student master data' });
    }

    const { name, rollNo, dob, class: std, division, grNo } = req.body;

    // Check if other student has the same grNo
    if (grNo) {
      const grExists = await Student.findOne({ grNo, _id: { $ne: req.params.id } });
      if (grExists) {
        return res.status(400).json({ success: false, error: `GR No ${grNo} is already in use by another student` });
      }
    }

    // Check if other student has the same rollNo in this class/division
    if (std && division && rollNo) {
      const rollExists = await Student.findOne({
        class: std,
        division: division.toUpperCase(),
        rollNo,
        status: 'Active',
        _id: { $ne: req.params.id }
      });
      if (rollExists) {
        return res.status(400).json({ success: false, error: `Roll No ${rollNo} is already assigned to active student in Class ${std}-${division}` });
      }
    }

    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { name, rollNo, dob, class: std, division, grNo },
      { new: true, runValidators: true }
    );

    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    res.status(200).json({ success: true, data: student });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Delete student
// @route   DELETE /api/students/:id
// @access  Private
exports.deleteStudent = async (req, res) => {
  try {
    if (!canWriteStudentData(req.user)) {
      return res.status(403).json({ success: false, error: 'Not authorized to modify student master data' });
    }

    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Issue Transfer Certificate (TC)
// @route   PUT /api/students/:id/issue-tc
// @access  Private
exports.issueTransferCertificate = async (req, res) => {
  try {
    if (!canWriteStudentData(req.user)) {
      return res.status(403).json({ success: false, error: 'Not authorized to modify student master data' });
    }

    const { tcNo, tcDate, tcRemarks } = req.body;

    if (!tcNo || !tcDate) {
      return res.status(400).json({ success: false, error: 'Please provide TC Number and TC Date' });
    }

    const student = await Student.findByIdAndUpdate(
      req.params.id,
      {
        status: 'Transferred',
        tcNo,
        tcDate: new Date(tcDate),
        tcRemarks: tcRemarks || ''
      },
      { new: true }
    );

    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    res.status(200).json({ success: true, data: student });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Bulk upload students (Excel / CSV)
// @route   POST /api/students/bulk
// @access  Private
exports.bulkCreateStudents = async (req, res) => {
  try {
    if (!canWriteStudentData(req.user)) {
      return res.status(403).json({ success: false, error: 'Not authorized to modify student master data' });
    }

    const { students } = req.body;

    if (!students || !Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ success: false, error: 'Please provide an array of students' });
    }

    const createdStudents = [];
    const errors = [];

    for (let i = 0; i < students.length; i++) {
      const s = students[i];
      try {
        // Validation
        if (!s.name || !s.rollNo || !s.dob || !s.class || !s.division || !s.grNo) {
          throw new Error(`Row ${i + 1}: Missing required student fields`);
        }

        // Check duplicates
        const grExists = await Student.findOne({ grNo: s.grNo });
        if (grExists) {
          throw new Error(`Row ${i + 1}: GR No ${s.grNo} is already assigned to ${grExists.name}`);
        }

        const rollExists = await Student.findOne({
          class: Number(s.class),
          division: s.division.toUpperCase(),
          rollNo: Number(s.rollNo),
          status: 'Active'
        });
        if (rollExists) {
          throw new Error(`Row ${i + 1}: Roll No ${s.rollNo} is already assigned in Class ${s.class}-${s.division}`);
        }

        // Create student
        const student = await Student.create({
          name: s.name,
          rollNo: Number(s.rollNo),
          dob: new Date(s.dob),
          class: Number(s.class),
          division: s.division.toUpperCase(),
          grNo: s.grNo
        });
        createdStudents.push(student);
      } catch (err) {
        errors.push(err.message);
      }
    }

    if (errors.length > 0 && createdStudents.length === 0) {
      return res.status(400).json({ success: false, errors });
    }

    res.status(200).json({
      success: true,
      count: createdStudents.length,
      data: createdStudents,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
