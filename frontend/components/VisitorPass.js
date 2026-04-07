import React from 'react';
import { FiUser, FiMail, FiPhone, FiMapPin, FiCalendar, FiUserCheck, FiPrinter, FiDownload } from 'react-icons/fi';
import html2canvas from 'html2canvas';

const VisitorPass = ({ visitor, qrCode, onBack }) => {
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = async () => {
    const passElement = document.querySelector('.visitor-pass-print');
    if (!passElement) return;

    try {
      const canvas = await html2canvas(passElement, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
        allowTaint: true,
      });

      const link = document.createElement('a');
      link.download = `visitor-pass-${visitor.name.replace(/\s+/g, '-').toLowerCase()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) {
      console.error('Error generating pass image:', error);
      alert('Failed to download pass. Please try printing instead.');
    }
  };

  return (
    <div style={styles.passContainer} className="visitor-pass-print">
      <div style={styles.passHeader}>
        <h2 style={styles.passTitle}>Visitor Pass</h2>
        <div style={styles.passBadge}>VALID</div>
      </div>

      <div style={styles.passContent}>
        <div style={styles.photoSection}>
          <img
            src={visitor.photo || '/api/placeholder-photo'}
            alt="Visitor"
            style={styles.passPhoto}
          />
          <div style={styles.qrSection}>
            <img src={qrCode} alt="QR Code" style={styles.passQrCode} />
            <p style={styles.qrText}>Scan for Entry</p>
          </div>
        </div>

        <div style={styles.detailsSection}>
          <div style={styles.detailRow}>
            <FiUser style={styles.detailIcon} />
            <div>
              <label style={styles.detailLabel}>Name</label>
              <p style={styles.detailValue}>{visitor.name}</p>
            </div>
          </div>

          <div style={styles.detailRow}>
            <FiMail style={styles.detailIcon} />
            <div>
              <label style={styles.detailLabel}>Email</label>
              <p style={styles.detailValue}>{visitor.email}</p>
            </div>
          </div>

          <div style={styles.detailRow}>
            <FiPhone style={styles.detailIcon} />
            <div>
              <label style={styles.detailLabel}>Phone</label>
              <p style={styles.detailValue}>{visitor.phone}</p>
            </div>
          </div>

          {visitor.aadharNumber && (
            <div style={styles.detailRow}>
              <FiUserCheck style={styles.detailIcon} />
              <div>
                <label style={styles.detailLabel}>Aadhar Number</label>
                <p style={styles.detailValue}>{visitor.aadharNumber}</p>
              </div>
            </div>
          )}

          <div style={styles.detailRow}>
            <FiMapPin style={styles.detailIcon} />
            <div>
              <label style={styles.detailLabel}>Purpose</label>
              <p style={styles.detailValue}>{visitor.purpose.charAt(0).toUpperCase() + visitor.purpose.slice(1)}</p>
            </div>
          </div>

          <div style={styles.detailRow}>
            <FiUserCheck style={styles.detailIcon} />
            <div>
              <label style={styles.detailLabel}>Person to Meet</label>
              <p style={styles.detailValue}>{visitor.personToMeet}</p>
            </div>
          </div>

          {visitor.department && (
            <div style={styles.detailRow}>
              <FiMapPin style={styles.detailIcon} />
              <div>
                <label style={styles.detailLabel}>Department</label>
                <p style={styles.detailValue}>{visitor.department}</p>
              </div>
            </div>
          )}

          <div style={styles.detailRow}>
            <FiCalendar style={styles.detailIcon} />
            <div>
              <label style={styles.detailLabel}>Registration Date</label>
              <p style={styles.detailValue}>{formatDate(visitor.createdAt || new Date())}</p>
            </div>
          </div>
        </div>
      </div>

      <div style={styles.passFooter}>
        <div style={styles.footerText}>
          <p style={styles.instructionText}>
            Please keep this pass visible during your visit.
            Show this pass at security checkpoints.
          </p>
        </div>
        <div style={styles.footerButtons} className="no-print">
          <button onClick={handleDownload} style={styles.downloadBtn}>
            <FiDownload style={styles.downloadIcon} />
            Download Pass
          </button>
          <button onClick={handlePrint} style={styles.printBtn}>
            <FiPrinter style={styles.printIcon} />
            Print Pass
          </button>
          <button onClick={onBack} style={styles.backBtn}>
            Register Another Visitor
          </button>
        </div>
      </div>
    </div>
  );
};

const styles = {
  passContainer: {
    maxWidth: '800px',
    margin: '0 auto',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '20px',
    padding: '0',
    boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
    overflow: 'hidden',
  },
  passHeader: {
    background: 'rgba(255,255,255,0.1)',
    padding: '20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backdropFilter: 'blur(10px)',
  },
  passTitle: {
    color: 'white',
    fontSize: '24px',
    fontWeight: '700',
    margin: '0',
    textShadow: '0 2px 4px rgba(0,0,0,0.3)',
  },
  passBadge: {
    background: '#10b981',
    color: 'white',
    padding: '8px 16px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '1px',
  },
  passContent: {
    background: 'white',
    padding: '30px',
    display: 'flex',
    gap: '30px',
    alignItems: 'flex-start',
  },
  photoSection: {
    flex: '0 0 250px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '20px',
  },
  passPhoto: {
    width: '150px',
    height: '150px',
    borderRadius: '12px',
    objectFit: 'cover',
    border: '4px solid #e5e7eb',
    boxShadow: '0 8px 16px rgba(0,0,0,0.1)',
  },
  qrSection: {
    textAlign: 'center',
  },
  passQrCode: {
    width: '120px',
    height: '120px',
    border: '2px solid #e5e7eb',
    borderRadius: '8px',
    background: 'white',
  },
  qrText: {
    fontSize: '12px',
    color: '#6b7280',
    marginTop: '8px',
    fontWeight: '500',
  },
  detailsSection: {
    flex: '1',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  detailRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 0',
    borderBottom: '1px solid #f3f4f6',
  },
  detailIcon: {
    color: '#667eea',
    fontSize: '18px',
    flexShrink: '0',
  },
  detailLabel: {
    fontSize: '12px',
    color: '#6b7280',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '4px',
    display: 'block',
  },
  detailValue: {
    fontSize: '16px',
    color: '#111827',
    fontWeight: '500',
    margin: '0',
  },
  passFooter: {
    background: '#f8fafc',
    padding: '20px',
    borderTop: '1px solid #e5e7eb',
  },
  footerText: {
    marginBottom: '16px',
  },
  instructionText: {
    fontSize: '14px',
    color: '#6b7280',
    margin: '0',
    lineHeight: '1.5',
  },
  footerButtons: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  downloadBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: '#f59e0b',
    color: 'white',
    border: 'none',
    padding: '12px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'background-color 0.2s',
  },
  downloadIcon: {
    fontSize: '16px',
  },
  printBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: '#10b981',
    color: 'white',
    border: 'none',
    padding: '12px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'background-color 0.2s',
  },
  printIcon: {
    fontSize: '16px',
  },
  backBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: '#667eea',
    color: 'white',
    border: 'none',
    padding: '12px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'background-color 0.2s',
  },
};

export default VisitorPass;

// Print styles
if (typeof document !== 'undefined') {
  const printStyles = `
    @media print {
      body * {
        visibility: hidden;
      }
      .visitor-pass-print, .visitor-pass-print * {
        visibility: visible;
      }
      .visitor-pass-print {
        position: absolute;
        left: 0;
        top: 0;
        width: 100%;
        max-width: 800px;
        margin: 0 auto;
      }
      .no-print {
        display: none !important;
      }
    }
  `;
  const styleSheet = document.createElement('style');
  styleSheet.type = 'text/css';
  styleSheet.innerText = printStyles;
  document.head.appendChild(styleSheet);
}