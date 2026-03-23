/**
 * Table preview component - shows extracted table candidates
 */

import type { TableCandidate } from '../../types';
import { useDocumentProcessor } from '../../hooks/useDocumentProcessor';
import styles from './TablePreview.module.css';

interface TablePreviewProps {
  candidates: TableCandidate[];
}

export function TablePreview({ candidates }: TablePreviewProps) {
  const { selectTable, state } = useDocumentProcessor();

  const handleSelect = (candidate: TableCandidate) => {
    selectTable(candidate);
  };

  const getSourceIcon = (type: string) => {
    switch (type) {
      case 'pdf':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <text x="8" y="18" fontSize="6" fill="currentColor">PDF</text>
          </svg>
        );
      case 'docx':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <text x="7" y="18" fontSize="5" fill="currentColor">DOCX</text>
          </svg>
        );
      case 'image':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
        );
      default:
        return null;
    }
  };

  const getMethodBadge = (method: string) => {
    const labels: Record<string, string> = {
      'native-table': 'Native',
      'text-layout': 'Text',
      'ocr-layout': 'OCR',
    };
    return labels[method] || method;
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.7) return styles.high;
    if (confidence >= 0.4) return styles.medium;
    return styles.low;
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>Extracted Tables</h2>
        <p className={styles.subtitle}>
          Found {candidates.length} table{candidates.length !== 1 ? 's' : ''} in your document
        </p>
      </div>

      <div className={styles.candidates}>
        {candidates.map((candidate) => (
          <div 
            key={candidate.id} 
            className={`${styles.card} ${state.selectedTable?.candidate.id === candidate.id ? styles.selected : ''}`}
          >
            <div className={styles.cardHeader}>
              <div className={styles.sourceInfo}>
                <span className={styles.sourceIcon}>
                  {getSourceIcon(candidate.sourceType)}
                </span>
                <span className={styles.sourceText}>
                  {candidate.sourceType.toUpperCase()}
                  {candidate.pageNumber && ` - Page ${candidate.pageNumber}`}
                </span>
              </div>
              <div className={styles.badges}>
                <span className={styles.methodBadge}>
                  {getMethodBadge(candidate.meta.extractionMethod)}
                </span>
                <span className={`${styles.confidenceBadge} ${getConfidenceColor(candidate.confidence)}`}>
                  {Math.round(candidate.confidence * 100)}% confidence
                </span>
              </div>
            </div>

            <div className={styles.preview}>
              <table className={styles.table}>
                <tbody>
                  {candidate.rows.slice(0, 5).map((row, rowIndex) => (
                    <tr key={rowIndex} className={rowIndex === 0 ? styles.firstRow : ''}>
                      {row.slice(0, 6).map((cell, cellIndex) => (
                        <td key={cellIndex}>{cell || '-'}</td>
                      ))}
                      {row.length > 6 && <td className={styles.moreIndicator}>...</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
              {candidate.rows.length > 5 && (
                <p className={styles.moreRows}>
                  + {candidate.rows.length - 5} more rows
                </p>
              )}
            </div>

            <div className={styles.cardFooter}>
              <span className={styles.tableInfo}>
                {candidate.rows.length} rows × {candidate.rows[0]?.length || 0} columns
              </span>
              <button
                className={styles.selectButton}
                onClick={() => handleSelect(candidate)}
                aria-label={`Select table ${candidate.tableIndex + 1}`}
              >
                {state.selectedTable?.candidate.id === candidate.id ? 'Selected' : 'Select this table'}
              </button>
            </div>

            {candidate.meta.warnings.length > 0 && (
              <div className={styles.warnings}>
                {candidate.meta.warnings.map((warning, i) => (
                  <span key={i} className={styles.warning}>{warning}</span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default TablePreview;
