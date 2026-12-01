import React from 'react';
import DisasterMapView from '../components/DisasterMapView';

export default function DisasterMapPage({
  dataset,
  currentAnalysis,
  mapTheme,
  isDemo,
  onUpdateCoordinates,
  isProcessing,
}) {
  return (
    <div className="space-y-4">
      <DisasterMapView
        dataset={dataset}
        currentAnalysis={currentAnalysis}
        mapTheme={mapTheme}
        isDemo={isDemo}
        onUpdateCoordinates={onUpdateCoordinates}
        isProcessing={isProcessing}
      />
    </div>
  );
}
