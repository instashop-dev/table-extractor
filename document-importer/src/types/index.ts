/**
 * Core type definitions for the Document Importer
 */

// Source document types
export type SourceType = 'pdf' | 'docx' | 'doc' | 'image';

// Extraction method used
export type ExtractionMethod = 'native-table' | 'text-layout' | 'ocr-layout';

// Processing stage
export type ProcessingStage = 
  | 'idle' 
  | 'reading' 
  | 'parsing' 
  | 'detecting' 
  | 'preview' 
  | 'complete' 
  | 'error';

// Table candidate extracted from document
export interface TableCandidate {
  id: string;
  sourceType: SourceType;
  pageNumber?: number;
  tableIndex: number;
  confidence: number;
  rows: string[][];
  meta: {
    extractionMethod: ExtractionMethod;
    warnings: string[];
    rawText?: string;
  };
}

// User's selected table with header
export interface SelectedTable {
  candidate: TableCandidate;
  headerRowIndex: number;
  suggestedHeaderRow: number;
}

// Final normalized output
export interface NormalizedTable {
  tableId: string;
  headers: string[];
  rows: Record<string, string | number | null>[];
  rawRows: string[][];
  meta: {
    sourceType: SourceType;
    pageNumber?: number;
    extractionMethod: ExtractionMethod;
    headerRowIndex: number;
    warnings: string[];
  };
}

// Application state
export interface AppState {
  stage: ProcessingStage;
  file: File | null;
  fileName: string;
  fileType: SourceType | null;
  tableCandidates: TableCandidate[];
  selectedTable: SelectedTable | null;
  normalizedTable: NormalizedTable | null;
  progress: number;
  progressMessage: string;
  error: AppError | null;
}

// Error types
export type ErrorType = 
  | 'UNSUPPORTED_FILE'
  | 'DOC_NOT_SUPPORTED'
  | 'CORRUPTED_FILE'
  | 'EMPTY_DOCUMENT'
  | 'NO_TABLE_FOUND'
  | 'OCR_FAILED'
  | 'PASSWORD_PROTECTED'
  | 'MEMORY_LIMIT'
  | 'PROCESSING_TIMEOUT'
  | 'UNKNOWN';

export interface AppError {
  type: ErrorType;
  message: string;
  recoverable: boolean;
}

// Processing progress callback
export interface ProgressCallback {
  (progress: number, message: string): void;
}

// Extractor interface
export interface Extractor {
  extract(
    file: File,
    onProgress: ProgressCallback
  ): Promise<TableCandidate[]>;
}

// Configuration
export interface ImporterConfig {
  maxFileSize: number;
  maxPages: number;
  maxImageDimension: number;
  ocrTimeout: number;
  pdfParseTimeout: number;
}

// Default configuration
export const DEFAULT_CONFIG: ImporterConfig = {
  maxFileSize: 50 * 1024 * 1024, // 50MB
  maxPages: 100,
  maxImageDimension: 5000,
  ocrTimeout: 120000, // 2 minutes
  pdfParseTimeout: 60000, // 1 minute
};

// Header detection result
export interface HeaderDetectionResult {
  suggestedIndex: number;
  confidence: number;
  reasoning: string;
}

// File type info
export interface FileTypeInfo {
  type: SourceType;
  extension: string;
  mimeType: string;
  supported: boolean;
}

// Supported file types
export const SUPPORTED_FILE_TYPES: FileTypeInfo[] = [
  { type: 'pdf', extension: '.pdf', mimeType: 'application/pdf', supported: true },
  { type: 'docx', extension: '.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', supported: true },
  { type: 'doc', extension: '.doc', mimeType: 'application/msword', supported: false },
  { type: 'image', extension: '.png', mimeType: 'image/png', supported: true },
  { type: 'image', extension: '.jpg', mimeType: 'image/jpeg', supported: true },
  { type: 'image', extension: '.jpeg', mimeType: 'image/jpeg', supported: true },
  { type: 'image', extension: '.webp', mimeType: 'image/webp', supported: true },
];

// Action types for reducer
export type AppAction =
  | { type: 'SET_FILE'; payload: File | null }
  | { type: 'SET_STAGE'; payload: ProcessingStage }
  | { type: 'SET_PROGRESS'; payload: { progress: number; message: string } }
  | { type: 'SET_TABLE_CANDIDATES'; payload: TableCandidate[] }
  | { type: 'SELECT_TABLE'; payload: SelectedTable }
  | { type: 'SET_NORMALIZED'; payload: NormalizedTable }
  | { type: 'SET_ERROR'; payload: AppError }
  | { type: 'RESET' };
