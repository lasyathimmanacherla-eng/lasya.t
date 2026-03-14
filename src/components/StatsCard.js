export default function StatsCard({ title, count, type }) {
  const getCardClass = (t) => {
    switch (t) {
      case 'total': return 'total';
      case 'pending': return 'pending';
      case 'in_progress': return 'progress';
      case 'resolved': return 'resolved';
      case 'rejected': return 'rejected';
      default: return '';
    }
  };

  return (
    <div className={`stat-card ${getCardClass(type)}`}>
      <div className="stat-number">{count}</div>
      <div className="stat-label">{title}</div>
    </div>
  );
}
