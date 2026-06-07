import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Row, Col, Form, Button, Card, Alert } from 'react-bootstrap';
import { AuthContext } from '../context/AuthContext';
import { BookOpen } from 'lucide-react';

const Login = () => {
  const { login, register } = useContext(AuthContext);
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Teacher');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        const res = await register(name, email, password, role);
        if (res.success) {
          navigate('/');
        } else {
          setError(res.error);
        }
      } else {
        const res = await login(email, password);
        if (res.success) {
          navigate('/');
        } else {
          setError(res.error);
        }
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (roleType) => {
    setEmail(roleType === 'Admin' ? 'admin@school.com' : 'teacher@school.com');
    setPassword('123456');
    setIsRegister(false);
  };

  return (
    <Container className="d-flex align-items-center justify-content-center" style={{ minHeight: '100vh' }}>
      <Row className="justify-content-center w-100">
        <Col md={6} lg={5}>
          <div className="text-center mb-4">
            <BookOpen size={48} className="text-primary mb-2" />
            <h2 className="navbar-brand-text mb-1" style={{ fontSize: '2.2rem' }}>SmartCampus</h2>
            <p className="text-muted">School Attendance & Marksheet Management System</p>
          </div>
          
          <Card className="premium-card p-4">
            <h3 className="text-center mb-4">{isRegister ? 'Create Account' : 'Sign In'}</h3>
            
            {error && <Alert variant="danger">{error}</Alert>}
            
            <Form onSubmit={handleSubmit}>
              {isRegister && (
                <Form.Group className="mb-3" controlId="formName">
                  <Form.Label>Full Name</Form.Label>
                  <Form.Control 
                    type="text" 
                    placeholder="Enter name" 
                    value={name} 
                    onChange={(e) => setName(e.target.value)} 
                    required 
                  />
                </Form.Group>
              )}

              <Form.Group className="mb-3" controlId="formEmail">
                <Form.Label>Email Address</Form.Label>
                <Form.Control 
                  type="email" 
                  placeholder="Enter email" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  required 
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="formPassword">
                <Form.Label>Password</Form.Label>
                <Form.Control 
                  type="password" 
                  placeholder="Password (min 6 characters)" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  required 
                />
              </Form.Group>

              {isRegister && (
                <Form.Group className="mb-4" controlId="formRole">
                  <Form.Label>Role</Form.Label>
                  <Form.Select value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="Teacher">Teacher</option>
                    <option value="Admin">Admin</option>
                  </Form.Select>
                </Form.Group>
              )}

              <Button 
                variant="primary" 
                type="submit" 
                className="w-100 btn-premium-primary mb-3" 
                disabled={loading}
              >
                {loading ? 'Processing...' : (isRegister ? 'Sign Up' : 'Sign In')}
              </Button>

              <div className="text-center">
                <Button 
                  variant="link" 
                  onClick={() => setIsRegister(!isRegister)} 
                  className="text-primary text-decoration-none"
                >
                  {isRegister ? 'Already have an account? Sign In' : 'Need an account? Sign Up'}
                </Button>
              </div>
            </Form>

            <hr className="my-4 border-secondary" />
            
            <div className="text-center">
              <p className="text-light-muted small mb-2">Quick Test Login:</p>
              <div className="d-flex gap-2 justify-content-center">
                <Button variant="outline-info" size="sm" onClick={() => handleQuickLogin('Teacher')}>
                  Teacher Mode
                </Button>
                <Button variant="outline-primary" size="sm" onClick={() => handleQuickLogin('Admin')}>
                  Admin Mode
                </Button>
              </div>
            </div>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Login;
