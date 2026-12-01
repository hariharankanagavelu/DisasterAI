import React from 'react';
import ReportExports from '../components/ReportExports';

export default function ReportsPage({ dataset, isDemo }) {
  return (
    <div className="space-y-4">
      <ReportExports dataset={dataset} isDemo={isDemo} />
    </div>
  );
}
