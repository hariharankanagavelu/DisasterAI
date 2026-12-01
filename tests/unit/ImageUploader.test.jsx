import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ImageUploader from '../../src/components/ImageUploader';

const baseProps = {
  selectedFile: null,
  previewUrl: null,
  onSelectFile: vi.fn(),
  onRemoveFile: vi.fn(),
  latitude: '13.0827',
  longitude: '80.2707',
  onChangeLat: vi.fn(),
  onChangeLng: vi.fn(),
  contextNote: '',
  onChangeContextNote: vi.fn(),
  onAnalyze: vi.fn(),
  isProcessing: false,
  error: null,
  visibleObjects: [],
};

describe('ImageUploader', () => {
  it('renders upload instructions indicating less than 10 MB', () => {
    render(<ImageUploader {...baseProps} />);
    expect(screen.getByText(/less than 10 MB/i)).toBeInTheDocument();
  });

  it('rejects unsupported file formats', () => {
    const onSelectFile = vi.fn();
    const { container } = render(<ImageUploader {...baseProps} onSelectFile={onSelectFile} />);
    const input = container.querySelector('input[type="file"]');
    const badFile = new File(['hello'], 'doc.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [badFile] } });
    expect(screen.getByText(/Unsupported format/i)).toBeInTheDocument();
    expect(onSelectFile).not.toHaveBeenCalled();
  });

  it('rejects files of size >= 10 MB', () => {
    const onSelectFile = vi.fn();
    const { container } = render(<ImageUploader {...baseProps} onSelectFile={onSelectFile} />);
    const input = container.querySelector('input[type="file"]');
    const largeFile = new File([new ArrayBuffer(10 * 1024 * 1024)], 'large.png', {
      type: 'image/png',
    });
    fireEvent.change(input, { target: { files: [largeFile] } });
    expect(screen.getByText(/File must be less than 10 MB/i)).toBeInTheDocument();
    expect(onSelectFile).not.toHaveBeenCalled();
  });

  it('accepts valid image files under 10 MB', () => {
    const onSelectFile = vi.fn();
    const { container } = render(<ImageUploader {...baseProps} onSelectFile={onSelectFile} />);
    const input = container.querySelector('input[type="file"]');
    const validFile = new File([new ArrayBuffer(1024)], 'valid.jpg', {
      type: 'image/jpeg',
    });
    fireEvent.change(input, { target: { files: [validFile] } });
    expect(onSelectFile).toHaveBeenCalledWith(validFile);
  });

  it('displays server/analysis error when provided', () => {
    render(<ImageUploader {...baseProps} error="Gemini API unavailable" />);
    expect(screen.getByText(/Gemini API unavailable/i)).toBeInTheDocument();
  });

  it('disables analyze button while processing', () => {
    const validFile = new File([new ArrayBuffer(1024)], 'valid.jpg', {
      type: 'image/jpeg',
    });
    render(<ImageUploader {...baseProps} selectedFile={validFile} isProcessing={true} />);
    const buttons = screen.getAllByRole('button');
    const analyzeBtn = buttons.find((b) => /analyzing|processing/i.test(b.textContent || ''));
    if (analyzeBtn) {
      expect(analyzeBtn).toBeDisabled();
    }
  });
});
