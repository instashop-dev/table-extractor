/**
 * Final output preview component
 */

import { useState } from 'react';
import { useDocumentProcessor } from '../../hooks/useDocumentProcessor';
import { toJSON, toCSV } from '../../core/normalization';
import styles from './OutputPreview.module.css';

type ViewMode = 'table' | 'json';

export function OutputPreview() {
  const { state, startOver } = useDocumentProcessor();
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [copied, setCopied] = useState(false);

  if (!state.normalizedTable) return null;

  const { normalizedTable } = state;

  const handleCopyJSON = async () => {
    const json = toJSON(normalizedTable);
    await navigator.clipboard.writeText(json);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadJSON = () => {
    const json = toJSON(normalizedTable);
    downloadFile(json, 'table-data.json', 'application/json');
  };

  const handleDownloadCSV = () => {
    const csv = toCSV(normalizedTable);
    downloadFile(csv, 'table-data.csv', 'text/csv');
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h2 className={styles.title}>Extraction Complete</h2>
          <p className={styles.subtitle}>
            {normalizedTable.rows.length} rows × {normalizedTable.headers.length} columns
          </p>
        </div>
        
        <div className={styles.viewToggle}>
          <button
            className={`${styles.toggleButton} ${viewMode === 'table' ? styles.active : ''}`}
            onClick={() => setViewMode('table')}
          >
            Table View
          </button>
          <button
            className={`${styles.toggleButton} ${viewMode === 'json' ? styles.active : ''}`}
            onClick={() => setViewMode('json')}
          >
            JSON View
          </button>
        </div>
      </div>

      {normalizedTable.meta.warnings.length > 0 && (
        <div className={styles.warnings}>
          {normalizedTable.meta.warnings.map((warning, i) => (
            <span key={i} className={styles.warning}>{warning}</span>
          ))}
        </div>
      )}

      <div className={styles.content}>
        {viewMode === 'table' ? (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.rowNumber}>#</th>
                  {normalizedTable.headers.map((header, index) => (
                    <th key={index}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {normalizedTable.rows.slice(0, 20).map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    <td className={styles.rowNumber}>{rowIndex + 1}</td>
                    {normalizedTable.headers.map((header, colIndex) => (
                      <td key={colIndex}>
                        {row[header] === null ? (
                          <span className={styles.emptyCell}>null</span>
                        ) : (
                          String(row[header])
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {normalizedTable.rows.length > 20 && (
              <p className={styles.moreRows}>
                Showing 20 of {normalizedTable.rows.length} rows
              </p>
            )}
          </div>
        ) : (
          <pre className={styles.jsonPreview}>
            {toJSON(normalizedTable)}
          </pre>
        )}
      </div>

      <div className={styles.actions}>
        <button className={styles.actionButton} onClick={handleCopyJSON}>
          {copied ? (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              Copy JSON
            </>
          )}
        </button>
        
        <button className={styles.actionButton} onClick={handleDownloadJSON}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download JSON
        </button>
        
        <button className={styles.actionButton} onClick={handleDownloadCSV}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
          Download CSV
        </button>
        
        <button className={styles.startOverButton} onClick={startOver}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
          Start Over
        </button>
      </div>
    </div>
  );
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default OutputPreview;
