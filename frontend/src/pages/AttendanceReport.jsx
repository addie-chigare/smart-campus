import React, { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Card, Form, Table, Alert, Button } from 'react-bootstrap';
import axios from 'axios';
import { SyncContext } from '../context/SyncContext';
import { Printer, Calendar } from 'lucide-react';

const AttendanceReport = () => {
  const { isOnline } = useContext(SyncContext);

  const [selectedClass, setSelectedClass] = useState('1');
  const [selectedDivision, setSelectedDivision] = useState('A');
  const [selectedMonth, setSelectedMonth] = useState((new Date().getMonth() + 1).toString());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());

  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const months = [
    { value: '1', name: 'January' },
    { value: '2', name: 'February' },
    { value: '3', name: 'March' },
    { value: '4', name: 'April' },
    { value: '5', name: 'May' },
    { value: '6', name: 'June' },
    { value: '7', name: 'July' },
    { value: '8', name: 'August' },
    { value: '9', name: 'September' },
    { value: '10', name: 'October' },
    { value: '11', name: 'November' },
    { value: '12', name: 'December' }
  ];

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    setReportData(null);
    try {
      if (isOnline) {
        const res = await axios.get(
          `/api/attendance/report?class=${selectedClass}&division=${selectedDivision}&month=${selectedMonth}&year=${selectedYear}`
        );
        setReportData(res.data.data);
      } else {
        setError('Cannot aggregate monthly reports while offline. Please connect to internet.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch attendance summary');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [selectedClass, selectedDivision, selectedMonth, selectedYear, isOnline]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <Container className="print-container">
      <Row className="align-items-center mb-4 no-print">
        <Col>
          <h1 className="display-6 font-heading text-white">Monthly Attendance Summary</h1>
          <p className="text-muted">Review class aggregations, monitor attendance compliance, and generate printouts.</p>
        </Col>
        {reportData && reportData.totalDays > 0 && (
          <Col xs="auto">
            <Button variant="outline-light" onClick={handlePrint} className="d-flex align-items-center gap-2">
              <Printer size={18} /> Print Report
            </Button>
          </Col>
        )}
      </Row>

      {/* Selectors */}
      <Card className="premium-card p-3 mb-4 no-print">
        <Row className="g-3">
          <Col xs={6} md={3}>
            <Form.Group>
              <Form.Label>Standard</Form.Label>
              <Form.Select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => (
                  <option key={c} value={c}>Standard {c}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col xs={6} md={3}>
            <Form.Group>
              <Form.Label>Division</Form.Label>
              <Form.Select value={selectedDivision} onChange={(e) => setSelectedDivision(e.target.value)}>
                {['A', 'B', 'C', 'D'].map((d) => (
                  <option key={d} value={d}>Division {d}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col xs={6} md={3}>
            <Form.Group>
              <Form.Label>Month</Form.Label>
              <Form.Select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
                {months.map((m) => (
                  <option key={m.value} value={m.value}>{m.name}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col xs={6} md={3}>
            <Form.Group>
              <Form.Label>Academic Year</Form.Label>
              <Form.Select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)}>
                {['2025', '2026', '2027'].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
        </Row>
      </Card>

      {/* Monthly Report Table */}
      {error && <Alert variant="warning" className="no-print">{error}</Alert>}

      {/* Printable Sheet Wrapper */}
      <div className="printable-report">
        {/* Printable Header */}
        <div className="d-none d-print-block mb-4 text-center">
          <h2>Smart Campus School System</h2>
          <h4>Monthly Attendance Sheet</h4>
          <p className="mb-0">
            Standard: {selectedClass}-{selectedDivision} | Month:{' '}
            {months.find((m) => m.value === selectedMonth)?.name} {selectedYear}
          </p>
          <p className="text-muted small">Generated on {new Date().toLocaleDateString()}</p>
          <hr style={{ borderTop: '2px solid #000' }} />
        </div>

        <Card className="premium-card p-4">
          {loading ? (
            <div className="text-center py-5 text-muted no-print">Computing class analytics...</div>
          ) : !reportData || reportData.totalDays === 0 ? (
            <div className="text-center py-5 text-muted">
              No attendance records found for this class in{' '}
              {months.find((m) => m.value === selectedMonth)?.name} {selectedYear}. Ensure attendance is marked first.
            </div>
          ) : (
            <div>
              <div className="d-flex align-items-center gap-2 mb-4 text-white no-print">
                <Calendar size={20} className="text-primary" />
                <span>
                  Total Active school days in month:{' '}
                  <strong className="text-primary">{reportData.totalDays} days</strong>
                </span>
              </div>

              <div className="table-responsive">
                <Table className="table-premium table-print">
                  <thead>
                    <tr>
                      <th>Roll No</th>
                      <th>GR Number</th>
                      <th>Student Name</th>
                      <th className="text-center">Present Days</th>
                      <th className="text-center">Absent Days</th>
                      <th className="text-center">Leave Days</th>
                      <th className="text-center">Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.report.map((row) => (
                      <tr key={row.student.id}>
                        <td className="fw-bold text-primary">{row.student.rollNo}</td>
                        <td className="text-muted">{row.student.grNo}</td>
                        <td className="fw-bold">{row.student.name}</td>
                        <td className="text-center text-success fw-bold">{row.present}</td>
                        <td className="text-center text-danger fw-bold">{row.absent}</td>
                        <td className="text-center text-warning fw-bold">{row.leave}</td>
                        <td className="text-center">
                          <span
                            className="fw-bold px-2 py-1 rounded"
                            style={{
                              backgroundColor:
                                row.percentage >= 75
                                  ? 'rgba(16, 185, 129, 0.15)'
                                  : 'rgba(239, 68, 68, 0.15)',
                              color: row.percentage >= 75 ? '#34d399' : '#f87171',
                              border:
                                row.percentage >= 75
                                  ? '1px solid rgba(16, 185, 129, 0.3)'
                                  : '1px solid rgba(239, 68, 68, 0.3)'
                            }}
                          >
                            {row.percentage}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </div>
          )}
        </Card>

        {/* Uploaded Physical Sheets Section */}
        {reportData && reportData.uploadedSheets && reportData.uploadedSheets.length > 0 && (
          <div className="mt-5 no-print">
            <h3 className="h4 text-white mb-3 d-flex align-items-center gap-2">
              <Calendar size={20} className="text-info" /> Uploaded Physical Attendance Sheets
            </h3>
            <p className="text-muted small mb-4">
              List of physical scans (images, PDFs, Excel sheets, or Word docs) uploaded for this standard and division in {months.find((m) => m.value === selectedMonth)?.name} {selectedYear}.
            </p>
            <Row className="g-3">
              {reportData.uploadedSheets.map((sheet, index) => {
                const fileExt = sheet.physicalSheetUrl.split('.').pop().toUpperCase();
                const sheetDate = new Date(sheet.date).toLocaleDateString();
                return (
                  <Col sm={6} md={4} key={index}>
                    <Card className="bg-dark bg-opacity-20 border border-secondary border-opacity-30 p-3 h-100 d-flex flex-column justify-content-between">
                      <div>
                        <strong className="text-white d-block mb-1">{sheetDate}</strong>
                        <span className="text-muted small">File Format: {fileExt}</span>
                      </div>
                      <a
                        href={sheet.physicalSheetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-premium-secondary btn-sm w-100 mt-3 d-flex align-items-center justify-content-center gap-1"
                      >
                        Open / Download
                      </a>
                    </Card>
                  </Col>
                );
              })}
            </Row>
          </div>
        )}
      </div>
    </Container>
  );
};

export default AttendanceReport;
