/**
 * Processing state component
 */

import { useDocumentProcessor } from '../../hooks/useDocumentProcessor';
import styles from './ProcessingState.module.css';

export function ProcessingState() {
  const { state } = useDocumentProcessor();

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.spinnerContainer}>
          <div className={styles.spinner} />
        </div>
        
        <h2 className={styles.title}>Processing your document</h2>
        
        <div className={styles.progressContainer}>
          <div className={styles.progressBar}>
            <div 
              className={styles.progressFill} 
              style={{ width: `${state.progress}%` }}
            />
          </div>
          <span className={styles.progressText}>{Math.round(state.progress)}%</span>
        </div>
        
        <p className={styles.message}>{state.progressMessage || 'Starting...'}</p>
        
        {state.fileName && (
          <p className={styles.fileName}>
            <svg 
              className={styles.fileIcon} 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            {state.fileName}
          </p>
        )}
      </div>
    </div>
  );
}

export default ProcessingState;
