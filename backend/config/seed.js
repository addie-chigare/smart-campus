const mongoose = require('mongoose');
const User = require('../models/User');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const Exam = require('../models/Exam');
const Marks = require('../models/Marks');
const Attendance = require('../models/Attendance');

const seedDatabase = async () => {
  try {
    // Check if we already have users
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      console.log('Database already has users. Skipping seeding.');
      return;
    }

    console.log('Seeding Database with high-fidelity school data...');

    // 1. Seed Subjects for Class 5 and Class 9
    const subjectsToSeed = [
      // Class 5
      { class: 5, subjectName: 'Marathi', maxMarks: 100, minPassingMarks: 35 },
      { class: 5, subjectName: 'English', maxMarks: 100, minPassingMarks: 35 },
      { class: 5, subjectName: 'Mathematics', maxMarks: 100, minPassingMarks: 35 },
      { class: 5, subjectName: 'EVS', maxMarks: 100, minPassingMarks: 35 },
      { class: 5, subjectName: 'Art & Craft', maxMarks: 50, minPassingMarks: 18 },
      { class: 5, subjectName: 'Physical Education', maxMarks: 50, minPassingMarks: 18 },

      // Class 9
      { class: 9, subjectName: 'Mathematics Algebra', maxMarks: 100, minPassingMarks: 35 },
      { class: 9, subjectName: 'Mathematics Geometry', maxMarks: 100, minPassingMarks: 35 },
      { class: 9, subjectName: 'Science & Technology', maxMarks: 100, minPassingMarks: 35 },
      { class: 9, subjectName: 'English Third Language', maxMarks: 100, minPassingMarks: 35 },
      { class: 9, subjectName: 'Social Science History', maxMarks: 100, minPassingMarks: 35 }
    ];

    const seededSubjects = [];
    for (const sub of subjectsToSeed) {
      let doc = await Subject.findOne({ class: sub.class, subjectName: sub.subjectName });
      if (!doc) {
        doc = await Subject.create(sub);
      }
      seededSubjects.push(doc);
    }
    console.log('Seeded standard subjects.');

    // Get specific Subject IDs for Class 5
    const class5Math = seededSubjects.find(s => s.class === 5 && s.subjectName === 'Mathematics');
    const class5English = seededSubjects.find(s => s.class === 5 && s.subjectName === 'English');
    const class5Evs = seededSubjects.find(s => s.class === 5 && s.subjectName === 'EVS');

    // 2. Seed Users
    // Principal (Full Admin)
    const principal = await User.create({
      name: 'Dr. Ramesh Patil (Principal)',
      email: 'principal@school.com',
      password: '123456',
      role: 'Principal',
      isStudentDataManager: true,
      isExamInCharge: true
    });

    // Clerk (Student Data & Attendance Sheet Uploads)
    const clerk = await User.create({
      name: 'Shri. Anil Shinde (Clerk)',
      email: 'clerk@school.com',
      password: '123456',
      role: 'Clerk',
      isStudentDataManager: true,
      isExamInCharge: false
    });

    // Class Teacher (Class 5-A)
    const classTeacher = await User.create({
      name: 'Mrs. Smita Kulkarni (Class Teacher 5-A)',
      email: 'classteacher@school.com',
      password: '123456',
      role: 'Teacher',
      assignedClass: { class: 5, division: 'A' },
      assignedSubjects: [
        { class: 5, division: 'A', subjectId: class5English._id }
      ],
      isStudentDataManager: false,
      isExamInCharge: false
    });

    // Subject Teacher (Mathematics & EVS for Class 5-A)
    const subjectTeacher = await User.create({
      name: 'Mr. Vijay Jadhav (Math/Sci Teacher)',
      email: 'subjectteacher@school.com',
      password: '123456',
      role: 'Teacher',
      assignedClass: null,
      assignedSubjects: [
        { class: 5, division: 'A', subjectId: class5Math._id },
        { class: 5, division: 'A', subjectId: class5Evs._id }
      ],
      isStudentDataManager: false,
      isExamInCharge: false
    });

    // Student Data Manager (Authorized Teacher)
    const dataManager = await User.create({
      name: 'Mrs. Rohini Joshi (Student Data Manager)',
      email: 'datamanager@school.com',
      password: '123456',
      role: 'Teacher',
      isStudentDataManager: true,
      isExamInCharge: false
    });

    // Normal Teacher (No specific assignments)
    const defaultTeacher = await User.create({
      name: 'Mrs. Sunita Deshmukh',
      email: 'teacher@school.com',
      password: '123456',
      role: 'Teacher'
    });

    console.log('Seeded users (Principal, Clerk, Class Teacher, Subject Teacher, Data Manager).');

    // 3. Seed Students
    // Class 5-A Students
    const class5Students = [
      { name: 'Aarav Sharma', rollNo: 1, dob: new Date('2016-05-15'), class: 5, division: 'A', grNo: 'GR10001' },
      { name: 'Ananya Patil', rollNo: 2, dob: new Date('2016-08-20'), class: 5, division: 'A', grNo: 'GR10002' },
      { name: 'Rohan Joshi', rollNo: 3, dob: new Date('2016-12-05'), class: 5, division: 'A', grNo: 'GR10003' },
      { name: 'Sai Kulkarni', rollNo: 4, dob: new Date('2017-02-14'), class: 5, division: 'A', grNo: 'GR10004' },
      { name: 'Tanvi Deshmukh', rollNo: 5, dob: new Date('2016-10-10'), class: 5, division: 'A', grNo: 'GR10005', status: 'Transferred', tcNo: 'TC-2026-001', tcDate: new Date('2026-05-20'), tcRemarks: 'Moved to another city.' }
    ];

    // Class 9-A Students
    const class9Students = [
      { name: 'Aditya Jadhav', rollNo: 1, dob: new Date('2012-04-12'), class: 9, division: 'A', grNo: 'GR20001' },
      { name: 'Priya Shinde', rollNo: 2, dob: new Date('2012-07-22'), class: 9, division: 'A', grNo: 'GR20002' },
      { name: 'Rohit Chavan', rollNo: 3, dob: new Date('2012-11-30'), class: 9, division: 'A', grNo: 'GR20003' }
    ];

    const seeded5Students = [];
    for (const s of class5Students) {
      const doc = await Student.create(s);
      seeded5Students.push(doc);
    }

    const seeded9Students = [];
    for (const s of class9Students) {
      const doc = await Student.create(s);
      seeded9Students.push(doc);
    }
    console.log('Seeded student roster.');

    // 4. Seed Exams
    const exam5 = await Exam.create({
      examName: 'First Term Examination',
      class: 5,
      year: '2026-2027',
      isActive: true
    });

    const exam9 = await Exam.create({
      examName: 'Annual Board Assessment',
      class: 9,
      year: '2025-2026',
      isActive: true
    });
    console.log('Seeded examinations.');

    // 5. Seed Marks
    // Standard 5-A Marks (Calculates ABC grades)
    // Aarav Sharma - High scorer (Pass)
    await Marks.create({
      studentId: seeded5Students[0]._id,
      examId: exam5._id,
      subjectMarks: [
        { subjectId: class5English._id, marksObtained: 85 },
        { subjectId: class5Math._id, marksObtained: 92 },
        { subjectId: class5Evs._id, marksObtained: 88 }
      ],
      totalMarks: 265,
      percentage: 88.33,
      grade: 'A',
      result: 'Pass'
    });

    // Ananya Patil - Average (Pass)
    await Marks.create({
      studentId: seeded5Students[1]._id,
      examId: exam5._id,
      subjectMarks: [
        { subjectId: class5English._id, marksObtained: 62 },
        { subjectId: class5Math._id, marksObtained: 68 },
        { subjectId: class5Evs._id, marksObtained: 65 }
      ],
      totalMarks: 195,
      percentage: 65.0,
      grade: 'B',
      result: 'Pass'
    });

    // Rohan Joshi - Failed math (Fail)
    await Marks.create({
      studentId: seeded5Students[2]._id,
      examId: exam5._id,
      subjectMarks: [
        { subjectId: class5English._id, marksObtained: 45 },
        { subjectId: class5Math._id, marksObtained: 28 }, // Fail (<35)
        { subjectId: class5Evs._id, marksObtained: 55 }
      ],
      totalMarks: 128,
      percentage: 42.67,
      grade: 'C',
      result: 'Fail'
    });

    // Standard 9 Marks (Calculates percentage)
    const class9MathAlg = seededSubjects.find(s => s.class === 9 && s.subjectName === 'Mathematics Algebra');
    const class9MathGeo = seededSubjects.find(s => s.class === 9 && s.subjectName === 'Mathematics Geometry');
    const class9Science = seededSubjects.find(s => s.class === 9 && s.subjectName === 'Science & Technology');
    const class9English3 = seededSubjects.find(s => s.class === 9 && s.subjectName === 'English Third Language');

    // Aditya Jadhav (Pass)
    await Marks.create({
      studentId: seeded9Students[0]._id,
      examId: exam9._id,
      subjectMarks: [
        { subjectId: class9MathAlg._id, marksObtained: 78 },
        { subjectId: class9MathGeo._id, marksObtained: 82 },
        { subjectId: class9Science._id, marksObtained: 75 },
        { subjectId: class9English3._id, marksObtained: 70 }
      ],
      totalMarks: 305,
      percentage: 76.25,
      result: 'Pass'
    });
    console.log('Seeded exam marks.');

    // 6. Seed Attendance (Class 5-A)
    // Make daily attendance sheets for June 5 and June 6
    const makeAttendanceRecord = (dateStr) => {
      const records = seeded5Students
        .filter(s => s.status === 'Active') // Active students only
        .map((s, idx) => ({
          studentId: s._id,
          status: idx === 2 ? 'A' : (idx === 3 ? 'L' : 'P') // Rohan is Absent, Sai is on Leave, others Present
        }));

      return {
        date: new Date(dateStr),
        class: 5,
        division: 'A',
        records
      };
    };

    await Attendance.create(makeAttendanceRecord('2026-06-05T00:00:00.000Z'));
    await Attendance.create(makeAttendanceRecord('2026-06-06T00:00:00.000Z'));
    console.log('Seeded historical class attendance.');

    console.log('Database successfully seeded!');
  } catch (error) {
    console.error('Seeding Error:', error.message);
  }
};

module.exports = seedDatabase;
