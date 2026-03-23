/**
 * Custom hook for document processing
 */

import { useCallback } from 'react';
import { useImporter } from '../context/ImporterContext';
import { detectFileType, isDocFile, createError, isFileTooLarge } from '../utils/file-utils';
import { extractFromPDF, extractFromDOCX, extractFromImage } from '../core/extractors';
import { detectHeaderRow, normalizeTable } from '../core/normalization';
import { DEFAULT_CONFIG } from '../types';
import type { TableCandidate, SelectedTable } from '../types';

/**
 * Hook for processing uploaded documents
 */
export function useDocumentProcessor() {
  const {
    state,
    setFile,
    setProgress,
    setTableCandidates,
    selectTable: selectTableAction,
    setNormalized,
    setError,
    reset,
  } = useImporter();

  /**
   * Process an uploaded file
   */
  const processFile = useCallback(async (file: File) => {
    // Reset state
    setFile(file);
    setProgress(0, 'Starting...');

    // Check file size
    if (isFileTooLarge(file, DEFAULT_CONFIG.maxFileSize)) {
      setError(createError(
        'MEMORY_LIMIT',
        `File is too large. Maximum size is ${DEFAULT_CONFIG.maxFileSize / 1024 / 1024}MB.`
      ));
      return;
    }

    // Detect file type
    const fileType = detectFileType(file);

    if (!fileType) {
      setError(createError(
        'UNSUPPORTED_FILE',
        'This file type is not supported. Please upload PDF, DOCX, or image files.'
      ));
      return;
    }

    if (isDocFile(file)) {
      setError(createError(
        'DOC_NOT_SUPPORTED',
        'DOC files are not reliably supported in-browser. Please convert to DOCX or PDF.'
      ));
      return;
    }

    try {
      let candidates: TableCandidate[] = [];

      // Route to appropriate extractor
      switch (fileType) {
        case 'pdf':
          candidates = await extractFromPDF(file, setProgress);
          break;
        case 'docx':
          candidates = await extractFromDOCX(file, setProgress);
          break;
        case 'image':
          candidates = await extractFromImage(file, setProgress);
          break;
        default:
          throw new Error('Unknown file type');
      }

      // Check if any tables found
      if (candidates.length === 0) {
        setError(createError(
          'NO_TABLE_FOUND',
          'We couldn\'t detect any tables in this file. Try a different file or convert to a different format.'
        ));
        return;
      }

      setTableCandidates(candidates);
    } catch (error) {
      console.error('Processing error:', error);
      setError(createError(
        'UNKNOWN',
        `An error occurred while processing the file: ${error instanceof Error ? error.message : 'Unknown error'}`
      ));
    }
  }, [setFile, setProgress, setTableCandidates, setError]);

  /**
   * Select a table candidate
   */
  const selectTable = useCallback((candidate: TableCandidate) => {
    const headerResult = detectHeaderRow(candidate);
    
    const selection: SelectedTable = {
      candidate,
      headerRowIndex: headerResult.suggestedIndex,
      suggestedHeaderRow: headerResult.suggestedIndex,
    };

    selectTableAction(selection);
  }, [selectTableAction]);

  /**
   * Set header row and normalize
   */
  const confirmHeaderRow = useCallback((headerRowIndex: number, customHeaders?: string[]) => {
    if (!state.selectedTable) return;

    const selection: SelectedTable = {
      ...state.selectedTable,
      headerRowIndex,
    };

    const normalized = normalizeTable(selection, customHeaders);
    setNormalized(normalized);
  }, [state.selectedTable, setNormalized]);

  /**
   * Start over
   */
  const startOver = useCallback(() => {
    reset();
  }, [reset]);

  return {
    state,
    processFile,
    selectTable,
    confirmHeaderRow,
    startOver,
  };
}

export default useDocumentProcessor;
