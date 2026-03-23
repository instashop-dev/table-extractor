# Document Table Importer

A production-quality, client-side-only web application that extracts tabular data from PDFs, DOCX files, and images directly in the browser. Built with React, TypeScript, and Vite.

## Features

- **Client-side only**: All processing happens in the browser - files never leave the user's device
- **Multiple format support**: PDF, DOCX, PNG, JPG, JPEG, WEBP
- **Smart table detection**: Automatically detects tables in documents using multiple heuristics
- **Header row detection**: Intelligent algorithms suggest the most likely header row
- **Manual override**: Users can select any row as headers and edit column names
- **Normalized output**: Clean JSON or CSV output ready for downstream processing
- **Accessible**: Keyboard navigable with ARIA support

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run tests
npm test
```

## Usage

1. Open the application in a browser
2. Drag and drop a PDF, DOCX, or image file
3. Wait for the extraction to complete
4. Review extracted tables and select the correct one
5. Click on a row to mark it as the header
6. Optionally edit column names
7. Export as JSON or CSV

## Architecture

```
src/
├── components/           # React UI components
│   ├── Upload/           # Drag & drop file upload
│   ├── Processing/       # Processing state UI
│   ├── TablePreview/     # Table candidate selection
│   ├── HeaderSelection/ # Header row picker
│   ├── Output/          # Final data preview
│   └── Error/           # Error display
├── core/
│   ├── extractors/      # Document parsing
│   │   ├── pdf-extractor.ts
│   │   ├── docx-extractor.ts
│   │   ├── image-extractor.ts
│   │   └── table-detector.ts
│   └── normalization/   # Data processing
│       ├── header-detection.ts
│       └── table-normalizer.ts
├── context/             # State management
├── hooks/               # Custom React hooks
├── types/               # TypeScript definitions
└── utils/              # Helper functions
```

## Supported Formats

| Format | Extension | Support Level |
|--------|-----------|----------------|
| PDF | .pdf | Full - text and table extraction |
| DOCX | .docx | Full - native table structure |
| DOC | .doc | Not supported - graceful fallback message |
| PNG | .png | Full - OCR with layout detection |
| JPG | .jpg | Full - OCR with layout detection |
| JPEG | .jpeg | Full - OCR with layout detection |
| WEBP | .webp | Full - OCR with layout detection |

## Extraction Methods

The system uses different extraction strategies:

- **native-table**: For DOCX files with native table elements
- **text-layout**: For PDFs with text that can be parsed as tabular data
- **ocr-layout**: For images and scanned documents using Tesseract.js

## Privacy Model

**Important**: This application does not make any network requests for document processing. All extraction happens entirely within the browser using:
- pdfjs-dist for PDF parsing
- mammoth for DOCX parsing
- tesseract.js for image OCR

Users are shown a privacy notice confirming that files stay on their device.

## Limitations

1. **DOC files**: Not reliably supported in-browser. Users are shown a helpful message to convert to DOCX or PDF.
2. **Scanned PDFs**: Only works if the PDF has a text layer. Pure image scans require OCR (treated as images).
3. **Complex tables**: May not perfectly extract merged cells or very complex layouts.
4. **Large files**: Processing may be slow for very large documents.
5. **OCR quality**: Depends on image clarity and text contrast.

## Performance Considerations

- Maximum file size: 50MB (configurable)
- Maximum pages: 100 (configurable)
- OCR timeout: 2 minutes
- PDF parse timeout: 1 minute

The application uses:
- Lazy loading for heavy libraries
- Progress reporting for long operations
- Memory cleanup after processing

## Output Format

```json
{
  "tableId": "tbl_123",
  "headers": ["Name", "Email", "Role"],
  "rows": [
    { "Name": "John", "Email": "john@example.com", "Role": "Admin" },
    { "Name": "Jane", "Email": "jane@example.com", "Role": "User" }
  ],
  "rawRows": [
    ["Name", "Email", "Role"],
    ["John", "john@example.com", "Admin"],
    ["Jane", "jane@example.com", "User"]
  ],
  "meta": {
    "sourceType": "pdf",
    "pageNumber": 2,
    "extractionMethod": "text-layout",
    "headerRowIndex": 0,
    "warnings": []
  }
}
```

## Testing

```bash
# Run unit tests
npm test

# Run tests in watch mode
npm run test:watch
```

The test suite includes:
- Header detection algorithm tests
- Table normalization tests
- Duplicate/missing header handling
- File type detection
- CSV/JSON export

## Future Enhancements

Possible improvements for future versions:
- Web Worker for PDF parsing
- Support for more image formats (TIFF, HEIC)
- Better OCR layout detection
- Table structure validation
- Data type inference (dates, emails, etc.)

## License

MIT
