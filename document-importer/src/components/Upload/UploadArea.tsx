/**
 * File upload component with drag and drop
 */

import { useCallback, useState, useRef } from 'react';
import { useDocumentProcessor } from '../../hooks/useDocumentProcessor';
import styles from './UploadArea.module.css';

interface UploadAreaProps {
  onFileSelect?: (file: File) => void;
}

export function UploadArea({ onFileSelect }: UploadAreaProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { processFile, state } = useDocumentProcessor();

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      processFile(file);
      onFileSelect?.(file);
    }
  }, [processFile, onFileSelect]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      processFile(file);
      onFileSelect?.(file);
    }
  }, [processFile, onFileSelect]);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const isProcessing = state.stage !== 'idle' && state.stage !== 'error';

  return (
    <div className={styles.container}>
      <div
        className={`${styles.dropzone} ${isDragging ? styles.dragging : ''} ${isProcessing ? styles.disabled : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={isProcessing ? undefined : handleClick}
        role="button"
        tabIndex={isProcessing ? -1 : 0}
        onKeyDown={(e) => e.key === 'Enter' && !isProcessing && handleClick()}
        aria-label="Upload file area. Click or drag and drop to select a file."
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
          onChange={handleFileChange}
          className={styles.fileInput}
          disabled={isProcessing}
          aria-hidden="true"
        />
        
        <div className={styles.content}>
          <svg 
            className={styles.icon} 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          
          <p className={styles.title}>
            {isDragging ? 'Drop your file here' : 'Drag & drop your file here'}
          </p>
          <p className={styles.subtitle}>or click to browse</p>
          
          <div className={styles.formats}>
            <span className={styles.formatBadge}>PDF</span>
            <span className={styles.formatBadge}>DOCX</span>
            <span className={styles.formatBadge}>PNG</span>
            <span className={styles.formatBadge}>JPG</span>
            <span className={styles.formatBadge}>WEBP</span>
          </div>
        </div>
      </div>

      <p className={styles.privacy}>
        <svg 
          className={styles.privacyIcon} 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="2"
        >
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        Files stay on your device. No data is uploaded to any server.
      </p>
    </div>
  );
}

export default UploadArea;
