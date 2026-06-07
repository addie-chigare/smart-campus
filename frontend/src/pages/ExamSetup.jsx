import React, { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, Alert } from 'react-bootstrap';
import axios from 'axios';
import { SyncContext } from '../context/SyncContext';
import { Settings, Sparkles, Plus, BookOpen, AlertCircle } from 'lucide-react';

const ExamSetup = () => {
  const { isOnline } = useContext(SyncContext);

  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedClass, setSelectedClass] = useState('1');

  // Exam Form
  const [examName, setExamName] = useState('Unit Test 1');
  const [examYear, setExamYear] = useState('2025-2026');
  const [examError, setExamError] = useState('');
  const [examSuccess, setExamSuccess] = useState('');

  // Subject Form
  const [subjectName, setSubjectName] = useState('');
  const [maxMarks, setMaxMarks] = useState('100');
  const [minPassingMarks, setMinPassingMarks] = useState('35');
  const [subjectError, setSubjectError] = useState('');
  const [subjectSuccess, setSubjectSuccess] = useState('');

  // General Page state
  const [loading, setLoading] = useState(false);
  const [seedStatus, setSeedStatus] = useState('');

  const fetchActiveConfig = async () => {
    setLoading(true);
    try {
      if (isOnline) {
        const [examRes, subjectRes] = await Promise.all([
          axios.get(`/api/exams?class=${selectedClass}`),
          axios.get(`/api/subjects?class=${selectedClass}`)
        ]);
        setExams(examRes.data.data);
        setSubjects(subjectRes.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveConfig();
  }, [selectedClass, isOnline]);

  const handleCreateExam = async (e) => {
    e.preventDefault();
    setExamError('');
    setExamSuccess('');

    try {
      const res = await axios.post('/api/exams', {
        examName,
        class: Number(selectedClass),
        year: examYear
      });
      if (res.data.success) {
        setExamSuccess('Exam configured successfully!');
        setExamName('Unit Test 1');
        fetchActiveConfig();
      }
    } catch (err) {
      setExamError(err.response?.data?.error || 'Failed to create exam');
    }
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    setSubjectError('');
    setSubjectSuccess('');

    try {
      const res = await axios.post('/api/subjects', {
        class: Number(selectedClass),
        subjectName,
        maxMarks: Number(maxMarks),
        minPassingMarks: Number(minPassingMarks)
      });
      if (res.data.success) {
        setSubjectSuccess('Subject added successfully!');
        setSubjectName('');
        fetchActiveConfig();
      }
    } catch (err) {
      setSubjectError(err.response?.data?.error || 'Failed to add subject');
    }
  };

  const handleSeedSubjects = async () => {
    setSeedStatus('Seeding...');
    try {
      const res = await axios.post('/api/subjects/seed');
      if (res.data.success) {
        setSeedStatus('Seeding finished!');
        fetchActiveConfig();
        setTimeout(() => setSeedStatus(''), 3000);
      }
    } catch (err) {
      setSeedStatus('Failed to seed default subjects');
    }
  };

  return (
    <Container>
      <Row className="align-items-center mb-4">
        <Col>
          <h1 className="display-6 font-heading text-white">Exam Setup & Parameters</h1>
          <p className="text-muted">Configure active examinations, subjects rosters, and default standards parameters.</p>
        </Col>
        <Col xs="auto">
          <Button
            variant="outline-info"
            onClick={handleSeedSubjects}
            disabled={!isOnline || seedStatus !== ''}
            className="d-flex align-items-center gap-2"
          >
            <Sparkles size={18} /> {seedStatus || 'Auto-Seed Standard Subjects'}
          </Button>
        </Col>
      </Row>

      <Row className="mb-4">
        <Col md={4}>
          <Card className="premium-card p-3">
            <Form.Group>
              <Form.Label className="fw-bold">Select Target Standard</Form.Label>
              <Form.Select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => (
                  <option key={c} value={c}>Standard {c}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Card>
        </Col>
      </Row>

      {!isOnline && (
        <Alert variant="warning" className="d-flex align-items-center gap-2 mb-4">
          <AlertCircle size={18} />
          Configuration panels are disabled while offline. Please connect to internet to modify exams or subjects.
        </Alert>
      )}

      <Row className="g-4">
        {/* Create Exam Panel */}
        <Col lg={6}>
          <Card className="premium-card p-4 mb-4">
            <h3 className="h4 text-white mb-3 d-flex align-items-center gap-2">
              <Settings size={20} className="text-primary" /> Configure Exam
            </h3>
            {examError && <Alert variant="danger">{examError}</Alert>}
            {examSuccess && <Alert variant="success">{examSuccess}</Alert>}
            
            <Form onSubmit={handleCreateExam}>
              <Form.Group className="mb-3" controlId="exName">
                <Form.Label>Exam Name</Form.Label>
                <Form.Select value={examName} onChange={(e) => setExamName(e.target.value)} disabled={!isOnline}>
                  <option value="Unit Test 1">Unit Test 1</option>
                  <option value="Semester 1">Semester 1 (Term 1)</option>
                  <option value="Unit Test 2">Unit Test 2</option>
                  <option value="Semester 2">Semester 2 (Final Exam)</option>
                </Form.Select>
              </Form.Group>

              <Form.Group className="mb-4" controlId="exYear">
                <Form.Label>Academic Year</Form.Label>
                <Form.Control 
                  type="text" 
                  placeholder="e.g. 2025-2026" 
                  value={examYear} 
                  onChange={(e) => setExamYear(e.target.value)}
                  disabled={!isOnline}
                  required 
                />
              </Form.Group>

              <Button type="submit" variant="primary" className="btn-premium-primary w-100" disabled={!isOnline}>
                Configure Active Exam
              </Button>
            </Form>
          </Card>

          {/* Active Exams list */}
          <Card className="premium-card p-4">
            <h4 className="text-white mb-3">Exams for Std {selectedClass}</h4>
            {loading ? (
              <p className="text-muted">Loading exams...</p>
            ) : exams.length === 0 ? (
              <p className="text-muted italic">No exams set up for this standard.</p>
            ) : (
              <Table className="table-premium">
                <thead>
                  <tr>
                    <th>Exam Name</th>
                    <th>Year</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {exams.map((ex) => (
                    <tr key={ex._id}>
                      <td className="fw-bold">{ex.examName}</td>
                      <td>{ex.year}</td>
                      <td>
                        <span className="text-success small fw-bold">Active</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </Col>

        {/* Create Subject Panel */}
        <Col lg={6}>
          <Card className="premium-card p-4 mb-4">
            <h3 className="h4 text-white mb-3 d-flex align-items-center gap-2">
              <BookOpen size={20} className="text-success" /> Add Academic Subject
            </h3>
            {subjectError && <Alert variant="danger">{subjectError}</Alert>}
            {subjectSuccess && <Alert variant="success">{subjectSuccess}</Alert>}
            
            <Form onSubmit={handleCreateSubject}>
              <Form.Group className="mb-3" controlId="subName">
                <Form.Label>Subject Name</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="e.g. Mathematics, Marathi"
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  disabled={!isOnline}
                  required
                />
              </Form.Group>

              <Row>
                <Col xs={6}>
                  <Form.Group className="mb-4" controlId="subMax">
                    <Form.Label>Maximum Marks</Form.Label>
                    <Form.Control
                      type="number"
                      value={maxMarks}
                      onChange={(e) => setMaxMarks(e.target.value)}
                      disabled={!isOnline}
                      required
                    />
                  </Form.Group>
                </Col>
                <Col xs={6}>
                  <Form.Group className="mb-4" controlId="subMin">
                    <Form.Label>Passing Marks</Form.Label>
                    <Form.Control
                      type="number"
                      value={minPassingMarks}
                      onChange={(e) => setMinPassingMarks(e.target.value)}
                      disabled={!isOnline}
                      required
                    />
                  </Form.Group>
                </Col>
              </Row>

              <Button type="submit" variant="primary" className="btn-premium-primary w-100" disabled={!isOnline}>
                Add Subject to Roster
              </Button>
            </Form>
          </Card>

          {/* Subjects list */}
          <Card className="premium-card p-4">
            <h4 className="text-white mb-3">Subjects for Std {selectedClass}</h4>
            {loading ? (
              <p className="text-muted">Loading subjects...</p>
            ) : subjects.length === 0 ? (
              <p className="text-muted italic">No subjects configured. Try clicking "Auto-Seed" to pre-fill subjects!</p>
            ) : (
              <Table className="table-premium">
                <thead>
                  <tr>
                    <th>Subject Name</th>
                    <th className="text-center">Max Marks</th>
                    <th className="text-center">Passing Marks</th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((sub) => (
                    <tr key={sub._id}>
                      <td className="fw-bold">{sub.subjectName}</td>
                      <td className="text-center text-info fw-bold">{sub.maxMarks}</td>
                      <td className="text-center text-warning fw-bold">{sub.minPassingMarks}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default ExamSetup;
