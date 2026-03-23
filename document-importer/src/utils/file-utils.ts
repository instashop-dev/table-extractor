/**
 * File utility functions
 */

import type { SourceType, FileTypeInfo, AppError, ErrorType } from '../types';
import { SUPPORTED_FILE_TYPES } from '../types';

/**
 * Detect file type from file object
 */
export function detectFileType(file: File): SourceType | null {
  const extension = getFileExtension(file.name).toLowerCase();
  const mimeType = file.type.toLowerCase();
  
  // Check by extension first
  for (const typeInfo of SUPPORTED_FILE_TYPES) {
    if (typeInfo.extension === extension || mimeType.includes(typeInfo.mimeType.split('/')[1])) {
      return typeInfo.supported ? typeInfo.type : null;
    }
  }
  
  // Check by MIME type
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType.includes('wordprocessingml')) return 'docx';
  if (mimeType.startsWith('image/')) return 'image';
  
  return null;
}

/**
 * Get file extension
 */
export function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  return lastDot > 0 ? filename.slice(lastDot) : '';
}

/**
 * Check if file type is supported
 */
export function isSupportedFileType(file: File): boolean {
  const type = detectFileType(file);
  return type !== null;
}

/**
 * Check if file type is DOC (not supported)
 */
export function isDocFile(file: File): boolean {
  const extension = getFileExtension(file.name).toLowerCase();
  return extension === '.doc';
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Create error object
 */
export function createError(type: ErrorType, message: string, recoverable = true): AppError {
  return { type, message, recoverable };
}

/**
 * Generate unique ID
 */
export function generateId(prefix = 'tbl'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Check if file is too large
 */
export function isFileTooLarge(file: File, maxSize: number): boolean {
  return file.size > maxSize;
}

/**
 * Get file type info
 */
export function getFileTypeInfo(file: File): FileTypeInfo | null {
  const extension = getFileExtension(file.name).toLowerCase();
  return SUPPORTED_FILE_TYPES.find(t => t.extension === extension) || null;
}
