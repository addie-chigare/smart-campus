import React, { useState, useEffect, useContext } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { Container, Row, Col, Card, Button, Table, Alert } from 'react-bootstrap';
import axios from 'axios';
import { SyncContext } from '../context/SyncContext';
import { Printer, ChevronLeft, Award, Check, AlertTriangle } from 'lucide-react';

const Marksheet = () => {
  const { studentId } = useParams();
  const [searchParams] = useSearchParams();
  const examId = searchParams.get('examId');

  const { isOnline } = useContext(SyncContext);
  const [sheet, setSheet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchMarksheet = async () => {
    setLoading(true);
    setError('');
    try {
      if (isOnline) {
        const res = await axios.get(`/api/marks/marksheet/${studentId}?examId=${examId}`);
        setSheet(res.data.data);
      } else {
        setError('Marksheet generation requires internet connectivity to assemble records.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to assemble student marksheet');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarksheet();
  }, [studentId, examId, isOnline]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <Container className="text-center py-5 text-muted">
        <h4>Generating high-fidelity academic marksheet...</h4>
      </Container>
    );
  }

  if (error || !sheet) {
    return (
      <Container className="py-5">
        <Alert variant="danger">{error || 'Marksheet could not be compiled.'}</Alert>
        <Link to="/marks-entry" className="btn btn-premium-secondary btn-sm">
          <ChevronLeft size={16} /> Back to Marks Entry
        </Link>
      </Container>
    );
  }

  const { student, exam, marks, totalMarksObtained, totalMaxMarks, percentage, grade, result } = sheet;

  // Read school branding details from localStorage
  const schoolName = localStorage.getItem('schoolName') || 'Smart Campus English School, Kolhapur';
  const boardInfo = localStorage.getItem('boardInfo') || 'Registered under Maharashtra State Board of Secondary Education';
  const reportSubtitle = localStorage.getItem('reportSubtitle') || 'Kolhapur Pattern - Progressive Assessment Report';

  return (
    <Container className="print-container pb-5">
      {/* Navigation and Actions */}
      <Row className="mb-4 no-print align-items-center">
        <Col>
          <Link to="/marks-entry" className="btn btn-premium-secondary btn-sm d-inline-flex align-items-center gap-1">
            <ChevronLeft size={16} /> Back to Entry
          </Link>
        </Col>
        <Col xs="auto">
          <Button variant="primary" onClick={handlePrint} className="btn-premium-primary d-flex align-items-center gap-2">
            <Printer size={18} /> Print / Export PDF
          </Button>
        </Col>
      </Row>

      {/* High-Fidelity Marksheet Card */}
      <Card 
        className="p-5 print-marksheet-card" 
        style={{ 
          background: 'var(--bg-secondary)', 
          border: '1px solid var(--border-color)', 
          borderRadius: '16px', 
          color: '#ffffff',
          boxShadow: 'var(--glass-shadow)'
        }}
      >
        {/* Certificate Border & Header */}
        <div 
          className="p-4" 
          style={{ 
            border: '3px double rgba(59, 130, 246, 0.4)', 
            borderRadius: '12px' 
          }}
        >
          {/* School Header */}
          <div className="text-center mb-5">
            <h2 className="font-heading mb-1 text-primary fw-bold text-uppercase" style={{ letterSpacing: '0.05em' }}>
              {schoolName}
            </h2>
            <p className="text-light-muted mb-0 small">{boardInfo}</p>
            <p className="text-muted small">{reportSubtitle}</p>
            
            <div className="d-flex justify-content-center my-3">
              <div 
                className="px-4 py-1 fw-bold text-uppercase bg-primary bg-opacity-20 border border-primary text-primary rounded-pill small"
                style={{ letterSpacing: '0.1em' }}
              >
                Progress Report Card
              </div>
            </div>
          </div>

          {/* Student details grid */}
          <Row className="mb-4 g-3 border-bottom border-secondary border-opacity-25 pb-4">
            <Col sm={6}>
              <div className="d-flex flex-column gap-1">
                <span className="text-light-muted small">STUDENT NAME</span>
                <strong className="text-white h5 font-heading mb-0">{student.name}</strong>
              </div>
            </Col>
            <Col sm={3} xs={6}>
              <div className="d-flex flex-column gap-1">
                <span className="text-light-muted small">GENERAL REGISTER (GR)</span>
                <strong className="text-white">{student.grNo}</strong>
              </div>
            </Col>
            <Col sm={3} xs={6}>
              <div className="d-flex flex-column gap-1 font-monospace align-items-sm-end">
                <span className="text-light-muted small">ROLL NUMBER</span>
                <strong className="text-primary h5 mb-0">#{student.rollNo}</strong>
              </div>
            </Col>
            
            <Col sm={4} xs={4}>
              <div className="d-flex flex-column gap-1">
                <span className="text-light-muted small">STANDARD</span>
                <strong className="text-white">Class {student.class} ({student.division})</strong>
              </div>
            </Col>
            <Col sm={4} xs={8}>
              <div className="d-flex flex-column gap-1">
                <span className="text-light-muted small">EXAMINATION</span>
                <strong className="text-info">{exam.examName}</strong>
              </div>
            </Col>
            <Col sm={4} xs={12}>
              <div className="d-flex flex-column gap-1 align-items-sm-end">
                <span className="text-light-muted small">ACADEMIC YEAR</span>
                <strong className="text-white">{exam.year}</strong>
              </div>
            </Col>
          </Row>

          {/* Score Listing Table */}
          <Table responsive bordered className="table-print-layout mb-4 text-white" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
            <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
              <tr>
                <th className="py-3">Subject Description</th>
                <th className="text-center py-3">Maximum Marks</th>
                <th className="text-center py-3">Minimum Passing</th>
                <th className="text-center py-3">Marks Obtained</th>
                <th className="text-center py-3">Subject Status</th>
              </tr>
            </thead>
            <tbody>
              {marks.map((subMark, index) => (
                <tr key={index}>
                  <td className="fw-bold py-3">{subMark.subjectName}</td>
                  <td className="text-center text-light-muted py-3">{subMark.maxMarks}</td>
                  <td className="text-center text-light-muted py-3">{subMark.minPassingMarks}</td>
                  <td className="text-center fw-bold text-info py-3">{subMark.marksObtained}</td>
                  <td className="text-center py-3">
                    {subMark.status === 'Pass' ? (
                      <span className="text-success small fw-bold d-flex align-items-center justify-content-center gap-1">
                        <Check size={12} /> {subMark.status}
                      </span>
                    ) : (
                      <span className="text-danger small fw-bold d-flex align-items-center justify-content-center gap-1">
                        <AlertTriangle size={12} /> {subMark.status}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>

          {/* Aggregates block */}
          <Row className="g-4 border-top border-secondary border-opacity-25 pt-4 mb-5">
            <Col md={6}>
              <div className="p-3 rounded" style={{ background: 'rgba(0,0,0,0.15)', border: '1px solid rgba(255,255,255,0.03)' }}>
                <span className="d-block text-light-muted small mb-2">RESULT SUMMARY & COMPLIANCE</span>
                <div className="d-flex align-items-center gap-3">
                  <div 
                    className="metric-icon rounded-circle"
                    style={{ 
                      background: result === 'Pass' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)', 
                      color: result === 'Pass' ? '#10b981' : '#ef4444',
                      border: result === 'Pass' ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(239,68,68,0.3)'
                    }}
                  >
                    <Award size={24} />
                  </div>
                  <div>
                    <h4 className={`mb-1 fw-bold ${result === 'Pass' ? 'text-success' : 'text-danger'}`}>
                      {result === 'Pass' ? 'PASSED' : 'FAILED / PROMOTED'}
                    </h4>
                    <p className="small text-muted mb-0">Based on Maharashtra State board passing thresholds.</p>
                  </div>
                </div>
              </div>
            </Col>

            <Col md={6}>
              <Row className="text-sm-end">
                <Col xs={6}>
                  <div className="d-flex flex-column gap-1">
                    <span className="text-light-muted small">TOTAL MARKS</span>
                    <strong className="text-white h5 mb-0">{totalMarksObtained} / {totalMaxMarks}</strong>
                  </div>
                </Col>
                <Col xs={6}>
                  <div className="d-flex flex-column gap-1">
                    <span className="text-light-muted small">
                      {student.class === 9 ? 'PERCENTAGE' : 'OVERALL GRADE'}
                    </span>
                    <strong className="text-primary h5 mb-0">
                      {student.class === 9 ? `${percentage}%` : `Grade ${grade}`}
                    </strong>
                  </div>
                </Col>
              </Row>
            </Col>
          </Row>

          {/* Signature Grid */}
          <Row className="pt-5 text-center mt-4">
            <Col xs={4}>
              <div className="border-top border-secondary border-opacity-35 pt-2 small text-muted">
                Class Teacher
              </div>
            </Col>
            <Col xs={4}>
              <div className="border-top border-secondary border-opacity-35 pt-2 small text-muted">
                Parent Signature
              </div>
            </Col>
            <Col xs={4}>
              <div className="border-top border-secondary border-opacity-35 pt-2 small text-muted">
                Headmaster / Seal
              </div>
            </Col>
          </Row>
        </div>
      </Card>
    </Container>
  );
};

export default Marksheet;
