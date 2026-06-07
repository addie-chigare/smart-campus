import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { Settings as SettingsIcon, Save, Sparkles, Building, Info, Clipboard } from 'lucide-react';

const Settings = () => {
  const [schoolName, setSchoolName] = useState('Smart Campus English School, Kolhapur');
  const [boardInfo, setBoardInfo] = useState('Registered under Maharashtra State Board of Secondary Education');
  const [reportSubtitle, setReportSubtitle] = useState('Kolhapur Pattern - Progressive Assessment Report');
  
  const [successMsg, setSuccessMsg] = useState('');

  // Load existing settings on mount
  useEffect(() => {
    const savedName = localStorage.getItem('schoolName');
    const savedBoard = localStorage.getItem('boardInfo');
    const savedSubtitle = localStorage.getItem('reportSubtitle');

    if (savedName) setSchoolName(savedName);
    if (savedBoard) setBoardInfo(savedBoard);
    if (savedSubtitle) setReportSubtitle(savedSubtitle);
  }, []);

  const handleSaveSettings = (e) => {
    e.preventDefault();
    localStorage.setItem('schoolName', schoolName);
    localStorage.setItem('boardInfo', boardInfo);
    localStorage.setItem('reportSubtitle', reportSubtitle);

    setSuccessMsg('Branding and configurations saved successfully! Marksheets will now render with these details.');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleResetDefaults = () => {
    if (window.confirm('Reset all branding configurations back to default school values?')) {
      const defaultName = 'Smart Campus English School, Kolhapur';
      const defaultBoard = 'Registered under Maharashtra State Board of Secondary Education';
      const defaultSubtitle = 'Kolhapur Pattern - Progressive Assessment Report';

      setSchoolName(defaultName);
      setBoardInfo(defaultBoard);
      setReportSubtitle(defaultSubtitle);

      localStorage.setItem('schoolName', defaultName);
      localStorage.setItem('boardInfo', defaultBoard);
      localStorage.setItem('reportSubtitle', defaultSubtitle);

      setSuccessMsg('Branding configurations reset to default school values successfully.');
      setTimeout(() => setSuccessMsg(''), 4000);
    }
  };

  return (
    <Container>
      <Row className="mb-4">
        <Col>
          <h1 className="display-6 font-heading text-white">System Settings</h1>
          <p className="text-muted">Customize school parameters, manage report card branding, and system defaults.</p>
        </Col>
      </Row>

      {successMsg && <Alert variant="success" className="mb-4">{successMsg}</Alert>}

      <Row className="g-4">
        {/* Report Card Branding Configurations */}
        <Col lg={7}>
          <Card className="premium-card p-4">
            <h3 className="h4 text-white mb-4 d-flex align-items-center gap-2">
              <SettingsIcon size={20} className="text-primary" /> Report Card Branding Settings
            </h3>
            
            <Form onSubmit={handleSaveSettings}>
              <Form.Group className="mb-3" controlId="setSchName">
                <Form.Label className="d-flex align-items-center gap-2">
                  <Building size={16} className="text-muted" /> School Name (for Header)
                </Form.Label>
                <Form.Control
                  type="text"
                  placeholder="e.g. Smart Campus English School, Kolhapur"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  required
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="setBoardInfo">
                <Form.Label className="d-flex align-items-center gap-2">
                  <Info size={16} className="text-muted" /> State Board / Registration Info
                </Form.Label>
                <Form.Control
                  type="text"
                  placeholder="e.g. Registered under Maharashtra State Board of Secondary Education"
                  value={boardInfo}
                  onChange={(e) => setBoardInfo(e.target.value)}
                  required
                />
              </Form.Group>

              <Form.Group className="mb-4" controlId="setSubtitle">
                <Form.Label className="d-flex align-items-center gap-2">
                  <Clipboard size={16} className="text-muted" /> Report Card Pattern / Subtitle
                </Form.Label>
                <Form.Control
                  type="text"
                  placeholder="e.g. Kolhapur Pattern - Progressive Assessment Report"
                  value={reportSubtitle}
                  onChange={(e) => setReportSubtitle(e.target.value)}
                  required
                />
              </Form.Group>

              <div className="d-flex gap-3">
                <Button type="submit" variant="primary" className="btn-premium-primary d-flex align-items-center gap-2 px-4">
                  <Save size={18} /> Save Settings
                </Button>
                <Button type="button" variant="outline-light" onClick={handleResetDefaults}>
                  Reset to Defaults
                </Button>
              </div>
            </Form>
          </Card>
        </Col>

        {/* Informational Context Panel */}
        <Col lg={5}>
          <Card className="premium-card p-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <h3 className="h4 text-white mb-3 d-flex align-items-center gap-2">
                <Sparkles size={20} className="text-info" /> Branding Customizer
              </h3>
              <p className="text-muted small">
                Changes saved in this settings panel immediately reflect on the **Academic Report Card (Marksheet)** page when exported or printed.
              </p>
              
              <hr className="my-3 border-secondary border-opacity-20" />
              
              <span className="d-block fw-bold text-white mb-2 small">Preview of Report Card Header:</span>
              <div 
                className="p-3 rounded text-center" 
                style={{ 
                  background: 'rgba(0,0,0,0.15)', 
                  border: '1px solid rgba(255,255,255,0.03)' 
                }}
              >
                <h5 className="font-heading mb-1 text-primary fw-bold text-uppercase small" style={{ letterSpacing: '0.05em' }}>
                  {schoolName || 'Your School Name Here'}
                </h5>
                <p className="text-muted mb-1" style={{ fontSize: '0.75rem' }}>{boardInfo || 'State Board Info'}</p>
                <p className="text-muted mb-0" style={{ fontSize: '0.7rem', fontStyle: 'italic' }}>{reportSubtitle || 'Subtitle / Pattern Info'}</p>
              </div>
            </div>
            
            <div className="small text-muted mt-4">
              * Local settings are cached on your current device browser. Ensure to configure these branding settings when accessing the system on a new client browser.
            </div>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Settings;
