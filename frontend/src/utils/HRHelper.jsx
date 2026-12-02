export const getStatusBadgeClass = (status) => {
  switch (status?.toLowerCase()) {
    case 'approved':
    case 'completed':
    case 'active':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    case 'pending':
      return 'bg-amber-100 text-amber-800 border-amber-300';
    case 'rejected':
    case 'returned':
    case 'inactive':
      return 'bg-rose-100 text-rose-800 border-rose-300';
    default:
      return 'bg-slate-100 text-slate-800 border-slate-300';
  }
};

export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const exportToCSV = (data, filename = 'report.csv') => {
  if (!data || !data.length) return;
  const headers = Object.keys(data[0]).join(',');
  const rows = data.map(obj => Object.values(obj).map(val => `"${val}"`).join(','));
  const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};