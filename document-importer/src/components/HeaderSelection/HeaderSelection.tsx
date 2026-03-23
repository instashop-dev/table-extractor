/**
 * Header row selection component
 */

import { useState } from 'react';
import { useDocumentProcessor } from '../../hooks/useDocumentProcessor';
import { detectHeaderRow } from '../../core/normalization';
import styles from './HeaderSelection.module.css';

export function HeaderSelection() {
  const { state, confirmHeaderRow } = useDocumentProcessor();
  const [selectedRow, setSelectedRow] = useState<number>(
    state.selectedTable?.headerRowIndex ?? 0
  );
  const [customHeaders, setCustomHeaders] = useState<string[] | undefined>();

  if (!state.selectedTable) return null;

  const { candidate } = state.selectedTable;
  const headerResult = detectHeaderRow(candidate);

  const handleRowClick = (rowIndex: number) => {
    setSelectedRow(rowIndex);
  };

  const handleConfirm = () => {
    confirmHeaderRow(selectedRow, customHeaders);
  };

  const handleHeaderEdit = (index: number, value: string) => {
    const newHeaders = [...(customHeaders || candidate.rows[selectedRow])];
    newHeaders[index] = value;
    setCustomHeaders(newHeaders);
  };

  const displayHeaders = customHeaders || candidate.rows[selectedRow];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>Select Header Row</h2>
        <p className={styles.subtitle}>
          Click on a row to use it as column headers
        </p>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr className={styles.headerRow}>
              <th className={styles.rowNumber}>#</th>
              {displayHeaders.map((header, index) => (
                <th key={index} className={styles.headerCell}>
                  <input
                    type="text"
                    value={header}
                    onChange={(e) => handleHeaderEdit(index, e.target.value)}
                    className={styles.headerInput}
                    aria-label={`Column ${index + 1} header`}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {candidate.rows.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className={`${styles.row} ${rowIndex === selectedRow ? styles.selected : ''} ${rowIndex === headerResult.suggestedIndex ? styles.suggested : ''}`}
                onClick={() => handleRowClick(rowIndex)}
                tabIndex={0}
                role="button"
                aria-pressed={rowIndex === selectedRow}
                onKeyDown={(e) => e.key === 'Enter' && handleRowClick(rowIndex)}
              >
                <td className={styles.rowNumber}>
                  {rowIndex + 1}
                  {rowIndex === headerResult.suggestedIndex && (
                    <span className={styles.suggestedBadge}>Suggested</span>
                  )}
                </td>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className={styles.cell}>
                    {cell || '-'}
                  </td>
                ))}
                {/* Fill empty cells to match header count */}
                {row.length < displayHeaders.length &&
                  Array.from({ length: displayHeaders.length - row.length }).map((_, i) => (
                    <td key={`empty-${i}`} className={styles.cell}>-</td>
                  ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.footer}>
        <div className={styles.info}>
          <p>
            <strong>{candidate.rows.length}</strong> rows total, 
            using row <strong>{selectedRow + 1}</strong> as headers
          </p>
          <p className={styles.confidence}>
            Header detection confidence: {Math.round(headerResult.confidence * 100)}%
          </p>
        </div>
        
        <button 
          className={styles.confirmButton}
          onClick={handleConfirm}
        >
          Continue with these headers
        </button>
      </div>
    </div>
  );
}

export default HeaderSelection;
