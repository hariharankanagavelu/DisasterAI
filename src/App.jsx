import React, { Suspense, lazy, useState } from 'react';
import Sidebar from './components/Sidebar';
import TopNav from './components/TopNav';
import OverviewPage from './pages/OverviewPage';
import ImageAnalysisPage from './pages/ImageAnalysisPage';
import AiAgentsPage from './pages/AiAgentsPage';
import EmergencyResponsePage from './pages/EmergencyResponsePage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import { useDisasterWorkspace } from './hooks/useDisasterWorkspace';

const DisasterMapPage = lazy(() => import('./pages/DisasterMapPage'));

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
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-cyan-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950"
      >
        Skip to main content
      </a>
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

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 lg:p-6 focus:outline-none">
          <Suspense
            fallback={
              <div
                role="status"
                aria-live="polite"
                className="flex min-h-[300px] items-center justify-center rounded-2xl border border-slate-800 bg-[#081329] text-sm text-slate-300"
              >
                Loading workspace view...
              </div>
            }
          >
            {renderPage()}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
