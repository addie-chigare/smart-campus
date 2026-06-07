import React, { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { SyncContext } from '../context/SyncContext';
import {
  Users,
  BookOpen,
  Award,
  Database,
  RefreshCw,
  Clock,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { getUnsyncedAttendance, getUnsyncedMarks } from '../services/indexedDB';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const { isOnline, isSyncing, syncLogs, triggerSync } = useContext(SyncContext);

  const [stats, setStats] = useState({
    studentsCount: 0,
    subjectsCount: 0,
    examsCount: 0
  });
  
  const [offlineCount, setOfflineCount] = useState(0);

  const fetchStats = async () => {
    try {
      if (isOnline) {
        const [stdRes, subRes, exRes] = await Promise.all([
          axios.get('/api/students'),
          axios.get('/api/subjects'),
          axios.get('/api/exams')
        ]);
        setStats({
          studentsCount: stdRes.data.count || 0,
          subjectsCount: subRes.data.count || 0,
          examsCount: exRes.data.count || 0
        });
      }
    } catch (err) {
      console.error('Failed to fetch dashboard statistics', err);
    }
  };

  const checkOfflineCount = async () => {
    try {
      const att = await getUnsyncedAttendance();
      const mrk = await getUnsyncedMarks();
      setOfflineCount(att.length + mrk.length);
    } catch (err) {
      console.error('Failed to load local DB counts', err);
    }
  };

  useEffect(() => {
    fetchStats();
    checkOfflineCount();
    
    // Periodically check local counts
    const interval = setInterval(checkOfflineCount, 3000);
    return () => clearInterval(interval);
  }, [isOnline]);

  return (
    <Container>
      <Row className="mb-4">
        <Col>
          <h1 className="display-6 font-heading text-white">School Dashboard</h1>
          <p className="text-muted">Welcome back, <strong>{user.name}</strong>. Here is the campus summary for today.</p>
        </Col>
      </Row>

      {/* Analytics Cards */}
      <Row className="g-4 mb-5">
        <Col sm={6} lg={3}>
          <Card className="premium-card metric-card">
            <div className="metric-icon blue">
              <Users size={28} />
            </div>
            <div>
              <h3 className="h2 text-white mb-0">{stats.studentsCount}</h3>
              <span className="text-muted">Total Students</span>
            </div>
          </Card>
        </Col>
        <Col sm={6} lg={3}>
          <Card className="premium-card metric-card">
            <div className="metric-icon green">
              <BookOpen size={28} />
            </div>
            <div>
              <h3 className="h2 text-white mb-0">{stats.subjectsCount}</h3>
              <span className="text-muted">Active Subjects</span>
            </div>
          </Card>
        </Col>
        <Col sm={6} lg={3}>
          <Card className="premium-card metric-card">
            <div className="metric-icon orange">
              <Award size={28} />
            </div>
            <div>
              <h3 className="h2 text-white mb-0">{stats.examsCount}</h3>
              <span className="text-muted">Exams Set</span>
            </div>
          </Card>
        </Col>
        <Col sm={6} lg={3}>
          <Card className="premium-card metric-card">
            <div className="metric-icon purple">
              <Database size={28} />
            </div>
            <div>
              <h3 className="h2 text-white mb-0">{offlineCount}</h3>
              <span className="text-muted">Pending Offline Sync</span>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Navigation Shortcuts & Sync Console */}
      <Row className="g-4">
        <Col lg={7}>
          <Card className="premium-card p-4 h-100">
            <h3 className="h4 text-white mb-4">Quick Management Actions</h3>
            <Row className="g-3">
              <Col sm={6}>
                <Card className="bg-dark bg-opacity-20 border border-secondary p-3 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <h5 className="text-white">Student Roster</h5>
                    <p className="small text-muted">Enroll new students, modify rolls, and manage general registers.</p>
                  </div>
                  <Button as={Link} to="/students" variant="primary" className="btn-sm btn-premium-primary w-100 mt-2">
                    Manage Students
                  </Button>
                </Card>
              </Col>
              <Col sm={6}>
                <Card className="bg-dark bg-opacity-20 border border-secondary p-3 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <h5 className="text-white">Daily Attendance</h5>
                    <p className="small text-muted">Take or edit roll calls offline or online for standards 1 to 9.</p>
                  </div>
                  <Button as={Link} to="/attendance" variant="primary" className="btn-sm btn-premium-primary w-100 mt-2">
                    Mark Attendance
                  </Button>
                </Card>
              </Col>
              <Col sm={6}>
                <Card className="bg-dark bg-opacity-20 border border-secondary p-3 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <h5 className="text-white">Exam Center</h5>
                    <p className="small text-muted">Create unit tests and term exams, and map academic subject marks.</p>
                  </div>
                  <Button as={Link} to="/exam-setup" variant="primary" className="btn-sm btn-premium-primary w-100 mt-2">
                    Exam Config
                  </Button>
                </Card>
              </Col>
              <Col sm={6}>
                <Card className="bg-dark bg-opacity-20 border border-secondary p-3 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <h5 className="text-white">Marks & Marksheets</h5>
                    <p className="small text-muted">Record exam grades and auto-generate printable standard marksheets.</p>
                  </div>
                  <Button as={Link} to="/marks-entry" variant="primary" className="btn-sm btn-premium-primary w-100 mt-2">
                    Enter Subject Marks
                  </Button>
                </Card>
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Sync Status Console */}
        <Col lg={5}>
          <Card className="premium-card p-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h3 className="h4 text-white mb-0">Offline Sync Console</h3>
                <Button
                  variant="outline-info"
                  size="sm"
                  onClick={triggerSync}
                  disabled={!isOnline || isSyncing}
                  className="d-flex align-items-center gap-2"
                >
                  <RefreshCw size={14} className={isSyncing ? 'spin-anim' : ''} /> Sync Now
                </Button>
              </div>

              <div className="p-3 rounded mb-3" style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div className="d-flex align-items-center gap-3 mb-2">
                  {isOnline ? (
                    <CheckCircle size={20} className="text-success" />
                  ) : (
                    <AlertCircle size={20} className="text-warning" />
                  )}
                  <div>
                    <span className="text-white fw-bold">{isOnline ? 'Online mode active' : 'Disconnected mode active'}</span>
                    <p className="small text-muted mb-0">
                      {isOnline 
                        ? 'Your transactions are pushed directly to MongoDB Atlas.' 
                        : 'Transactions are securely queued in local IndexedDB.'
                      }
                    </p>
                  </div>
                </div>
              </div>

              <span className="text-light-muted small d-block mb-2">Console Sync Logs:</span>
              <div
                className="p-2 rounded font-monospace small"
                style={{
                  background: '#090d16',
                  height: '140px',
                  overflowY: 'auto',
                  border: '1px solid rgba(255,255,255,0.05)',
                  color: '#60a5fa'
                }}
              >
                {syncLogs.length === 0 ? (
                  <p className="text-muted italic mb-0 p-1">No synchronizations recorded in this session.</p>
                ) : (
                  syncLogs.map((log, index) => (
                    <div key={index} className="pb-1 border-bottom border-secondary border-opacity-10">
                      <Clock size={10} className="text-muted me-1" /> {log}
                    </div>
                  ))
                )}
              </div>
            </div>
            
            <div className="small text-muted mt-3">
              * The SmartCampus engine automatically detects network reconnection using standard browser hooks and synchronizes all records background.
            </div>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Dashboard;
