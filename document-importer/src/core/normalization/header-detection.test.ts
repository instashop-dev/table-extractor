import { describe, it, expect } from 'vitest';
import { detectHeaderRow } from './header-detection';
import type { TableCandidate } from '../../types';

describe('detectHeaderRow', () => {
  it('should return row 0 for simple table', () => {
    const candidate: TableCandidate = {
      id: 'test',
      sourceType: 'pdf',
      tableIndex: 0,
      confidence: 0.8,
      rows: [
        ['Name', 'Email', 'Role'],
        ['John', 'john@test.com', 'Admin'],
        ['Jane', 'jane@test.com', 'User'],
      ],
      meta: {
        extractionMethod: 'text-layout',
        warnings: [],
      },
    };

    const result = detectHeaderRow(candidate);
    expect(result.suggestedIndex).toBe(0);
    expect(result.confidence).toBeGreaterThan(0.5);
  });

  it('should prefer text-heavy rows over numeric rows', () => {
    const candidate: TableCandidate = {
      id: 'test',
      sourceType: 'pdf',
      tableIndex: 0,
      confidence: 0.8,
      rows: [
        ['123', '456', '789'],
        ['Name', 'Email', 'Role'],
        ['John', 'john@test.com', 'Admin'],
      ],
      meta: {
        extractionMethod: 'text-layout',
        warnings: [],
      },
    };

    const result = detectHeaderRow(candidate);
    // Should pick row 1 (the text row), not row 0 (the numeric row)
    expect(result.suggestedIndex).toBe(1);
  });

  it('should handle single row table', () => {
    const candidate: TableCandidate = {
      id: 'test',
      sourceType: 'pdf',
      tableIndex: 0,
      confidence: 0.8,
      rows: [['Single', 'Row']],
      meta: {
        extractionMethod: 'text-layout',
        warnings: [],
      },
    };

    const result = detectHeaderRow(candidate);
    expect(result.suggestedIndex).toBe(0);
    expect(result.confidence).toBe(0);
  });

  it('should prefer unique values over repeated values', () => {
    const candidate: TableCandidate = {
      id: 'test',
      sourceType: 'pdf',
      tableIndex: 0,
      confidence: 0.8,
      rows: [
        ['Status', 'Status', 'Status'],
        ['Name', 'Email', 'Role'],
        ['John', 'john@test.com', 'Admin'],
      ],
      meta: {
        extractionMethod: 'text-layout',
        warnings: [],
      },
    };

    const result = detectHeaderRow(candidate);
    // Should pick row 1 (unique values), not row 0 (repeated)
    expect(result.suggestedIndex).toBe(1);
  });
});
