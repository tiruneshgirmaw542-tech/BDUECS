export const normalizeAcademicStatus = (status) => {
  const value = String(status || 'Pending').trim();
  const normalized = value.toLowerCase();

  if (['pending', 'pending dept head approval', 'pending department approval', 'pending academic review', 'awaiting academic review', 'in progress'].includes(normalized)) {
    return 'Pending';
  }

  if (['approved', 'cleared', 'verified'].includes(normalized)) {
    return 'Approved';
  }

  if (normalized === 'completed') {
    return 'Completed';
  }

  if (['rejected', 'return', 'returned'].includes(normalized)) {
    return 'Rejected';
  }

  return value;
};

export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB'); // DD/MM/YYYY
};

export const getStatusBadgeClass = (status) => {
  const normalized = normalizeAcademicStatus(status);

  switch (normalized) {
    case 'Pending':
      return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    case 'Approved':
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    case 'Rejected':
      return 'bg-red-500/10 text-red-400 border-red-500/20';
    case 'Completed':
      return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
    default:
      return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
  }
};

export const exportToCSV = (filename, rows) => {
  if (!rows || !rows.length) return;
  const separator = ',';
  const keys = Object.keys(rows[0]);
  const csvContent =
    keys.join(separator) +
    '\n' +
    rows
      .map((row) =>
        keys
          .map((k) => {
            let cell = row[k] === null || row[k] === undefined ? '' : row[k];
            cell = cell instanceof Date ? cell.toLocaleString() : cell.toString();
            cell = cell.replace(/"/g, '""');
            if (cell.search(/("|,|\n)/g) >= 0) cell = `"${cell}"`;
            return cell;
          })
          .join(separator)
      )
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};