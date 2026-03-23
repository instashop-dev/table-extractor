/**
 * Document Importer - Main Application
 * 
 * A client-side document processing application that extracts
 * tabular data from PDFs, DOCX files, and images.
 */

import { ImporterProvider, useImporter } from './context/ImporterContext';
import { UploadArea } from './components/Upload';
import { ProcessingState } from './components/Processing';
import { TablePreview } from './components/TablePreview';
import { HeaderSelection } from './components/HeaderSelection';
import { OutputPreview } from './components/Output';
import { ErrorDisplay } from './components/Error';
import './App.css';

function AppContent() {
  const { state } = useImporter();

  const renderContent = () => {
    switch (state.stage) {
      case 'idle':
        return <UploadArea />;
      
      case 'reading':
      case 'parsing':
      case 'detecting':
      case 'preview':
        if (state.error) {
          return <ErrorDisplay />;
        }
        return <ProcessingState />;
      
      case 'complete':
        return (
          <>
            {state.selectedTable && !state.normalizedTable && (
              <HeaderSelection />
            )}
            {state.normalizedTable && (
              <OutputPreview />
            )}
          </>
        );
      
      case 'error':
        return <ErrorDisplay />;
      
      default:
        return <UploadArea />;
    }
  };

  // Show table preview when candidates are available but not yet selected
  const showTablePreview = state.tableCandidates.length > 0 && 
    !state.selectedTable && 
    state.stage !== 'error';

  return (
    <div className="app">
      <header className="app-header">
        <h1>Document Importer</h1>
        <p>Extract tables from PDF, DOCX, and images</p>
      </header>

      <main className="app-main">
        {showTablePreview ? (
          <TablePreview candidates={state.tableCandidates} />
        ) : (
          renderContent()
        )}
      </main>

      <footer className="app-footer">
        <p>All processing happens in your browser. Your files never leave your device.</p>
      </footer>
    </div>
  );
}

function App() {
  return (
    <ImporterProvider>
      <AppContent />
    </ImporterProvider>
  );
}

export default App;
