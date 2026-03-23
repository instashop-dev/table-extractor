/**
 * Image OCR extraction module
 * Uses tesseract.js for client-side OCR
 */

import Tesseract from 'tesseract.js';
import type { TableCandidate, ProgressCallback, SourceType, ExtractionMethod } from '../../types';
import { generateId } from '../../utils/file-utils';

interface OCRWord {
  text: string;
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
}

interface OCRLine {
  text: string;
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
}

interface OCRResultData {
  words?: Array<{ text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }>;
  lines?: Array<{ text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }>;
}

/**
 * Extract tables from image using OCR
 */
export async function extractFromImage(
  file: File,
  onProgress: ProgressCallback
): Promise<TableCandidate[]> {
  const candidates: TableCandidate[] = [];
  
  onProgress(10, 'Preparing image...');
  
  // Create image URL for processing
  const imageUrl = URL.createObjectURL(file);
  
  try {
    onProgress(20, 'Running OCR (this may take a moment)...');
    
    // Run OCR with progress reporting
    const result = await Tesseract.recognize(imageUrl, 'eng', {
      logger: (m) => {
        if (m.status === 'recognizing text') {
          const progress = 20 + m.progress * 50;
          onProgress(progress, `Recognizing text... ${Math.round(m.progress * 100)}%`);
        }
      },
    });
    
    onProgress(75, 'Analyzing text structure...');
    
    const data = result.data as unknown as OCRResultData;
    
    // Extract words with bounding boxes
    const words: OCRWord[] = (data.words || []).map((word) => ({
      text: word.text,
      bbox: word.bbox,
    }));
    
    if (words.length === 0) {
      // Try lines instead
      const lines: OCRLine[] = (data.lines || []).map((line) => ({
        text: line.text,
        bbox: line.bbox,
      }));
      
      if (lines.length > 0) {
        // Treat each line as a row
        const rows = lines.map(line => [line.text]);
        candidates.push({
          id: generateId('img'),
          sourceType: 'image' as SourceType,
          tableIndex: 0,
          confidence: 0.3,
          rows,
          meta: {
            extractionMethod: 'ocr-layout' as ExtractionMethod,
            warnings: ['No structured table detected - showing OCR text lines'],
          },
        });
      }
    } else {
      // Group words into table
      const table = reconstructTableFromWords(words);
      
      if (table.length >= 2 && table[0].length >= 1) {
        candidates.push({
          id: generateId('img'),
          sourceType: 'image' as SourceType,
          tableIndex: 0,
          confidence: calculateOCRConfidence(table),
          rows: table,
          meta: {
            extractionMethod: 'ocr-layout' as ExtractionMethod,
            warnings: [],
          },
        });
      }
    }
  } finally {
    // Clean up
    URL.revokeObjectURL(imageUrl);
  }
  
  onProgress(90, 'Preparing preview...');
  
  return candidates;
}

/**
 * Reconstruct table from OCR word bounding boxes
 */
function reconstructTableFromWords(words: OCRWord[]): string[][] {
  if (words.length === 0) return [];
  
  // Group words into lines based on Y coordinate
  const lines = groupWordsIntoLines(words);
  
  if (lines.length === 0) return [];
  
  // Detect column boundaries based on X positions
  const columnBounds = detectColumnBounds(lines);
  
  // Group words into cells based on column boundaries
  const table: string[][] = [];
  
  for (const line of lines) {
    const cells = groupWordsIntoCells(line, columnBounds);
    // Clean up cell text
    const cleanedCells = cells.map(cell => cell.replace(/\s+/g, ' ').trim());
    table.push(cleanedCells);
  }
  
  return table;
}

/**
 * Group words into lines based on Y proximity
 */
function groupWordsIntoLines(words: OCRWord[]): string[][] {
  if (words.length === 0) return [];
  
  // Sort by Y position
  const sorted = [...words].sort((a, b) => a.bbox.y0 - b.bbox.y0);
  
  const lines: string[][] = [];
  let currentLine: OCRWord[] = [];
  let currentY = sorted[0].bbox.y0;
  const lineThreshold = 15; // pixels
  
  for (const word of sorted) {
    if (Math.abs(word.bbox.y0 - currentY) < lineThreshold) {
      // Same line
      currentLine.push(word);
    } else {
      // New line
      if (currentLine.length > 0) {
        // Sort words in line by X position
        currentLine.sort((a, b) => a.bbox.x0 - b.bbox.x0);
        lines.push(currentLine.map(w => w.text));
      }
      currentLine = [word];
      currentY = word.bbox.y0;
    }
  }
  
  // Don't forget last line
  if (currentLine.length > 0) {
    currentLine.sort((a, b) => a.bbox.x0 - b.bbox.x0);
    lines.push(currentLine.map(w => w.text));
  }
  
  return lines;
}

/**
 * Detect column boundaries from lines of words
 */
function detectColumnBounds(lines: string[][]): number[] {
  if (lines.length === 0) return [];
  
  // Collect all X positions from all lines
  const xPositions: number[] = [];
  
  for (const line of lines) {
    // Use simple splitting for now
    // In a more sophisticated implementation, we'd track word X positions
    const parts = line.join(' ').split(/\s{2,}/);
    xPositions.push(parts.length);
  }
  
  // Estimate number of columns
  const colCounts = xPositions.filter(c => c > 0);
  if (colCounts.length === 0) return [0, 1000];
  
  // Use median or mode
  const avgCols = Math.round(colCounts.reduce((a, b) => a + b, 0) / colCounts.length);
  
  if (avgCols <= 1) {
    // Single column - return as-is
    return [];
  }
  
  // Create column boundaries (simple equal division)
  return Array.from({ length: avgCols + 1 }, (_, i) => i);
}

/**
 * Group words into cells based on column bounds
 */
function groupWordsIntoCells(line: string[], _bounds: number[]): string[] {
  if (line.length === 0) return [];
  
  if (_bounds.length === 0) {
    // No column detection - return entire line as single cell
    return [line.join(' ')];
  }
  
  // Simple approach: split by spaces
  // More sophisticated would use bounding box X positions
  return line;
}

/**
 * Calculate confidence for OCR table
 */
function calculateOCRConfidence(table: string[][]): number {
  if (table.length < 2) return 0.2;
  
  // Check for consistent column counts
  const colCounts = table.map(row => row.length);
  const avgCols = colCounts.reduce((a, b) => a + b, 0) / colCounts.length;
  const variance = colCounts.reduce((sum, c) => sum + Math.pow(c - avgCols, 2), 0) / colCounts.length;
  
  const consistencyScore = Math.max(0, 1 - variance / avgCols);
  
  // Check text density
  const nonEmptyCells = table.flat().filter(c => c.trim()).length;
  const totalCells = table.flat().length;
  const densityScore = totalCells > 0 ? nonEmptyCells / totalCells : 0;
  
  // OCR is inherently less confident
  return Math.min(0.7, consistencyScore * 0.4 + densityScore * 0.4);
}

export default { extract: extractFromImage };
