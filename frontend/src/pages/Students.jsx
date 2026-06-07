import React, { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Table, Button, Form, Modal, Alert, Card } from 'react-bootstrap';
import axios from 'axios';
import { SyncContext } from '../context/SyncContext';
import { Plus, Edit2, Trash2, Filter } from 'lucide-react';

const Students = () => {
  const { isOnline } = useContext(SyncContext);

  const [students, setStudents] = useState([]);
  const [selectedClass, setSelectedClass] = useState('1');
  const [selectedDivision, setSelectedDivision] = useState('A');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('Add'); // 'Add' or 'Edit'
  const [currentStudentId, setCurrentStudentId] = useState(null);

  // Form states
  const [name, setName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [dob, setDob] = useState('');
  const [std, setStd] = useState('1');
  const [division, setDivision] = useState('A');
  const [grNo, setGrNo] = useState('');
  const [modalError, setModalError] = useState('');

  const fetchStudents = async () => {
    setLoading(true);
    setError('');
    try {
      if (isOnline) {
        const res = await axios.get(`/api/students?class=${selectedClass}&division=${selectedDivision}`);
        setStudents(res.data.data);
      } else {
        // If offline, fetch from local cache if we had it, or display offline error
        setError('Cannot fetch updated student records while offline. Please connect to internet.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch student directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [selectedClass, selectedDivision, isOnline]);

  const handleOpenAddModal = () => {
    setModalType('Add');
    setName('');
    setRollNo('');
    setDob('');
    setStd(selectedClass);
    setDivision(selectedDivision);
    setGrNo('');
    setModalError('');
    setShowModal(true);
  };

  const handleOpenEditModal = (student) => {
    setModalType('Edit');
    setCurrentStudentId(student._id);
    setName(student.name);
    setRollNo(student.rollNo);
    setDob(new Date(student.dob).toISOString().split('T')[0]);
    setStd(student.class.toString());
    setDivision(student.division);
    setGrNo(student.grNo);
    setModalError('');
    setShowModal(true);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    setModalError('');

    const payload = {
      name,
      rollNo: Number(rollNo),
      dob,
      class: Number(std),
      division: division.toUpperCase(),
      grNo
    };

    try {
      if (modalType === 'Add') {
        const res = await axios.post('/api/students', payload);
        if (res.data.success) {
          setShowModal(false);
          fetchStudents();
        }
      } else {
        const res = await axios.put(`/api/students/${currentStudentId}`, payload);
        if (res.data.success) {
          setShowModal(false);
          fetchStudents();
        }
      }
    } catch (err) {
      setModalError(err.response?.data?.error || 'Failed to save student details');
    }
  };

  const handleDeleteStudent = async (id) => {
    if (window.confirm('Are you sure you want to remove this student? All attendance & marks history will be affected.')) {
      try {
        await axios.delete(`/api/students/${id}`);
        fetchStudents();
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to delete student');
      }
    }
  };

  return (
    <Container>
      <Row className="align-items-center mb-4">
        <Col>
          <h1 className="display-6 font-heading text-white">Student Directory</h1>
          <p className="text-muted">Manage standard lists, enroll new students and edit general parameters.</p>
        </Col>
        <Col xs="auto">
          <Button 
            variant="primary" 
            onClick={handleOpenAddModal} 
            disabled={!isOnline}
            className="btn-premium-primary d-flex align-items-center gap-2"
          >
            <Plus size={18} /> Add Student
          </Button>
        </Col>
      </Row>

      {/* Filter Row */}
      <Card className="premium-card p-3 mb-4">
        <Row className="align-items-center g-3">
          <Col md="auto" className="d-flex align-items-center gap-2 text-muted fw-bold">
            <Filter size={18} /> Filters:
          </Col>
          <Col xs={6} md={3}>
            <Form.Group>
              <Form.Select 
                value={selectedClass} 
                onChange={(e) => setSelectedClass(e.target.value)}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => (
                  <option key={c} value={c}>Standard {c}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col xs={6} md={3}>
            <Form.Group>
              <Form.Select 
                value={selectedDivision} 
                onChange={(e) => setSelectedDivision(e.target.value)}
              >
                {['A', 'B', 'C', 'D'].map((div) => (
                  <option key={div} value={div}>Division {div}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
        </Row>
      </Card>

      {/* Roster Listing */}
      {error && <Alert variant="warning">{error}</Alert>}
      
      <Card className="premium-card p-4">
        {loading ? (
          <div className="text-center py-5 text-muted">Loading students roster...</div>
        ) : students.length === 0 ? (
          <div className="text-center py-5 text-muted">
            No students found in Class {selectedClass}-{selectedDivision}. Enroll new students to get started.
          </div>
        ) : (
          <div className="table-responsive">
            <Table className="table-premium">
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>GR Number</th>
                  <th>Student Name</th>
                  <th>Standard</th>
                  <th>Division</th>
                  <th>Date of Birth</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student._id}>
                    <td className="fw-bold text-primary">{student.rollNo}</td>
                    <td className="text-muted">{student.grNo}</td>
                    <td className="fw-bold">{student.name}</td>
                    <td className="text-white">Standard {student.class}</td>
                    <td className="text-info fw-bold">{student.division}</td>
                    <td>{new Date(student.dob).toLocaleDateString()}</td>
                    <td>
                      <div className="d-flex justify-content-center gap-2">
                        <Button 
                          variant="outline-info" 
                          size="sm" 
                          disabled={!isOnline}
                          onClick={() => handleOpenEditModal(student)}
                        >
                          <Edit2 size={14} />
                        </Button>
                        <Button 
                          variant="outline-danger" 
                          size="sm" 
                          disabled={!isOnline}
                          onClick={() => handleDeleteStudent(student._id)}
                        >
                          <Trash2 size={14} />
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

      {/* Add/Edit Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton closeVariant="white">
          <Modal.Title className="text-white">{modalType} Student Details</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSaveStudent}>
          <Modal.Body>
            {modalError && <Alert variant="danger">{modalError}</Alert>}
            
            <Form.Group className="mb-3" controlId="stdName">
              <Form.Label>Student Full Name</Form.Label>
              <Form.Control 
                type="text" 
                placeholder="Enter full name" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                required 
              />
            </Form.Group>

            <Row>
              <Col xs={6}>
                <Form.Group className="mb-3" controlId="stdRoll">
                  <Form.Label>Roll Number</Form.Label>
                  <Form.Control 
                    type="number" 
                    placeholder="e.g. 1" 
                    value={rollNo} 
                    onChange={(e) => setRollNo(e.target.value)} 
                    required 
                  />
                </Form.Group>
              </Col>
              <Col xs={6}>
                <Form.Group className="mb-3" controlId="stdGrNo">
                  <Form.Label>GR Number</Form.Label>
                  <Form.Control 
                    type="text" 
                    placeholder="General Reg No" 
                    value={grNo} 
                    onChange={(e) => setGrNo(e.target.value)} 
                    required 
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col xs={6}>
                <Form.Group className="mb-3" controlId="stdClass">
                  <Form.Label>Standard</Form.Label>
                  <Form.Select value={std} onChange={(e) => setStd(e.target.value)}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => (
                      <option key={c} value={c}>Standard {c}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col xs={6}>
                <Form.Group className="mb-3" controlId="stdDiv">
                  <Form.Label>Division</Form.Label>
                  <Form.Select value={division} onChange={(e) => setDivision(e.target.value)}>
                    {['A', 'B', 'C', 'D'].map((d) => (
                      <option key={d} value={d}>Division {d}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3" controlId="stdDob">
              <Form.Label>Date of Birth</Form.Label>
              <Form.Control 
                type="date" 
                value={dob} 
                onChange={(e) => setDob(e.target.value)} 
                required 
              />
            </Form.Group>

          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-light" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" className="btn-premium-primary">
              Save Student
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default Students;
