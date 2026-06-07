import React, { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Card, Form, Table, Button, Modal, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { SyncContext } from '../context/SyncContext';
import { saveUnsyncedMarks } from '../services/indexedDB';
import { PlusCircle, Award, Database, FileText, CheckCircle2 } from 'lucide-react';

const MarksEntry = () => {
  const { isOnline } = useContext(SyncContext);
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedDivision, setSelectedDivision] = useState('A');

  const [subjects, setSubjects] = useState([]);
  const [studentMarksList, setStudentMarksList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Marks Entry Modal States
  const [showModal, setShowModal] = useState(false);
  const [activeStudent, setActiveStudent] = useState(null);
  const [scoresInput, setScoresInput] = useState({}); // { subjectId: score }
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');

  // Initial lookup for active exams
  const fetchExams = async () => {
    try {
      if (isOnline) {
        const res = await axios.get('/api/exams');
        setExams(res.data.data);
        if (res.data.data.length > 0) {
          setSelectedExamId(res.data.data[0]._id);
        }
      } else {
        // Retrieve cached exams from localStorage
        const cachedExams = localStorage.getItem('exams-cache');
        if (cachedExams) {
          const list = JSON.parse(cachedExams);
          setExams(list);
          if (list.length > 0) {
            setSelectedExamId(list[0]._id);
          }
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchExams();
  }, [isOnline]);

  const fetchMarksSheetData = async () => {
    if (!selectedExamId || !selectedDivision) return;
    setLoading(true);
    setError('');
    try {
      // 1. Get Exam Details to know the standard
      const activeExam = exams.find(e => e._id === selectedExamId);
      if (!activeExam) return;

      // Cache exams list to localStorage for offline fallback
      localStorage.setItem('exams-cache', JSON.stringify(exams));

      // 2. Fetch Subjects and Marks Grid in parallel (if online)
      if (isOnline) {
        const [subRes, gridRes] = await Promise.all([
          axios.get(`/api/subjects?class=${activeExam.class}`),
          axios.get(`/api/marks/exam/${selectedExamId}?division=${selectedDivision}`)
        ]);

        setSubjects(subRes.data.data);
        setStudentMarksList(gridRes.data.data);

        // Cache roster grid locally
        localStorage.setItem(`subjects-${activeExam.class}`, JSON.stringify(subRes.data.data));
        localStorage.setItem(`grid-${selectedExamId}-${selectedDivision}`, JSON.stringify(gridRes.data.data));
      } else {
        // Fetch from local cache fallback
        const localSubs = localStorage.getItem(`subjects-${activeExam.class}`);
        const localGrid = localStorage.getItem(`grid-${selectedExamId}-${selectedDivision}`);
        
        if (localSubs && localGrid) {
          setSubjects(JSON.parse(localSubs));
          setStudentMarksList(JSON.parse(localGrid));
        } else {
          setError('Offline Mode. We could not find offline data for this class. Make sure to load this grid online first.');
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to aggregate class marks sheet');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarksSheetData();
  }, [selectedExamId, selectedDivision, exams, isOnline]);

  const handleOpenMarksModal = (item) => {
    setActiveStudent(item.student);
    setModalError('');
    setModalSuccess('');

    // Pre-populate existing scores if they exist
    const initialScores = {};
    subjects.forEach((sub) => {
      const match = item.marks?.subjectMarks?.find((m) => m.subjectId === sub._id);
      initialScores[sub._id] = match ? match.marksObtained.toString() : '';
    });
    setScoresInput(initialScores);
    setShowModal(true);
  };

  const handleScoreChange = (subjectId, value) => {
    setScoresInput((prev) => ({
      ...prev,
      [subjectId]: value
    }));
  };

  const handleSaveScores = async (e) => {
    e.preventDefault();
    setModalError('');
    setModalSuccess('');

    const subjectMarksArray = Object.entries(scoresInput).map(([subjectId, marksObtained]) => ({
      subjectId,
      marksObtained: Number(marksObtained)
    }));

    const payload = {
      studentId: activeStudent.id,
      examId: selectedExamId,
      subjectMarks: subjectMarksArray
    };

    if (isOnline) {
      try {
        const res = await axios.post('/api/marks/enter', payload);
        if (res.data.success) {
          setModalSuccess('Student marks saved successfully!');
          fetchMarksSheetData();
          setTimeout(() => setShowModal(false), 1000);
        }
      } catch (err) {
        setModalError(err.response?.data?.error || 'Failed to save student scores');
      }
    } else {
      // Offline mode: save to IndexedDB!
      try {
        await saveUnsyncedMarks(payload);
        setModalSuccess('Marks saved offline! Changes will sync to Atlas automatically.');
        
        // Optimistically update the UI grid locally
        setStudentMarksList(prev => prev.map(item => {
          if (item.student.id === activeStudent.id) {
            // Compute total & mock percentage for immediate offline feedback
            const total = subjectMarksArray.reduce((s, x) => s + x.marksObtained, 0);
            return {
              ...item,
              marks: {
                totalMarks: total,
                result: 'Pass (Offline)',
                subjectMarks: subjectMarksArray
              }
            };
          }
          return item;
        }));

        setTimeout(() => setShowModal(false), 1200);
      } catch (err) {
        setModalError(`Offline Storage Error: ${err.message}`);
      }
    }
  };

  const handleViewMarksheet = (studentId) => {
    navigate(`/marksheet/${studentId}?examId=${selectedExamId}`);
  };

  return (
    <Container>
      <Row className="mb-4">
        <Col>
          <h1 className="display-6 font-heading text-white">Academic Marks Entry</h1>
          <p className="text-muted">Enter student scores class-wise, run automated grade calculations, and generate marksheets.</p>
        </Col>
      </Row>

      {/* Selectors card */}
      <Card className="premium-card p-3 mb-4">
        <Row className="g-3 align-items-end">
          <Col md={5}>
            <Form.Group>
              <Form.Label>Select Exam Setup</Form.Label>
              <Form.Select value={selectedExamId} onChange={(e) => setSelectedExamId(e.target.value)}>
                {exams.length === 0 ? (
                  <option value="">No active exams. Configure one first.</option>
                ) : (
                  exams.map((ex) => (
                    <option key={ex._id} value={ex._id}>
                      {ex.examName} ({ex.year}) - Standard {ex.class}
                    </option>
                  ))
                )}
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
        </Row>
      </Card>

      {error && <Alert variant="warning">{error}</Alert>}

      {!isOnline && (
        <Alert variant="warning" className="d-flex align-items-center gap-2">
          <Database size={18} />
          Operating in offline mode. Student score entries will be queued in IndexedDB.
        </Alert>
      )}

      {/* Marks sheet grid */}
      <Card className="premium-card p-4">
        {loading ? (
          <div className="text-center py-5 text-muted">Aggregating marks sheet ledger...</div>
        ) : studentMarksList.length === 0 ? (
          <div className="text-center py-5 text-muted">
            No students found or no active exam configuration selected.
          </div>
        ) : (
          <div className="table-responsive">
            <Table className="table-premium">
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>Student Name</th>
                  <th>GR Number</th>
                  <th className="text-center">Recorded Status</th>
                  <th className="text-center">Total Score</th>
                  <th className="text-center">Overall Grade/Result</th>
                  <th className="text-center" style={{ width: '260px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {studentMarksList.map((item) => (
                  <tr key={item.student.id}>
                    <td className="fw-bold text-primary">{item.student.rollNo}</td>
                    <td className="fw-bold">{item.student.name}</td>
                    <td className="text-muted">{item.student.grNo}</td>
                    <td className="text-center">
                      {item.marks ? (
                        <span className="text-success small fw-bold d-flex align-items-center justify-content-center gap-1">
                          <CheckCircle2 size={14} /> Completed
                        </span>
                      ) : (
                        <span className="text-warning small fw-bold">Pending Marks</span>
                      )}
                    </td>
                    <td className="text-center fw-bold text-info">
                      {item.marks ? `${item.marks.totalMarks} marks` : '-'}
                    </td>
                    <td className="text-center fw-bold">
                      {item.marks ? (
                        <span
                          className={`badge ${
                            item.marks.result?.startsWith('Pass') ? 'bg-success' : 'bg-danger'
                          }`}
                        >
                          {item.marks.grade ? `Grade ${item.marks.grade}` : item.marks.result}
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>
                      <div className="d-flex justify-content-center gap-2">
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="d-flex align-items-center gap-1"
                          onClick={() => handleOpenMarksModal(item)}
                        >
                          <PlusCircle size={14} /> {item.marks ? 'Edit Marks' : 'Enter Marks'}
                        </Button>
                        <Button
                          variant="outline-info"
                          size="sm"
                          disabled={!item.marks || !isOnline}
                          className="d-flex align-items-center gap-1"
                          onClick={() => handleViewMarksheet(item.student.id)}
                        >
                          <FileText size={14} /> Marksheet
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </Card>

      {/* Marks Input Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton closeVariant="white">
          <Modal.Title className="text-white d-flex align-items-center gap-2">
            <Award size={22} className="text-primary" /> Mark Entry: {activeStudent?.name}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSaveScores}>
          <Modal.Body>
            {modalError && <Alert variant="danger">{modalError}</Alert>}
            {modalSuccess && <Alert variant="success">{modalSuccess}</Alert>}
            
            <p className="text-muted small mb-4">
              Enter academic scores out of maximum subject configurations. Double check criteria before saving.
            </p>

            {subjects.map((sub) => (
              <Form.Group className="mb-3" key={sub._id} controlId={`score-${sub._id}`}>
                <Row className="align-items-center">
                  <Col xs={7}>
                    <Form.Label className="mb-0 fw-bold">{sub.subjectName}</Form.Label>
                    <span className="d-block text-muted small">Max Marks: {sub.maxMarks} | Pass: {sub.minPassingMarks}</span>
                  </Col>
                  <Col xs={5}>
                    <Form.Control
                      type="number"
                      placeholder={`0 - ${sub.maxMarks}`}
                      min={0}
                      max={sub.maxMarks}
                      value={scoresInput[sub._id] || ''}
                      onChange={(e) => handleScoreChange(sub._id, e.target.value)}
                      required
                    />
                  </Col>
                </Row>
              </Form.Group>
            ))}

          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-light" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" className="btn-premium-primary">
              Save Academic Record
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default MarksEntry;
