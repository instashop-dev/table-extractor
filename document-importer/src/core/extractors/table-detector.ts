/**
 * Table detection heuristics
 */

interface TextItem {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TableDetectionOptions {
  minRows: number;
  minColumns: number;
  minCellDensity: number;
}

const DEFAULT_OPTIONS: TableDetectionOptions = {
  minRows: 2,
  minColumns: 2,
  minCellDensity: 0.3,
};

/**
 * Detect tables in text content using various heuristics
 */
export function detectTablesInText(
  text: string,
  textItems?: TextItem[]
): string[][][] {
  const tables: string[][][] = [];
  
  // Strategy 1: Detect from structured text (tab/comma/pipe separated)
  const structuredTables = detectStructuredTables(text);
  tables.push(...structuredTables);
  
  // Strategy 2: Detect from aligned columns
  if (textItems && textItems.length > 0) {
    const alignedTables = detectAlignedColumns(textItems);
    tables.push(...alignedTables);
  }
  
  // Strategy 3: Detect from paragraph-like structures
  if (tables.length === 0) {
    const paragraphTables = detectParagraphTables(text);
    tables.push(...paragraphTables);
  }
  
  return tables;
}

/**
 * Detect tables in structured text (CSV, TSV, pipe-separated)
 */
function detectStructuredTables(text: string): string[][][] {
  const tables: string[][][] = [];
  const lines = text.split('\n').filter(l => l.trim());
  
  for (const line of lines) {
    // Try different delimiters
    const delimiters = [
      { char: '\t', minCols: 2 },
      { char: '|', minCols: 3 },
      { char: ',', minCols: 2 },
    ];
    
    for (const { char, minCols } of delimiters) {
      if (line.includes(char)) {
        const parts = line.split(char).map(p => p.trim());
        if (parts.length >= minCols) {
          // Check if multiple lines have similar structure
          const table = [parts];
          const remainingLines = lines.slice(lines.indexOf(line) + 1);
          
          for (const remainingLine of remainingLines.slice(0, 10)) {
            if (remainingLine.includes(char)) {
              const rowParts = remainingLine.split(char).map(p => p.trim());
              if (rowParts.length >= minCols) {
                table.push(rowParts);
              }
            }
          }
          
          if (table.length >= DEFAULT_OPTIONS.minRows) {
            tables.push(table);
            break;
          }
        }
      }
    }
  }
  
  return tables;
}

/**
 * Detect tables from spatially aligned text items
 */
function detectAlignedColumns(textItems: TextItem[]): string[][][] {
  const tables: string[][][] = [];
  
  // Group items into lines
  const lines: TextItem[][] = [];
  let currentLine: TextItem[] = [];
  let currentY = textItems[0]?.y || 0;
  
  for (const item of textItems) {
    if (Math.abs(item.y - currentY) < 10) {
      currentLine.push(item);
    } else {
      if (currentLine.length > 0) {
        currentLine.sort((a, b) => a.x - b.x);
        lines.push(currentLine);
      }
      currentLine = [item];
      currentY = item.y;
    }
  }
  
  if (currentLine.length > 0) {
    currentLine.sort((a, b) => a.x - b.x);
    lines.push(currentLine);
  }
  
  // Analyze X positions to detect column boundaries
  if (lines.length >= 2) {
    // Look for repeated X position patterns
    const xPositions = lines.map(line => line.map(item => item.x));
    const hasConsistentColumns = checkColumnConsistency(xPositions);
    
    if (hasConsistentColumns) {
      const table = lines.map(line => line.map(item => item.text));
      tables.push(table);
    }
  }
  
  return tables;
}

/**
 * Check if X positions indicate consistent columns
 */
function checkColumnConsistency(xPositions: number[][]): boolean {
  if (xPositions.length < 2) return false;
  
  const colCounts = xPositions.map(pos => pos.length);
  const avgCols = colCounts.reduce((a, b) => a + b, 0) / colCounts.length;
  const variance = colCounts.reduce((sum, c) => sum + Math.pow(c - avgCols, 2), 0) / colCounts.length;
  
  // Consistent if variance is low
  return variance < 0.5;
}

/**
 * Detect tables from paragraph-like structures
 */
function detectParagraphTables(text: string): string[][][] {
  const tables: string[][][] = [];
  
  // Split into sections by double newlines
  const sections = text.split(/\n\n+/);
  
  for (const section of sections) {
    const lines = section.split('\n').filter(l => l.trim());
    
    if (lines.length >= 3) {
      // Check if lines have similar structure
      const colCounts = lines.map(line => countWords(line));
      const avgCols = colCounts.reduce((a, b) => a + b, 0) / colCounts.length;
      
      // If variance is low, might be a table
      const variance = colCounts.reduce((sum, c) => sum + Math.pow(c - avgCols, 2), 0) / colCounts.length;
      
      if (variance < 2 && avgCols >= 2) {
        const table = lines.map(line => line.split(/\s+/).filter(w => w));
        tables.push(table);
      }
    }
  }
  
  return tables;
}

/**
 * Count words in text
 */
function countWords(text: string): number {
  return text.split(/\s+/).filter(w => w).length;
}

export default { detectTablesInText };
