import React from 'react';

export default function StatusBadge({ zone }) {
  if (!zone) {
    return (
      <span className="status-pill" style={{ backgroundColor: '#57534e' }}>
        UNASSIGNED
      </span>
    );
  }
  return (
    <span className="status-pill" style={{ backgroundColor: '#7f1d1d' }}>
      {zone}
    </span>
  );
}
