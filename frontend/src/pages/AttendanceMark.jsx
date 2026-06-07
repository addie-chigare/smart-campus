import React, { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Card, Form, Table, Button, Alert } from 'react-bootstrap';
import axios from 'axios';
import { SyncContext } from '../context/SyncContext';
import { saveUnsyncedAttendance } from '../services/indexedDB';
import { Check, X, ShieldAlert, Save, Upload } from 'lucide-react';

const AttendanceMark = () => {
  const { isOnline } = useContext(SyncContext);

  const [selectedClass, setSelectedClass] = useState('1');
  const [selectedDivision, setSelectedDivision] = useState('A');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [loading, setLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState({ type: '', message: '' });

  // Physical sheet upload states
  const [physicalSheetUrl, setPhysicalSheetUrl] = useState('');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Fetch students and check for existing attendance sheet
  const loadAttendanceSheet = async () => {
    setLoading(true);
    setSaveStatus({ type: '', message: '' });
    try {
      // 1. Load students roster
      let studentList = [];
      if (isOnline) {
        const studentRes = await axios.get(`/api/students?class=${selectedClass}&division=${selectedDivision}`);
        studentList = studentRes.data.data;
        setStudents(studentList);
      } else {
        // Fallback: search localStorage if students were stored
        const localStudents = localStorage.getItem(`students-${selectedClass}-${selectedDivision}`);
        if (localStudents) {
          studentList = JSON.parse(localStudents);
          setStudents(studentList);
        } else {
          setStudents([]);
          setSaveStatus({
            type: 'warning',
            message: 'Operating offline. We could not find a cached roster for this class. Try listing students online first.'
          });
          setLoading(false);
          return;
        }
      }

      // Cash students roster locally for offline fallback
      if (studentList.length > 0) {
        localStorage.setItem(`students-${selectedClass}-${selectedDivision}`, JSON.stringify(studentList));
      }

      // 2. Load existing attendance sheet
      let existingSheet = null;
      if (isOnline) {
        const sheetRes = await axios.get(`/api/attendance/sheet?date=${selectedDate}&class=${selectedClass}&division=${selectedDivision}`);
        existingSheet = sheetRes.data.data;
      }

      // Initialize records
      const initialRecords = {};
      studentList.forEach(student => {
        initialRecords[student._id] = 'P'; // Default is Present
      });

      if (existingSheet) {
        if (existingSheet.records) {
          existingSheet.records.forEach(rec => {
            initialRecords[rec.studentId] = rec.status;
          });
        }
        setPhysicalSheetUrl(existingSheet.physicalSheetUrl || '');
      } else {
        setPhysicalSheetUrl('');
      }

      setAttendanceRecords(initialRecords);
    } catch (err) {
      console.error(err);
      setSaveStatus({ type: 'danger', message: 'Failed to load attendance parameters' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendanceSheet();
  }, [selectedClass, selectedDivision, selectedDate, isOnline]);

  const handleStatusChange = (studentId, status) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleSaveAttendance = async () => {
    setSaveStatus({ type: '', message: '' });
    
    const recordsArray = Object.entries(attendanceRecords).map(([studentId, status]) => ({
      studentId,
      status
    }));

    const payload = {
      date: selectedDate,
      class: Number(selectedClass),
      division: selectedDivision.toUpperCase(),
      records: recordsArray
    };

    if (isOnline) {
      try {
        const res = await axios.post('/api/attendance/mark', payload);
        if (res.data.success) {
          setSaveStatus({ type: 'success', message: 'Daily attendance marked successfully!' });
        }
      } catch (err) {
        setSaveStatus({ type: 'danger', message: err.response?.data?.error || 'Failed to submit attendance' });
      }
    } else {
      // Offline mode: Queue to IndexedDB!
      try {
        await saveUnsyncedAttendance(payload);
        setSaveStatus({
          type: 'warning',
          message: 'Saved offline! Attendance recorded locally. It will automatically sync to Atlas once internet is restored.'
        });
      } catch (err) {
        setSaveStatus({ type: 'danger', message: `IndexedDB Error: ${err.message}` });
      }
    }
  };

  const countStatus = (statusVal) => {
    return Object.values(attendanceRecords).filter(v => v === statusVal).length;
  };

  const handleUploadPhysicalSheet = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadLoading(true);
    setUploadError('');
    setSaveStatus({ type: '', message: '' });

    const formData = new FormData();
    formData.append('physicalSheet', file);
    formData.append('date', selectedDate);
    formData.append('class', selectedClass);
    formData.append('division', selectedDivision);

    try {
      const res = await axios.post('/api/attendance/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      if (res.data.success) {
        setPhysicalSheetUrl(res.data.data.physicalSheetUrl);
        setSaveStatus({ type: 'success', message: 'Physical attendance sheet uploaded successfully!' });
      }
    } catch (err) {
      setUploadError(err.response?.data?.error || 'Failed to upload physical attendance sheet. Only JPG, JPEG, PNG, or PDF up to 5MB are allowed.');
    } finally {
      setUploadLoading(false);
    }
  };

  return (
    <Container>
      <Row className="mb-4">
        <Col>
          <h1 className="display-6 font-heading text-white">Mark Attendance</h1>
          <p className="text-muted">Take roll calls, view registers and record present, absent, or leave tallies.</p>
        </Col>
      </Row>

      {/* Selector card */}
      <Card className="premium-card p-3 mb-4">
        <Row className="g-3 align-items-center">
          <Col md={3}>
            <Form.Group>
              <Form.Label>Standard</Form.Label>
              <Form.Select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => (
                  <option key={c} value={c}>Standard {c}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Division</Form.Label>
              <Form.Select value={selectedDivision} onChange={(e) => setSelectedDivision(e.target.value)}>
                {['A', 'B', 'C', 'D'].map((d) => (
                  <option key={d} value={d}>Division {d}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group>
              <Form.Label>Roll Date</Form.Label>
              <Form.Control type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
            </Form.Group>
          </Col>
        </Row>
      </Card>

      {/* Offline Alert Banner */}
      {!isOnline && (
        <Alert variant="warning" className="d-flex align-items-center gap-3">
          <ShieldAlert size={24} />
          <div>
            <strong>Offline Mode Detected!</strong> You can safely record and save attendance. Changes are stored in your device and will sync automatically.
          </div>
        </Alert>
      )}

      {saveStatus.message && (
        <Alert variant={saveStatus.type}>{saveStatus.message}</Alert>
      )}

      {/* Premium Columns Layout */}
      <Row className="g-4">
        {/* Attendance Grid */}
        <Col lg={8}>
          <Card className="premium-card p-4 h-100">
            {loading ? (
              <div className="text-center py-5 text-muted">Fetching roll registers...</div>
            ) : students.length === 0 ? (
              <div className="text-center py-5 text-muted">
                No students enrolled in Class {selectedClass}-{selectedDivision}. Configure students roster first.
              </div>
            ) : (
              <div>
                {/* Quick summary stats */}
                <div className="d-flex gap-3 mb-4 flex-wrap text-white">
                  <div className="px-3 py-2 rounded bg-opacity-20 border border-success text-success" style={{ background: 'rgba(16,185,129,0.1)' }}>
                    Present: <strong>{countStatus('P')}</strong>
                  </div>
                  <div className="px-3 py-2 rounded bg-opacity-20 border border-danger text-danger" style={{ background: 'rgba(239,68,68,0.1)' }}>
                    Absent: <strong>{countStatus('A')}</strong>
                  </div>
                  <div className="px-3 py-2 rounded bg-opacity-20 border border-warning text-warning" style={{ background: 'rgba(245,158,11,0.1)' }}>
                    Leave: <strong>{countStatus('L')}</strong>
                  </div>
                  <div className="ms-auto align-self-center text-muted small">
                    Class strength: {students.length}
                  </div>
                </div>

                <div className="table-responsive">
                  <Table className="table-premium">
                    <thead>
                      <tr>
                        <th>Roll No</th>
                        <th>Student Name</th>
                        <th>GR Number</th>
                        <th className="text-center" style={{ width: '280px' }}>Mark Attendance Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((student) => {
                        const currentStatus = attendanceRecords[student._id] || 'P';
                        return (
                          <tr key={student._id}>
                            <td className="fw-bold text-primary">{student.rollNo}</td>
                            <td className="fw-bold">{student.name}</td>
                            <td className="text-muted">{student.grNo}</td>
                            <td>
                              <div className="d-flex justify-content-center gap-2">
                                <Button
                                  variant={currentStatus === 'P' ? 'success' : 'outline-secondary'}
                                  size="sm"
                                  className="px-3 d-flex align-items-center gap-1"
                                  onClick={() => handleStatusChange(student._id, 'P')}
                                >
                                  <Check size={14} /> Present
                                </Button>
                                <Button
                                  variant={currentStatus === 'A' ? 'danger' : 'outline-secondary'}
                                  size="sm"
                                  className="px-3 d-flex align-items-center gap-1"
                                  onClick={() => handleStatusChange(student._id, 'A')}
                                >
                                  <X size={14} /> Absent
                                </Button>
                                <Button
                                  variant={currentStatus === 'L' ? 'warning' : 'outline-secondary'}
                                  size="sm"
                                  className="px-3"
                                  onClick={() => handleStatusChange(student._id, 'L')}
                                >
                                  Leave
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </div>

                <hr className="my-4 border-secondary border-opacity-30" />

                <div className="d-flex justify-content-end">
                  <Button
                    variant="primary"
                    onClick={handleSaveAttendance}
                    className="btn-premium-primary d-flex align-items-center gap-2 px-4"
                  >
                    <Save size={18} /> Save Attendance Records
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </Col>

        {/* Physical Sheet Upload Card */}
        <Col lg={4}>
          <Card className="premium-card p-4 h-100">
            <h3 className="h5 text-white mb-3 d-flex align-items-center gap-2">
              <Upload size={18} className="text-primary" /> Physical Sheet Scan
            </h3>
            <p className="text-muted small">
              Upload a scanned copy, photo (JPG, PNG), PDF, Word (DOC/DOCX), or Excel (XLS/XLSX) sheet for this date.
            </p>

            {uploadError && <Alert variant="danger" className="small py-2">{uploadError}</Alert>}

            {isOnline ? (
              <Form.Group className="mb-4">
                <Form.Label className="btn btn-premium-secondary btn-sm w-100 text-center cursor-pointer m-0">
                  {uploadLoading ? 'Uploading scan...' : 'Upload Sheet Scan'}
                  <Form.Control
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx"
                    onChange={handleUploadPhysicalSheet}
                    style={{ display: 'none' }}
                    disabled={uploadLoading}
                  />
                </Form.Label>
              </Form.Group>
            ) : (
              <Alert variant="warning" className="small py-2">
                Offline. Connect to the internet to upload physical sheets.
              </Alert>
            )}

            {physicalSheetUrl ? (
              <div className="mt-2 text-center">
                <span className="text-success small d-block mb-3 fw-bold">✓ Physical Sheet Uploaded</span>
                {/\.(pdf|doc|docx|xls|xlsx)$/i.test(physicalSheetUrl) ? (
                  <a
                    href={physicalSheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline-info btn-sm w-100"
                  >
                    View / Download Document ({physicalSheetUrl.split('.').pop().toUpperCase()})
                  </a>
                ) : (
                  <div 
                    className="rounded overflow-hidden border border-secondary border-opacity-30 position-relative group"
                    style={{ maxHeight: '250px' }}
                  >
                    <img 
                      src={physicalSheetUrl} 
                      alt="Physical Attendance Sheet" 
                      className="img-fluid w-100 h-100 object-fit-cover" 
                      style={{ filter: 'brightness(0.95)' }}
                    />
                    <a
                      href={physicalSheetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-dark btn-sm position-absolute start-50 top-50 translate-middle opacity-90"
                    >
                      Open Full Size Image
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-4 border border-dashed border-secondary border-opacity-35 rounded text-muted small">
                No physical sheet uploaded for this class & date.
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default AttendanceMark;
