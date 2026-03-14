import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div className="footer-col">
          <h3>FixMyCity Hyderabad</h3>
          <p>
            An integrated civic issue reporting portal designed to bridge the gap between 
            citizens and municipal authorities in Hyderabad.
          </p>
        </div>
        
        <div className="footer-col">
          <h3>Quick Links</h3>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <Link href="/report">Report an Issue</Link>
            <Link href="/track">Track Complaint Status</Link>
            <Link href="/complaints">View Public Complaints</Link>
          </div>
        </div>

        <div className="footer-col">
          <h3>Contact/Help</h3>
          <p>
            <strong>Emergency:</strong> Dial 112<br />
            <strong>GHMC Helpline:</strong> 040-21111111<br />
            <strong>Email:</strong> support@fixmycity.hyd.gov.in
          </p>
        </div>
      </div>
      
      <div className="footer-bottom">
        &copy; {new Date().getFullYear()} FixMyCity Portal Mockup. Built for 24h Project Scope.
      </div>
    </footer>
  );
}
