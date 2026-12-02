import React from 'react';
import { getStatusBadgeClass } from '../../utils/HRHelper';

export default function StatusBadge({ status }) {
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadgeClass(status)}`}>
      {status || 'N/A'}
    </span>
  );
}