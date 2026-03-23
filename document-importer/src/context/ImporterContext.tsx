/**
 * Application state management
 */

import React, { createContext, useContext, useReducer } from 'react';
import type { ReactNode } from 'react';
import type {
  AppState,
  AppAction,
  TableCandidate,
  SelectedTable,
  NormalizedTable,
  AppError,
  ProcessingStage,
} from '../types';

const initialState: AppState = {
  stage: 'idle',
  file: null,
  fileName: '',
  fileType: null,
  tableCandidates: [],
  selectedTable: null,
  normalizedTable: null,
  progress: 0,
  progressMessage: '',
  error: null,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_FILE':
      return {
        ...initialState,
        file: action.payload,
        fileName: action.payload?.name || '',
      };
    case 'SET_STAGE':
      return { ...state, stage: action.payload };
    case 'SET_PROGRESS':
      return {
        ...state,
        progress: action.payload.progress,
        progressMessage: action.payload.message,
      };
    case 'SET_TABLE_CANDIDATES':
      return {
        ...state,
        tableCandidates: action.payload,
        stage: action.payload.length > 0 ? 'preview' : 'error',
      };
    case 'SELECT_TABLE':
      return {
        ...state,
        selectedTable: action.payload,
      };
    case 'SET_NORMALIZED':
      return {
        ...state,
        normalizedTable: action.payload,
        stage: 'complete',
      };
    case 'SET_ERROR':
      return {
        ...state,
        stage: 'error',
        error: action.payload,
      };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

interface ImporterContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  setFile: (file: File | null) => void;
  setStage: (stage: ProcessingStage) => void;
  setProgress: (progress: number, message: string) => void;
  setTableCandidates: (candidates: TableCandidate[]) => void;
  selectTable: (selection: SelectedTable) => void;
  setNormalized: (table: NormalizedTable) => void;
  setError: (error: AppError) => void;
  reset: () => void;
}

const ImporterContext = createContext<ImporterContextValue | null>(null);

export function ImporterProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const value: ImporterContextValue = {
    state,
    dispatch,
    setFile: (file) => dispatch({ type: 'SET_FILE', payload: file }),
    setStage: (stage) => dispatch({ type: 'SET_STAGE', payload: stage }),
    setProgress: (progress, message) =>
      dispatch({ type: 'SET_PROGRESS', payload: { progress, message } }),
    setTableCandidates: (candidates) =>
      dispatch({ type: 'SET_TABLE_CANDIDATES', payload: candidates }),
    selectTable: (selection) => dispatch({ type: 'SELECT_TABLE', payload: selection }),
    setNormalized: (table) => dispatch({ type: 'SET_NORMALIZED', payload: table }),
    setError: (error) => dispatch({ type: 'SET_ERROR', payload: error }),
    reset: () => dispatch({ type: 'RESET' }),
  };

  return (
    <ImporterContext.Provider value={value}>
      {children}
    </ImporterContext.Provider>
  );
}

export function useImporter() {
  const context = useContext(ImporterContext);
  if (!context) {
    throw new Error('useImporter must be used within an ImporterProvider');
  }
  return context;
}

export default ImporterContext;
