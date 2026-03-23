import { describe, it, expect } from 'vitest';
import { normalizeTable, toCSV, toJSON } from './table-normalizer';

describe('normalizeTable', () => {
  it('should normalize a simple table', () => {
    const candidate = {
      id: 'test',
      sourceType: 'pdf' as const,
      pageNumber: 1,
      tableIndex: 0,
      confidence: 0.8,
      rows: [
        ['Name', 'Email', 'Role'],
        ['John', 'john@test.com', 'Admin'],
        ['Jane', 'jane@test.com', 'User'],
      ],
      meta: {
        extractionMethod: 'text-layout' as const,
        warnings: [],
      },
    };

    const selection = {
      candidate,
      headerRowIndex: 0,
      suggestedHeaderRow: 0,
    };

    const result = normalizeTable(selection);

    expect(result.headers).toEqual(['Name', 'Email', 'Role']);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toEqual({
      Name: 'John',
      Email: 'john@test.com',
      Role: 'Admin',
    });
  });

  it('should handle duplicate headers', () => {
    const candidate = {
      id: 'test',
      sourceType: 'pdf' as const,
      pageNumber: 1,
      tableIndex: 0,
      confidence: 0.8,
      rows: [
        ['Name', 'Name', 'Email'],
        ['John', 'Doe', 'john@test.com'],
      ],
      meta: {
        extractionMethod: 'text-layout' as const,
        warnings: [],
      },
    };

    const selection = {
      candidate,
      headerRowIndex: 0,
      suggestedHeaderRow: 0,
    };

    const result = normalizeTable(selection);

    expect(result.headers).toEqual(['Name', 'Name_2', 'Email']);
    expect(result.meta.warnings).toContain('Fixed 1 duplicate header(s)');
  });

  it('should handle empty headers', () => {
    const candidate = {
      id: 'test',
      sourceType: 'pdf' as const,
      pageNumber: 1,
      tableIndex: 0,
      confidence: 0.8,
      rows: [
        ['Name', '', 'Email'],
        ['John', 'Doe', 'john@test.com'],
      ],
      meta: {
        extractionMethod: 'text-layout' as const,
        warnings: [],
      },
    };

    const selection = {
      candidate,
      headerRowIndex: 0,
      suggestedHeaderRow: 0,
    };

    const result = normalizeTable(selection);

    expect(result.headers).toEqual(['Name', 'Column_2', 'Email']);
    expect(result.meta.warnings).toContain('Added placeholder names for 1 empty header(s)');
  });

  it('should trim whitespace from cells', () => {
    const candidate = {
      id: 'test',
      sourceType: 'pdf' as const,
      pageNumber: 1,
      tableIndex: 0,
      confidence: 0.8,
      rows: [
        ['  Name  ', 'Email'],
        ['  John  ', 'john@test.com '],
      ],
      meta: {
        extractionMethod: 'text-layout' as const,
        warnings: [],
      },
    };

    const selection = {
      candidate,
      headerRowIndex: 0,
      suggestedHeaderRow: 0,
    };

    const result = normalizeTable(selection);

    expect(result.headers).toEqual(['Name', 'Email']);
    expect(result.rows[0].Name).toBe('John');
    expect(result.rows[0].Email).toBe('john@test.com');
  });

  it('should convert empty cells to null', () => {
    const candidate = {
      id: 'test',
      sourceType: 'pdf' as const,
      pageNumber: 1,
      tableIndex: 0,
      confidence: 0.8,
      rows: [
        ['Name', 'Email'],
        ['John', ''],
        ['', 'jane@test.com'],
      ],
      meta: {
        extractionMethod: 'text-layout' as const,
        warnings: [],
      },
    };

    const selection = {
      candidate,
      headerRowIndex: 0,
      suggestedHeaderRow: 0,
    };

    const result = normalizeTable(selection);

    expect(result.rows[0].Email).toBeNull();
    expect(result.rows[1].Name).toBeNull();
  });
});

describe('toCSV', () => {
  it('should convert table to CSV format', () => {
    const table = {
      tableId: 'test',
      headers: ['Name', 'Email'],
      rows: [
        { Name: 'John', Email: 'john@test.com' },
        { Name: 'Jane', Email: 'jane@test.com' },
      ],
      rawRows: [],
      meta: {
        sourceType: 'pdf' as const,
        extractionMethod: 'text-layout' as const,
        headerRowIndex: 0,
        warnings: [],
      },
    };

    const csv = toCSV(table);

    expect(csv).toBe('Name,Email\nJohn,john@test.com\nJane,jane@test.com');
  });

  it('should handle values with commas', () => {
    const table = {
      tableId: 'test',
      headers: ['Name', 'Bio'],
      rows: [
        { Name: 'John', Bio: 'Dev, Engineer' },
      ],
      rawRows: [],
      meta: {
        sourceType: 'pdf' as const,
        extractionMethod: 'text-layout' as const,
        headerRowIndex: 0,
        warnings: [],
      },
    };

    const csv = toCSV(table);

    expect(csv).toBe('Name,Bio\nJohn,"Dev, Engineer"');
  });

  it('should handle null values', () => {
    const table = {
      tableId: 'test',
      headers: ['Name', 'Email'],
      rows: [
        { Name: 'John', Email: null },
      ],
      rawRows: [],
      meta: {
        sourceType: 'pdf' as const,
        extractionMethod: 'text-layout' as const,
        headerRowIndex: 0,
        warnings: [],
      },
    };

    const csv = toCSV(table);

    expect(csv).toBe('Name,Email\nJohn,');
  });
});

describe('toJSON', () => {
  it('should convert table to JSON', () => {
    const table = {
      tableId: 'test',
      headers: ['Name'],
      rows: [{ Name: 'John' }],
      rawRows: [],
      meta: {
        sourceType: 'pdf' as const,
        extractionMethod: 'text-layout' as const,
        headerRowIndex: 0,
        warnings: [],
      },
    };

    const json = toJSON(table);

    expect(JSON.parse(json)).toEqual(table);
  });
});
