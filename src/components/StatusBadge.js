export default function StatusBadge({ status }) {
  const getBadgeClass = (s) => {
    switch (s) {
      case 'Pending': return 'pending';
      case 'In Progress': return 'in-progress';
      case 'Resolved': return 'resolved';
      case 'Rejected': return 'rejected';
      default: return 'pending';
    }
  };

  return (
    <div className={`status-badge ${getBadgeClass(status)}`}>
      <div className="status-dot"></div>
      {status}
    </div>
  );
}
