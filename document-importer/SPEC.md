# Document Importer - Technical Specification

## Project Overview

**Project Name:** Document Table Importer  
**Type:** Client-side Web Application (React + TypeScript + Vite)  
**Core Functionality:** Upload documents (PDF, DOCX, Images), extract tabular data locally in-browser, select header rows, and output normalized JSON data.  
**Target Users:** Data analysts, business users, and developers who need to import table data from documents without server-side processing.

---

## 1. Technical Architecture

### 1.1 Technology Stack

| Layer | Technology | Justification |
|-------|------------|---------------|
| Framework | React 18 + TypeScript | Component-based, strong typing, production-ready |
| Build Tool | Vite | Fast HMR, optimized builds, ESM native |
| PDF Processing | pdfjs-dist | Industry-standard client-side PDF parsing |
| DOCX Processing | mammoth + xml-js | Robust DOCX to HTML/text with table structure preservation |
| Image OCR | tesseract.js | Pure client-side OCR with Web Worker support |
| State Management | React Context + useReducer | Simple, built-in, no external dependencies |
| Styling | CSS Modules | Scoped styles, no runtime overhead |
| Testing | Vitest + React Testing Library | Fast, modern, Jest-compatible |

### 1.2 Module Architecture

```
src/
├── components/           # UI Components
│   ├── Upload/          # File upload area
│   ├── Processing/      # Processing states
│   ├── TablePreview/    # Table preview and selection
│   ├── HeaderSelection/ # Header row picker
│   └── Output/          # Final data preview
├── core/                # Core business logic
│   ├── extractors/      # Document extraction modules
│   │   ├── pdf-extractor.ts
│   │   ├── docx-extractor.ts
│   │   ├── image-extractor.ts
│   │   └── table-detector.ts
│   ├── normalization/   # Data normalization
│   │   ├── header-detection.ts
│   │   ├── table-normalizer.ts
│   │   └── index.ts
│   └── workers/         # Web Workers
│       ├── ocr.worker.ts
│       └── pdf.worker.ts
├── hooks/               # Custom React hooks
├── types/               # TypeScript interfaces
├── utils/               # Utility functions
└── App.tsx              # Main application
```

### 1.3 Data Flow

```
File Upload → File Type Detection → Extraction Pipeline 
    → Table Candidates → User Selection → Header Detection 
    → Normalization → Output JSON
```

---

## 2. UI/UX Specification

### 2.1 Design System

#### Color Palette
| Token | Hex | Usage |
|-------|-----|-------|
| primary | #2563EB | Primary actions, links |
| primary-hover | #1D4ED8 | Button hover states |
| secondary | #64748B | Secondary text, borders |
| success | #10B981 | Success states, valid |
| warning | #F59E0B | Warnings, suggestions |
| error | #EF4444 | Errors, invalid states |
| background | #F8FAFC | Page background |
| surface | #FFFFFF | Card backgrounds |
| surface-elevated | #F1F5F9 | Elevated surfaces |
| text-primary | #0F172A | Primary text |
| text-secondary | #475569 | Secondary text |
| text-muted | #94A3B8 | Muted, placeholder text |
| border | #E2E8F0 | Borders, dividers |

#### Typography
- **Font Family:** "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif
- **Headings:**
  - H1: 28px, 700 weight
  - H2: 22px, 600 weight
  - H3: 18px, 600 weight
- **Body:** 14px, 400 weight
- **Small:** 12px, 400 weight
- **Monospace:** "JetBrains Mono", "Fira Code", monospace (for data)

#### Spacing System
- Base unit: 4px
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64px

#### Border Radius
- Small: 4px (buttons, inputs)
- Medium: 8px (cards, panels)
- Large: 12px (modals, large cards)

### 2.2 Component Specifications

#### 2.2.1 Upload Area
- **Dimensions:** Min-height 200px, full width
- **Border:** 2px dashed #E2E8F0, 8px radius
- **Hover State:** Border color #2563EB, background #EFF6FF
- **Active (dragover):** Border color #2563EB, background #DBEAFE
- **Icon:** Upload cloud icon, 48px, #64748B
- **Text:** "Drag & drop your file here" + "or click to browse"
- **Supported formats note:** Small text below, #94A3B8

#### 2.2.2 Processing State
- **Layout:** Centered spinner + text
- **Spinner:** 40px, animated rotation, #2563EB
- **Stages:** 
  1. "Reading file..." (0-20%)
  2. "Parsing document..." (20-50%)
  3. "Detecting tables..." (50-80%)
  4. "Preparing preview..." (80-100%)
- **Cancel button:** Secondary style, right-aligned

#### 2.2.3 Table Candidate Card
- **Dimensions:** Full width, auto height
- **Header:** Source type icon + "Page X, Table Y" + extraction method badge
- **Preview:** Max 5 rows displayed, scrollable if needed
- **Footer:** "Select this table" button
- **Selected state:** Border #2563EB, background #EFF6FF

#### 2.2.4 Header Selection Table
- **Row hover:** Background #F1F5F9
- **Selected row:** Background #DBEAFE, left border 3px #2563EB
- **Suggested badge:** Small pill, #FEF3C7 background, #92400E text
- **Column headers:** Clickable for renaming

#### 2.2.5 Output Preview
- **JSON view:** Syntax highlighted, monospace
- **Table view:** Full data table with headers
- **Actions:** "Copy JSON", "Download JSON", "Start Over"

---

## 3. Functionality Specification

### 3.1 File Type Detection

| Extension | MIME Type | Action |
|-----------|-----------|--------|
| .pdf | application/pdf | PDF extraction pipeline |
| .docx | application/vnd.openxmlformats-officedocument.wordprocessingml.document | DOCX extraction pipeline |
| .doc | application/msword | Show limitation message |
| .png | image/png | Image OCR pipeline |
| .jpg / .jpeg | image/jpeg | Image OCR pipeline |
| .webp | image/webp | Image OCR pipeline |

### 3.2 Extraction Pipeline

#### 3.2.1 PDF Extraction
1. Load PDF using pdfjs-dist
2. For each page:
   - Attempt text layer extraction
   - Detect table structures from text layout
   - If text is minimal/sparse, flag for OCR
3. Return array of TableCandidate objects

#### 3.2.2 DOCX Extraction
1. Parse DOCX using mammoth
2. Extract HTML with table elements
3. Convert HTML tables to 2D arrays
4. Return array of TableCandidate objects

#### 3.2.3 Image OCR Extraction
1. Load image into canvas
2. Run Tesseract.js OCR with Web Worker
3. Extract word bounding boxes
4. Apply spatial heuristics:
   - Group words into lines (Y proximity < 10px)
   - Detect column boundaries (X alignment clustering)
   - Build cell matrix from spatial grid
5. Return array of TableCandidate objects

### 3.3 Table Detection Heuristics

```typescript
interface TableDetectionOptions {
  minRows: number;           // Minimum rows to consider a table (default: 2)
  minColumns: number;        // Minimum columns (default: 2)
  minCellDensity: number;    // Min non-empty cells ratio (default: 0.3)
  rowHeightVariance: number; // Max variance for row detection (default: 20)
  columnGapThreshold: number;// Min gap to separate columns (default: 15)
}
```

### 3.4 Header Row Detection Algorithm

```typescript
function detectHeaderRow(rows: string[][]): {
  suggestedIndex: number;
  confidence: number;
  reasoning: string;
} {
  // Scoring criteria:
  // 1. Early position (rows 0-3 preferred)
  // 2. Low numeric density (fewer numbers = more likely headers)
  // 3. High text density (more non-empty cells)
  // 4. Short average cell length (< 30 chars)
  // 5. Low repetition (fewer duplicate values)
  // 6. High uniqueness (values appear once)
}
```

### 3.5 Table Normalization

```typescript
interface NormalizedTable {
  tableId: string;
  headers: string[];
  rows: Record<string, string | number | null>[];
  rawRows: string[][];
  meta: {
    sourceType: 'pdf' | 'docx' | 'image';
    pageNumber?: number;
    extractionMethod: 'native-table' | 'text-layout' | 'ocr-layout';
    headerRowIndex: number;
    warnings: string[];
  };
}
```

Normalization rules:
1. Trim whitespace from all cells
2. Normalize empty cells to `null`
3. Handle duplicate headers: `Name`, `Name_2`, `Name_3`
4. Fill missing headers: `Column_1`, `Column_2`, etc.
5. Detect and flag fully blank rows

---

## 4. Data Models

### 4.1 Core Types

```typescript
// Source document types
type SourceType = 'pdf' | 'docx' | 'doc' | 'image';

// Extraction method
type ExtractionMethod = 'native-table' | 'text-layout' | 'ocr-layout';

// Processing stage
type ProcessingStage = 'idle' | 'reading' | 'parsing' | 'detecting' | 'preview' | 'complete' | 'error';

// Table candidate from extraction
interface TableCandidate {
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
interface SelectedTable {
  candidate: TableCandidate;
  headerRowIndex: number;
  suggestedHeaderRow: number;
}

// Final normalized output
interface NormalizedTable {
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
interface AppState {
  stage: ProcessingStage;
  file: File | null;
  fileName: string;
  fileType: SourceType | null;
  tableCandidates: TableCandidate[];
  selectedTable: SelectedTable | null;
  normalizedTable: NormalizedTable | null;
  progress: number;
  error: Error | null;
}
```

---

## 5. Error Handling

### 5.1 Error Types and Messages

| Error Type | User Message | Recovery Action |
|------------|--------------|-----------------|
| UNSUPPORTED_FILE | "This file type is not supported. Please upload PDF, DOCX, or image files." | Show upload again |
| DOC_NOT_SUPPORTED | "DOC files are not reliably supported in-browser. Please convert to DOCX or PDF." | Suggest conversion |
| CORRUPTED_FILE | "The file appears to be corrupted or invalid." | Retry with different file |
| EMPTY_DOCUMENT | "No text content found in this document." | Suggest different file |
| NO_TABLE_FOUND | "We couldn't detect any tables in this file." | Offer manual table input |
| OCR_FAILED | "Text recognition failed. The image may be too blurry or low quality." | Retry with better image |
| PASSWORD_PROTECTED | "This PDF is password protected. Please remove the password and try again." | Request unprotected file |
| MEMORY_LIMIT | "This file is too large to process in-browser. Try a smaller file." | Suggest file size reduction |
| PROCESSING_TIMEOUT | "Processing took too long. The file may be too complex." | Offer to cancel or retry |

---

## 6. Performance Requirements

### 6.1 Configuration

```typescript
interface PerformanceConfig {
  maxFileSize: number;        // 50MB default
  maxPages: number;           // 100 pages default
  maxImageDimension: number; // 5000px default
  ocrTimeout: number;         // 120s default
  pdfParseTimeout: number;   // 60s default
  workerCount: number;       // navigator.hardwareConcurrency - 1
}
```

### 6.2 Web Worker Strategy

- **OCR Worker:** Dedicated Tesseract.js worker for image processing
- **PDF Worker:** Optional worker for heavy PDF parsing (future enhancement)
- **Communication:** MessagePort-based with progress callbacks

### 6.3 Memory Management

- Release object URLs after use
- Clear large arrays when switching files
- Use virtualization for large table previews

---

## 7. Accessibility Requirements

- All interactive elements keyboard accessible
- Focus visible states on all buttons
- ARIA labels on icon-only buttons
- Loading states announced to screen readers
- Error messages use role="alert"
- Color contrast minimum 4.5:1 for text

---

## 8. Testing Strategy

### 8.1 Unit Tests
- Header detection algorithm
- Table normalization (duplicate headers, missing headers)
- File type detection
- String utilities

### 8.2 Integration Tests
- Full extraction flow (mocked)
- User interaction flows
- Error state rendering

### 8.3 Test Fixtures
- `fixtures/sample-table.pdf` - Digital PDF with table
- `fixtures/sample-table.docx` - DOCX with table
- `fixtures/sample-table.png` - Image with table text
- `fixtures/sample-data.json` - Expected output for each

---

## 9. Acceptance Criteria

### 9.1 Functional Requirements
- [ ] User can upload PDF, DOCX, PNG, JPG, JPEG, WEBP files
- [ ] User can drag and drop files
- [ ] Extraction runs entirely client-side
- [ ] Multiple table candidates are detected
- [ ] User can preview each table candidate
- [ ] User can select the correct table
- [ ] User can choose header row by clicking
- [ ] System suggests likely header row
- [ ] Normalized JSON output is generated
- [ ] Output includes headers array and rows array

### 9.2 UX Requirements
- [ ] Processing states are clearly shown
- [ ] Progress is indicated
- [ ] Errors are handled gracefully with helpful messages
- [ ] User can cancel processing
- [ ] UI is responsive
- [ ] Files stay on device (privacy note visible)

### 9.3 Technical Requirements
- [ ] No server calls for processing
- [ ] Web Workers used for OCR
- [ ] Main thread not blocked
- [ ] TypeScript strict mode enabled
- [ ] Clean module architecture

