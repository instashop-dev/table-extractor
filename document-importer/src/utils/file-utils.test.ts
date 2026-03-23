import { describe, it, expect } from 'vitest';
import {
  detectFileType,
  getFileExtension,
  isSupportedFileType,
  isDocFile,
  formatFileSize,
  generateId,
  isFileTooLarge,
} from './file-utils';

describe('detectFileType', () => {
  it('should detect PDF files', () => {
    const file = new File([''], 'test.pdf', { type: 'application/pdf' });
    expect(detectFileType(file)).toBe('pdf');
  });

  it('should detect DOCX files', () => {
    const file = new File([''], 'test.docx', { 
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
    });
    expect(detectFileType(file)).toBe('docx');
  });

  it('should detect image files', () => {
    const png = new File([''], 'test.png', { type: 'image/png' });
    const jpg = new File([''], 'test.jpg', { type: 'image/jpeg' });
    const webp = new File([''], 'test.webp', { type: 'image/webp' });

    expect(detectFileType(png)).toBe('image');
    expect(detectFileType(jpg)).toBe('image');
    expect(detectFileType(webp)).toBe('image');
  });

  it('should return null for unsupported files', () => {
    const file = new File([''], 'test.txt', { type: 'text/plain' });
    expect(detectFileType(file)).toBeNull();
  });
});

describe('getFileExtension', () => {
  it('should extract file extension', () => {
    expect(getFileExtension('document.pdf')).toBe('.pdf');
    expect(getFileExtension('document.docx')).toBe('.docx');
    expect(getFileExtension('image.PNG')).toBe('.PNG');
  });

  it('should handle files without extension', () => {
    expect(getFileExtension('document')).toBe('');
  });
});

describe('isSupportedFileType', () => {
  it('should return true for supported files', () => {
    const pdf = new File([''], 'test.pdf', { type: 'application/pdf' });
    const docx = new File([''], 'test.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const png = new File([''], 'test.png', { type: 'image/png' });

    expect(isSupportedFileType(pdf)).toBe(true);
    expect(isSupportedFileType(docx)).toBe(true);
    expect(isSupportedFileType(png)).toBe(true);
  });

  it('should return false for unsupported files', () => {
    const txt = new File([''], 'test.txt', { type: 'text/plain' });
    expect(isSupportedFileType(txt)).toBe(false);
  });
});

describe('isDocFile', () => {
  it('should detect .doc files', () => {
    const doc = new File([''], 'document.doc', { type: 'application/msword' });
    expect(isDocFile(doc)).toBe(true);
  });

  it('should return false for non-doc files', () => {
    const docx = new File([''], 'document.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    expect(isDocFile(docx)).toBe(false);
  });
});

describe('formatFileSize', () => {
  it('should format bytes', () => {
    expect(formatFileSize(500)).toBe('500 Bytes');
  });

  it('should format KB', () => {
    expect(formatFileSize(1024)).toBe('1 KB');
    expect(formatFileSize(1536)).toBe('1.5 KB');
  });

  it('should format MB', () => {
    expect(formatFileSize(1024 * 1024)).toBe('1 MB');
    expect(formatFileSize(1024 * 1024 * 2.5)).toBe('2.5 MB');
  });
});

describe('generateId', () => {
  it('should generate unique IDs', () => {
    const id1 = generateId();
    const id2 = generateId();
    expect(id1).not.toBe(id2);
  });

  it('should use prefix', () => {
    const id = generateId('test');
    expect(id.startsWith('test_')).toBe(true);
  });
});

describe('isFileTooLarge', () => {
  it('should detect oversized files', () => {
    const smallFile = new File([''], 'test.pdf', { type: 'application/pdf' });
    Object.defineProperty(smallFile, 'size', { value: 1000 });

    const largeFile = new File([''], 'test.pdf', { type: 'application/pdf' });
    Object.defineProperty(largeFile, 'size', { value: 100 * 1024 * 1024 }); // 100MB

    expect(isFileTooLarge(smallFile, 50 * 1024 * 1024)).toBe(false);
    expect(isFileTooLarge(largeFile, 50 * 1024 * 1024)).toBe(true);
  });
});
