/**
 * DOCX extraction module
 * Uses mammoth for client-side DOCX parsing
 */

import mammoth from 'mammoth';
import type { TableCandidate, ProgressCallback, SourceType, ExtractionMethod } from '../../types';
import { generateId } from '../../utils/file-utils';

/**
 * Extract tables from DOCX file
 */
export async function extractFromDOCX(
  file: File,
  onProgress: ProgressCallback
): Promise<TableCandidate[]> {
  const candidates: TableCandidate[] = [];
  
  onProgress(10, 'Reading DOCX file...');
  
  // Read file as ArrayBuffer
  const arrayBuffer = await file.arrayBuffer();
  
  onProgress(30, 'Parsing document...');
  
  // Extract raw HTML with table elements
  const result = await mammoth.convertToHtml({ arrayBuffer });
  
  if (result.value) {
    onProgress(60, 'Detecting tables...');
    
    // Parse HTML and extract tables
    const parser = new DOMParser();
    const doc = parser.parseFromString(result.value, 'text/html');
    const tables = doc.querySelectorAll('table');
    
    let tableIndex = 0;
    for (const table of tables) {
      const rows = parseHTMLTable(table);
      
      if (rows.length >= 2 && rows[0].length >= 2) {
        candidates.push({
          id: generateId('docx'),
          sourceType: 'docx' as SourceType,
          tableIndex,
          confidence: calculateTableConfidence(rows),
          rows,
          meta: {
            extractionMethod: 'native-table' as ExtractionMethod,
            warnings: [],
          },
        });
        tableIndex++;
      }
    }
    
    // If no native tables found, try to find table-like structures in text
    if (candidates.length === 0) {
      onProgress(70, 'Analyzing document structure...');
      const fallbackTables = extractFromTextContent(result.value);
      candidates.push(...fallbackTables);
    }
  }
  
  onProgress(90, 'Preparing preview...');
  
  return candidates;
}

/**
 * Parse HTML table into 2D array
 */
function parseHTMLTable(table: Element): string[][] {
  const rows: string[][] = [];
  const trs = table.querySelectorAll('tr');
  
  for (const tr of trs) {
    const cells: string[] = [];
    const tds = tr.querySelectorAll('td, th');
    
    for (const td of tds) {
      // Get text content, preserve line breaks
      let text = td.textContent || '';
      text = text.replace(/\s+/g, ' ').trim();
      cells.push(text);
    }
    
    if (cells.length > 0) {
      rows.push(cells);
    }
  }
  
  return rows;
}

/**
 * Extract tables from text content when no native tables found
 */
function extractFromTextContent(html: string): TableCandidate[] {
  const candidates: TableCandidate[] = [];
  
  // Find text that looks like table data (multiple lines with similar structure)
  const textContent = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const lines = textContent.split(/[.!?\n]/).filter(l => l.trim().length > 10);
  
  // Look for patterns that suggest tabular data
  const tablePatterns: string[][] = [];
  let currentTable: string[] = [];
  
  for (const line of lines) {
    // Check if line has multiple delimited values
    const delimiters = ['\t', '|', ',', ';'];
    let found = false;
    
    for (const delimiter of delimiters) {
      if (line.includes(delimiter)) {
        const parts = line.split(delimiter).map(p => p.trim()).filter(p => p);
        if (parts.length >= 2) {
          currentTable.push(parts.join('\t'));
          found = true;
          break;
        }
      }
    }
    
    if (found && currentTable.length >= 3) {
      tablePatterns.push([...currentTable]);
      currentTable = [];
    }
  }
  
  // Convert to candidates
  for (let i = 0; i < tablePatterns.length; i++) {
    const rows = tablePatterns[i].map(row => row.split('\t'));
    if (rows.length >= 2 && rows[0].length >= 2) {
      candidates.push({
        id: generateId('docx'),
        sourceType: 'docx',
        tableIndex: i,
        confidence: 0.4,
        rows,
        meta: {
          extractionMethod: 'text-layout',
          warnings: ['Table reconstructed from text - may not be accurate'],
        },
      });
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
  
  return Math.min(1, (consistencyScore * 0.6 + densityScore * 0.4) * 1.2);
}

export default { extract: extractFromDOCX };
