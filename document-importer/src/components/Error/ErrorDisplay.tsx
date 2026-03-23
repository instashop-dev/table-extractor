/**
 * Error display component
 */

import { useDocumentProcessor } from '../../hooks/useDocumentProcessor';
import styles from './ErrorDisplay.module.css';

export function ErrorDisplay() {
  const { state, startOver } = useDocumentProcessor();

  if (!state.error) return null;

  const { error } = state;

  const getErrorIcon = () => {
    switch (error.type) {
      case 'UNSUPPORTED_FILE':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        );
      case 'DOC_NOT_SUPPORTED':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
        );
      case 'NO_TABLE_FOUND':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <line x1="3" y1="9" x2="21" y2="9" />
            <line x1="9" y1="21" x2="9" y2="9" />
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        );
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.icon}>{getErrorIcon()}</div>
        
        <h2 className={styles.title}>Something went wrong</h2>
        
        <p className={styles.message}>{error.message}</p>
        
        {error.type === 'DOC_NOT_SUPPORTED' && (
          <div className={styles.suggestion}>
            <h3>Recommended next steps:</h3>
            <ul>
              <li>Convert your DOC file to DOCX using Microsoft Word</li>
              <li>Or save it as a PDF</li>
              <li>Both formats work reliably in the browser</li>
            </ul>
          </div>
        )}
        
        {error.type === 'NO_TABLE_FOUND' && (
          <div className={styles.suggestion}>
            <h3>Tips for better results:</h3>
            <ul>
              <li>Make sure your document contains clear tabular data</li>
              <li>Try a different file format (PDF or DOCX often work better)</li>
              <li>For images, ensure the text is clear and well-aligned</li>
            </ul>
          </div>
        )}
        
        <div className={styles.actions}>
          <button className={styles.retryButton} onClick={startOver}>
            Try another file
          </button>
        </div>
      </div>
    </div>
  );
}

export default ErrorDisplay;
