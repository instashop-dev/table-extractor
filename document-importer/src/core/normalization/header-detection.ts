/**
 * Header row detection heuristics
 */

import type { HeaderDetectionResult, TableCandidate } from '../../types';

/**
 * Detect likely header row from table rows
 * Uses multiple heuristics to score each row
 */
export function detectHeaderRow(candidate: TableCandidate): HeaderDetectionResult {
  const { rows } = candidate;
  
  if (rows.length < 2) {
    return {
      suggestedIndex: 0,
      confidence: 0,
      reasoning: 'Table has fewer than 2 rows, cannot determine headers',
    };
  }

  // Score each row (only consider first 5 rows as potential headers)
  const maxRowsToCheck = Math.min(5, rows.length);
  const scores: number[] = [];
  
  for (let i = 0; i < maxRowsToCheck; i++) {
    scores.push(scoreRow(rows[i], i));
  }

  // Find the row with highest score
  let bestIndex = 0;
  let bestScore = scores[0];
  
  for (let i = 1; i < scores.length; i++) {
    if (scores[i] > bestScore) {
      bestScore = scores[i];
      bestIndex = i;
    }
  }

  const confidence = normalizeConfidence(bestScore, scores);
  const reasoning = generateReasoning(rows[bestIndex], bestIndex, confidence);

  return {
    suggestedIndex: bestIndex,
    confidence,
    reasoning,
  };
}

/**
 * Score a row based on header likelihood heuristics
 */
function scoreRow(row: string[], rowIndex: number): number {
  let score = 0;
  
  // 1. Position score: Prefer early rows (rows 0-2)
  if (rowIndex === 0) score += 30;
  else if (rowIndex === 1) score += 20;
  else if (rowIndex === 2) score += 10;
  
  // 2. Numeric density: Lower is better (fewer numbers = more likely headers)
  const numericCount = row.filter(cell => isNumericCell(cell)).length;
  const numericRatio = numericCount / row.length;
  score += Math.max(0, 20 - numericRatio * 40);
  
  // 3. Text density: Higher is better (more non-empty cells)
  const nonEmptyCount = row.filter(cell => cell.trim().length > 0).length;
  const textDensity = nonEmptyCount / row.length;
  score += textDensity * 25;
  
  // 4. Average cell length: Shorter is better for headers
  const avgLength = row.reduce((sum, cell) => sum + cell.length, 0) / row.length;
  if (avgLength < 15) score += 20;
  else if (avgLength < 30) score += 10;
  else if (avgLength > 50) score -= 10;
  
  // 5. Uniqueness: Higher is better (values appear once)
  const uniqueValues = new Set(row.map(v => v.toLowerCase().trim())).size;
  const uniquenessRatio = uniqueValues / row.length;
  score += uniquenessRatio * 15;
  
  // 6. Repetition: Lower repetition is better
  const repetitionPenalty = calculateRepetitionPenalty(row);
  score -= repetitionPenalty;
  
  return Math.max(0, score);
}

/**
 * Check if cell content is primarily numeric
 */
function isNumericCell(cell: string): boolean {
  const trimmed = cell.trim();
  if (!trimmed) return false;
  
  // Check if it's a number or currency/percentage
  const numericPatterns = [
    /^-?\d+\.?\d*$/,
    /^-?\$[\d,]+\.?\d*$/,
    /^-?[\d,]+\.?\d*%$/,
  ];
  
  return numericPatterns.some(pattern => pattern.test(trimmed));
}

/**
 * Calculate penalty for repeated values
 */
function calculateRepetitionPenalty(row: string[]): number {
  const valueCounts = new Map<string, number>();
  
  for (const cell of row) {
    const normalized = cell.toLowerCase().trim();
    if (normalized) {
      valueCounts.set(normalized, (valueCounts.get(normalized) || 0) + 1);
    }
  }
  
  // Penalize for values that appear more than once
  let penalty = 0;
  for (const count of valueCounts.values()) {
    if (count > 1) {
      penalty += (count - 1) * 5;
    }
  }
  
  return penalty;
}

/**
 * Normalize confidence score to 0-1 range
 */
function normalizeConfidence(bestScore: number, allScores: number[]): number {
  const maxPossibleScore = 100;
  const minScore = Math.min(...allScores);
  const range = maxPossibleScore - minScore;
  
  if (range === 0) return 0.5;
  
  return Math.min(1, Math.max(0, (bestScore - minScore) / range));
}

/**
 * Generate human-readable reasoning
 */
function generateReasoning(row: string[], rowIndex: number, confidence: number): string {
  const parts: string[] = [];
  
  if (rowIndex === 0) {
    parts.push('First row');
  } else {
    parts.push(`Row ${rowIndex + 1}`);
  }
  
  const nonEmpty = row.filter(c => c.trim().length > 0).length;
  const numericCount = row.filter(c => isNumericCell(c)).length;
  
  if (nonEmpty === row.length) {
    parts.push('all cells filled');
  }
  
  if (numericCount === 0) {
    parts.push('no numeric values');
  } else if (numericCount < row.length / 3) {
    parts.push('few numeric values');
  }
  
  if (confidence > 0.7) {
    parts.push('high confidence');
  } else if (confidence > 0.4) {
    parts.push('moderate confidence');
  } else {
    parts.push('low confidence - please verify');
  }
  
  return parts.join(', ');
}
