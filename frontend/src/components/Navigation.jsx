import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';
import { AuthContext } from '../context/AuthContext';
import { SyncContext } from '../context/SyncContext';
import { Wifi, WifiOff, LogOut, BookOpen } from 'lucide-react';

const Navigation = () => {
  const { user, logout } = useContext(AuthContext);
  const { isOnline } = useContext(SyncContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <Navbar expand="lg" className="premium-navbar mb-4" variant="dark">
      <Container>
        <Navbar.Brand as={Link} to="/" className="d-flex align-items-center gap-2">
          <BookOpen size={28} className="text-primary" />
          <span className="navbar-brand-text">SmartCampus</span>
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="navbar-nav" />
        <Navbar.Collapse id="navbar-nav">
          <Nav className="me-auto">
            <Nav.Link as={Link} to="/">Dashboard</Nav.Link>
            <Nav.Link as={Link} to="/students">Students</Nav.Link>
            <Nav.Link as={Link} to="/attendance">Mark Attendance</Nav.Link>
            <Nav.Link as={Link} to="/attendance-report">Attendance Reports</Nav.Link>
            <Nav.Link as={Link} to="/exam-setup">Exam Setup</Nav.Link>
            <Nav.Link as={Link} to="/marks-entry">Marks Entry</Nav.Link>
            <Nav.Link as={Link} to="/settings">Settings</Nav.Link>
          </Nav>
          <Nav className="align-items-center gap-3">
            {/* Sync Badge */}
            {isOnline ? (
              <div className="online-sync-indicator">
                <Wifi size={16} /> Online
              </div>
            ) : (
              <div className="offline-sync-indicator">
                <WifiOff size={16} /> Offline Mode
              </div>
            )}
            
            <Navbar.Text className="text-light-muted">
              Hello, <strong className="text-white">{user.name}</strong> ({user.role})
            </Navbar.Text>
            <Button variant="outline-danger" onClick={handleLogout} className="d-flex align-items-center gap-2 btn-sm">
              <LogOut size={16} /> Logout
            </Button>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default Navigation;
