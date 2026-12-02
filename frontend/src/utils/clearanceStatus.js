export const displayClearanceStatus = (status) => {
  if (typeof status !== 'string') return status;
  return status.trim().toLowerCase() === 'rejected' ? 'Returned' : status;
};

export const displayClearanceText = (text) => {
  if (typeof text !== 'string') return text;
  return text.replace(/\brejected\b/gi, 'returned');
};