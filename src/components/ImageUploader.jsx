import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  FileImage,
  Loader2,
  MapPin,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export default function ImageUploader({
  selectedFile,
  previewUrl,
  onSelectFile,
  onRemoveFile,
  latitude,
  longitude,
  onChangeLat,
  onChangeLng,
  contextNote,
  onChangeContextNote,
  onAnalyze,
  onResumeFailed,
  canResumeFailed,
  isProcessing,
  error,
  visibleObjects = [],
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localValidationError, setLocalValidationError] = useState(null);
  const [showBoxes, setShowBoxes] = useState(true);

  const handleFile = (file) => {
    setLocalValidationError(null);
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type.toLowerCase())) {
      setLocalValidationError('Unsupported format. Please upload JPG, JPEG, PNG, or WebP.');
      return;
    }
    if (file.size >= 10 * 1024 * 1024) {
      setLocalValidationError('File must be less than 10 MB.');
      return;
    }

    onSelectFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    handleFile(file);
  };

  const handleDropzoneKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      inputRef.current?.click();
    }
  };

  const boxesToRender = (visibleObjects || []).filter(
    (obj) => Array.isArray(obj.boundingBox) && obj.boundingBox.length === 4
  );

  return (
    <section
      aria-label="Disaster imagery upload"
      className="rounded-2xl border border-slate-800/90 bg-[#081329] p-5 shadow-xl shadow-black/25"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">Disaster Imagery Upload</h2>
          <p className="text-xs text-slate-400">
            Supports Satellite, UAV/Drone, or Ground imagery (JPG, JPEG, PNG, WebP · less than 10 MB)
          </p>
        </div>
        {previewUrl && boxesToRender.length > 0 && (
          <button
            type="button"
            aria-pressed={showBoxes}
            onClick={() => setShowBoxes((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {showBoxes ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            {showBoxes ? 'Hide Bounding Boxes' : 'Show Bounding Boxes'}
          </button>
        )}
      </div>

      {/* Dropzone / Preview */}
      {!previewUrl ? (
        <>
        <div
          role="button"
          tabIndex={0}
          aria-label="Upload disaster image via drag and drop or keyboard file selector"
          onKeyDown={handleDropzoneKeyDown}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            isDragging
              ? 'border-cyan-400 bg-cyan-500/10'
              : 'border-slate-700 bg-[#050d1d] hover:border-cyan-500/50 hover:bg-[#071226]'
          }`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-slate-100">
            Drag &amp; drop disaster image here, or <span className="text-cyan-400">browse file</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            EXIF GPS metadata will be automatically checked if embedded in JPEG imagery
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          aria-label="Select disaster image file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="hidden"
        />
        </>
      ) : (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-slate-700/80 bg-[#040914]">
            <img
              src={previewUrl}
              alt={selectedFile ? `Preview of ${selectedFile.name}` : 'Uploaded disaster preview'}
              className="max-h-[380px] w-full object-contain mx-auto"
            />
            {showBoxes && boxesToRender.length > 0 && (
              <svg
                aria-label="Detected object bounding box overlay"
                viewBox="0 0 1000 1000"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                {boxesToRender.map((obj, idx) => {
                  const [ymin, xmin, ymax, xmax] = obj.boundingBox;
                  const x = Math.max(0, Math.min(1000, xmin));
                  const y = Math.max(0, Math.min(1000, ymin));
                  const w = Math.max(10, Math.min(1000 - x, xmax - xmin));
                  const h = Math.max(10, Math.min(1000 - y, ymax - ymin));
                  return (
                    <g key={`${obj.objectClass}-${idx}`}>
                      <rect
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        fill="rgba(6, 182, 212, 0.1)"
                        stroke="#22d3ee"
                        strokeWidth="4"
                      />
                      <text
                        x={x + 6}
                        y={Math.max(22, y + 22)}
                        fill="#22d3ee"
                        fontSize="24"
                        fontWeight="bold"
                        style={{ textShadow: '0 1px 4px #000' }}
                      >
                        {obj.objectClass}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#050d1d] px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <FileImage className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <span className="font-medium text-white">{selectedFile?.name}</span>
              <span className="font-mono text-slate-400">
                ({((selectedFile?.size || 0) / 1024 / 1024).toFixed(2)} MB)
              </span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-500/30">
                READY
              </span>
            </div>
            <button
              type="button"
              onClick={onRemoveFile}
              disabled={isProcessing}
              aria-label="Remove uploaded image"
              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          </div>
        </div>
      )}

      {/* Optional Coordinates & Operator Context */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="upload-latitude" className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            Latitude (Optional)
          </label>
          <input
            id="upload-latitude"
            type="text"
            value={latitude}
            onChange={(e) => onChangeLat(e.target.value)}
            placeholder="e.g. 13.0827"
            disabled={isProcessing}
            className="w-full rounded-xl border border-slate-700 bg-[#050d1d] px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="upload-longitude" className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            Longitude (Optional)
          </label>
          <input
            id="upload-longitude"
            type="text"
            value={longitude}
            onChange={(e) => onChangeLng(e.target.value)}
            placeholder="e.g. 80.2707"
            disabled={isProcessing}
            className="w-full rounded-xl border border-slate-700 bg-[#050d1d] px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="upload-context-note" className="mb-1 block text-xs font-medium text-slate-300">
            Operator Note (Optional)
          </label>
          <input
            id="upload-context-note"
            type="text"
            value={contextNote}
            onChange={(e) => onChangeContextNote(e.target.value)}
            placeholder="e.g. UAV sweep sector 2"
            disabled={isProcessing}
            className="w-full rounded-xl border border-slate-700 bg-[#050d1d] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Validation / API Errors */}
      {(localValidationError || error) && (
        <div
          role="alert"
          aria-live="assertive"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <div>
              <p className="font-semibold text-rose-300">Analysis Could Not Be Completed</p>
              <p className="mt-0.5 text-rose-200/90">{localValidationError || error}</p>
            </div>
          </div>
          {error && selectedFile && !isProcessing && (
            <div className="flex flex-wrap gap-2">
              {canResumeFailed && onResumeFailed && (
                <button
                  type="button"
                  onClick={onResumeFailed}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/20 px-3 py-1.5 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/30"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Resume Incomplete Stages
                </button>
              )}
              <button
                type="button"
                onClick={onAnalyze}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500/30"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry Full Analysis
              </button>
            </div>
          )}
        </div>
      )}

      {/* Action Button */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-slate-400">
          No fake fallback output is generated if Gemini API fails. Coordinates are never guessed from image pixels.
        </p>
        <button
          type="button"
          onClick={onAnalyze}
          disabled={!selectedFile || isProcessing}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:from-cyan-400 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Running 5-Agent Workflow...
            </>
          ) : (
            'Analyse Image'
          )}
        </button>
      </div>
    </section>
  );
}
