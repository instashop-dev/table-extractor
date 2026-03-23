/**
 * Table normalization logic
 */

import type { SelectedTable, NormalizedTable } from '../../types';
import { generateId } from '../../utils/file-utils';

/**
 * Normalize a selected table with header row
 */
export function normalizeTable(
  selectedTable: SelectedTable,
  customHeaders?: string[]
): NormalizedTable {
  const { candidate, headerRowIndex } = selectedTable;
  const { rows, sourceType, pageNumber, meta } = candidate;

  // Get header row
  const headerRow = rows[headerRowIndex];
  
  // Process headers
  let headers = customHeaders || [...headerRow];
  const warnings: string[] = [];
  
  // Handle duplicate headers
  const { headers: processedHeaders, duplicatesFixed } = fixDuplicateHeaders(headers);
  headers = processedHeaders;
  if (duplicatesFixed > 0) {
    warnings.push(`Fixed ${duplicatesFixed} duplicate header(s)`);
  }
  
  // Handle missing/empty headers
  const { headers: filledHeaders, filled } = fillMissingHeaders(headers);
  headers = filledHeaders;
  if (filled > 0) {
    warnings.push(`Added placeholder names for ${filled} empty header(s)`);
  }
  
  // Trim whitespace from headers
  headers = headers.map(h => h.trim());
  
  // Get data rows (skip header row)
  const dataRows = rows.slice(headerRowIndex + 1);
  
  // Normalize rows
  const normalizedRows = normalizeRows(dataRows, headers, warnings);
  
  // Build result
  const result: NormalizedTable = {
    tableId: generateId('tbl'),
    headers,
    rows: normalizedRows,
    rawRows: rows,
    meta: {
      sourceType,
      pageNumber,
      extractionMethod: meta.extractionMethod,
      headerRowIndex,
      warnings,
    },
  };
  
  return result;
}

/**
 * Fix duplicate header names by adding suffix
 */
function fixDuplicateHeaders(headers: string[]): { headers: string[]; duplicatesFixed: number } {
  const result: string[] = [];
  const seen = new Map<string, number>();
  let duplicatesFixed = 0;
  
  for (const header of headers) {
    const trimmed = header.trim() || '';
    const key = trimmed.toLowerCase();
    
    if (!key) {
      result.push(trimmed);
      continue;
    }
    
    if (seen.has(key)) {
      const count = seen.get(key)! + 1;
      seen.set(key, count);
      result.push(`${trimmed}_${count}`);
      duplicatesFixed++;
    } else {
      seen.set(key, 1);
      result.push(trimmed);
    }
  }
  
  return { headers: result, duplicatesFixed };
}

/**
 * Fill missing/empty header names with placeholders
 */
function fillMissingHeaders(headers: string[]): { headers: string[]; filled: number } {
  const result: string[] = [];
  let filled = 0;
  let columnNum = 1;
  
  for (const header of headers) {
    const trimmed = header.trim();
    
    if (!trimmed) {
      result.push(`Column_${columnNum}`);
      filled++;
    } else {
      result.push(trimmed);
    }
    columnNum++;
  }
  
  return { headers: result, filled };
}

/**
 * Normalize data rows
 */
function normalizeRows(
  rows: string[][],
  headers: string[],
  warnings: string[]
): Record<string, string | number | null>[] {
  const maxCols = headers.length;
  const result: Record<string, string | number | null>[] = [];
  
  for (const row of rows) {
    // Skip fully blank rows
    if (isBlankRow(row)) {
      warnings.push('Skipped blank row');
      continue;
    }
    
    const normalizedRow: Record<string, string | number | null> = {};
    
    for (let col = 0; col < maxCols; col++) {
      const cellValue = col < row.length ? row[col] : '';
      const headerName = headers[col];
      
      // Trim whitespace
      const trimmed = cellValue.trim();
      
      // Convert to null if empty
      normalizedRow[headerName] = trimmed === '' ? null : tryParseNumber(trimmed);
    }
    
    result.push(normalizedRow);
  }
  
  return result;
}

/**
 * Check if a row is completely blank
 */
function isBlankRow(row: string[]): boolean {
  return row.every(cell => !cell.trim());
}

/**
 * Try to parse a string as a number
 */
function tryParseNumber(value: string): string | number {
  // Don't parse numbers that look like phone numbers, IDs, etc.
  const shouldNotParse = [
    /^\d{3}-\d{3}-\d{4}$/, // Phone
    /^\d{2}\/\d{2}\/\d{4}$/, // Date
    /^\d+$/, // Pure numbers but likely IDs
  ];
  
  for (const pattern of shouldNotParse) {
    if (pattern.test(value)) {
      return value;
    }
  }
  
  // Try to parse as number
  const num = Number(value);
  if (!isNaN(num) && value.trim() !== '') {
    return num;
  }
  
  return value;
}

/**
 * Convert normalized table to CSV
 */
export function toCSV(table: NormalizedTable): string {
  const { headers, rows } = table;
  
  // Escape CSV values
  const escape = (val: string | number | null): string => {
    const str = val === null ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  
  // Header row
  const lines = [headers.map(escape).join(',')];
  
  // Data rows
  for (const row of rows) {
    const values = headers.map(h => escape(row[h]));
    lines.push(values.join(','));
  }
  
  return lines.join('\n');
}

/**
 * Convert normalized table to JSON string
 */
export function toJSON(table: NormalizedTable, pretty = true): string {
  return pretty ? JSON.stringify(table, null, 2) : JSON.stringify(table);
}
