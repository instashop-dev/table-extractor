/**
 * PDF extraction module
 * Uses pdfjs-dist for client-side PDF parsing
 */

import * as pdfjsLib from 'pdfjs-dist';
import type { TableCandidate, ProgressCallback, SourceType, ExtractionMethod } from '../../types';
import { generateId } from '../../utils/file-utils';
import { detectTablesInText } from './table-detector';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

interface TextItemWithPosition {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Extract tables from PDF file
 */
export async function extractFromPDF(
  file: File,
  onProgress: ProgressCallback
): Promise<TableCandidate[]> {
  const candidates: TableCandidate[] = [];
  
  onProgress(10, 'Reading PDF file...');
  
  // Read file as ArrayBuffer
  const arrayBuffer = await file.arrayBuffer();
  
  onProgress(20, 'Parsing PDF document...');
  
  // Load PDF document
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const numPages = pdf.numPages;
  
  // Process each page
  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const progress = 20 + ((pageNum / numPages) * 60);
    onProgress(progress, `Processing page ${pageNum} of ${numPages}...`);
    
    try {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      // Extract text items with positions
      const textItems: TextItemWithPosition[] = [];
      for (const item of textContent.items) {
        if ('str' in item && typeof item.str === 'string') {
          textItems.push({
            text: item.str,
            x: item.transform[4],
            y: item.transform[5],
            width: item.width,
            height: item.height || 12,
          });
        }
      }
      
      if (textItems.length === 0) {
        // Page might be scanned - skip for now
        continue;
      }
      
      // Group text into lines and detect tables
      const pageText = textItems.map(t => t.text).join(' ');
      const tables = detectTablesInText(pageText, textItems);
      
      for (let tableIdx = 0; tableIdx < tables.length; tableIdx++) {
        const table = tables[tableIdx];
        
        if (table.length >= 2 && table[0].length >= 2) {
          candidates.push({
            id: generateId('pdf'),
            sourceType: 'pdf' as SourceType,
            pageNumber: pageNum,
            tableIndex: tableIdx,
            confidence: calculateTableConfidence(table),
            rows: table,
            meta: {
              extractionMethod: 'text-layout' as ExtractionMethod,
              warnings: [],
              rawText: pageText.slice(0, 500),
            },
          });
        }
      }
    } catch (error) {
      console.warn(`Error processing page ${pageNum}:`, error);
    }
  }
  
  onProgress(90, 'Preparing preview...');
  
  if (candidates.length === 0) {
    // Try to extract any structured content as fallback
    const fallback = await extractFallbackTable(file);
    if (fallback) {
      candidates.push(fallback);
    }
  }
  
  return candidates;
}

/**
 * Calculate confidence score for extracted table
 */
function calculateTableConfidence(table: string[][]): number {
  if (table.length < 2) return 0;
  
  // Check column consistency
  const colCounts = table.map(row => row.length);
  const avgCols = colCounts.reduce((a, b) => a + b, 0) / colCounts.length;
  const variance = colCounts.reduce((sum, c) => sum + Math.pow(c - avgCols, 2), 0) / colCounts.length;
  
  // Lower variance = higher confidence
  const consistencyScore = Math.max(0, 1 - variance / avgCols);
  
  // Check for non-empty cells
  const nonEmptyCells = table.flat().filter(c => c.trim()).length;
  const totalCells = table.flat().length;
  const densityScore = nonEmptyCells / totalCells;
  
  return Math.min(1, (consistencyScore * 0.5 + densityScore * 0.5) * 1.2);
}

/**
 * Fallback table extraction using simple text parsing
 */
async function extractFallbackTable(file: File): Promise<TableCandidate | null> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const page = await pdf.getPage(1);
    const textContent = await page.getTextContent();
    
    const text: string[] = [];
    for (const item of textContent.items) {
      if ('str' in item) {
        text.push(item.str);
      }
    }
    
    const fullText = text.join('\n');
    
    if (!fullText.trim()) {
      return null;
    }
    
    // Try to parse as tab/comma separated
    const lines = fullText.split('\n').filter(l => l.trim());
    const rows = lines.map(line => {
      // Try tab first, then comma
      if (line.includes('\t')) {
        return line.split('\t').map(cell => cell.trim());
      }
      // Simple comma split (not perfect for complex CSVs)
      return line.split(',').map(cell => cell.trim());
    });
    
    // Filter to likely tables (multiple columns)
    const validRows = rows.filter(row => row.length >= 2);
    
    if (validRows.length >= 2) {
      return {
        id: generateId('pdf'),
        sourceType: 'pdf',
        pageNumber: 1,
        tableIndex: 0,
        confidence: 0.3,
        rows: validRows,
        meta: {
          extractionMethod: 'text-layout',
          warnings: ['Table detected via fallback method - may not be accurate'],
          rawText: fullText.slice(0, 500),
        },
      };
    }
    
    return null;
  } catch {
    return null;
  }
}

export default { extract: extractFromPDF };
