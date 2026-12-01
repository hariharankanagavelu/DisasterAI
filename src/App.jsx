import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import TopNav from './components/TopNav';
import OverviewPage from './pages/OverviewPage';
import ImageAnalysisPage from './pages/ImageAnalysisPage';
import DisasterMapPage from './pages/DisasterMapPage';
import AiAgentsPage from './pages/AiAgentsPage';
import EmergencyResponsePage from './pages/EmergencyResponsePage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import { useDisasterWorkspace } from './hooks/useDisasterWorkspace';

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const {
    activePage,
    setActivePage,
    dataMode,
    setDataMode,
    mapTheme,
    setMapTheme,
    healthStatus,
    refreshHealth,
    uploadDraft,
    selectDraftFile,
    removeDraftFile,
    updateDraftField,
    activeDataset,
    liveCount,
    currentAnalysis,
    setActiveLiveId,
    setActiveDemoId,
    analysisStatus,
    analysisError,
    displayedStages,
    canResumeFailedStages,
    runLiveImageAnalysis,
    retryFailedStages,
    updateAnalysisCoordinates,
    verificationDecisions,
    setVerificationStatus,
  } = useDisasterWorkspace();

  const isDemo = dataMode === 'demo';

  const handleSelectAnalysis = (id) => {
    if (isDemo) {
      setActiveDemoId(id);
    } else {
      setActiveLiveId(id);
    }
  };

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return (
          <OverviewPage
            dataset={activeDataset}
            currentAnalysis={currentAnalysis}
            stages={displayedStages}
            isDemo={isDemo}
            onNavigate={setActivePage}
            onSelectAnalysis={handleSelectAnalysis}
            verificationDecisions={verificationDecisions}
          />
        );
      case 'analysis':
        return (
          <ImageAnalysisPage
            dataset={activeDataset}
            currentAnalysis={currentAnalysis}
            onSelectAnalysis={handleSelectAnalysis}
            uploadDraft={uploadDraft}
            onSelectDraftFile={selectDraftFile}
            onRemoveDraftFile={removeDraftFile}
            onUpdateDraftField={updateDraftField}
            stages={displayedStages}
            analysisStatus={analysisStatus}
            analysisError={analysisError}
            canResumeFailed={canResumeFailedStages}
            onRunAnalysis={runLiveImageAnalysis}
            onResumeFailed={retryFailedStages}
            onNavigate={setActivePage}
            healthStatus={healthStatus}
          />
        );
      case 'map':
        return (
          <DisasterMapPage
            dataset={activeDataset}
            currentAnalysis={currentAnalysis}
            mapTheme={mapTheme}
            isDemo={isDemo}
            onUpdateCoordinates={updateAnalysisCoordinates}
            isProcessing={analysisStatus === 'processing'}
          />
        );
      case 'agents':
        return (
          <AiAgentsPage
            stages={displayedStages}
            currentAnalysis={currentAnalysis}
            isDemo={isDemo}
            canResumeFailed={canResumeFailedStages}
            onResumeFailed={retryFailedStages}
            isProcessing={analysisStatus === 'processing'}
          />
        );
      case 'response':
        return (
          <EmergencyResponsePage
            dataset={activeDataset}
            currentAnalysis={currentAnalysis}
            isDemo={isDemo}
            verificationDecisions={verificationDecisions}
            onSetVerification={setVerificationStatus}
          />
        );
      case 'reports':
        return <ReportsPage dataset={activeDataset} isDemo={isDemo} />;
      case 'settings':
        return (
          <SettingsPage
            healthStatus={healthStatus}
            onRefreshHealth={refreshHealth}
            dataMode={dataMode}
            onToggleMode={setDataMode}
            mapTheme={mapTheme}
            onChangeMapTheme={setMapTheme}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#040914] text-slate-100">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        dataMode={dataMode}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        liveCount={liveCount}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav
          onOpenMobile={() => setMobileMenuOpen(true)}
          healthStatus={healthStatus}
          analysisStatus={analysisStatus}
          dataMode={dataMode}
          onToggleMode={setDataMode}
          currentAnalysis={currentAnalysis}
        />

        <main className="flex-1 p-4 lg:p-6">{renderPage()}</main>
      </div>
    </div>
  );
}
