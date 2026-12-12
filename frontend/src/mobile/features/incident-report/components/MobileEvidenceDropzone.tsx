import { useRef, useState } from 'react';
import uploadIcon from '../../../../assets/incident-report/upload.png';

const MAX_BYTES = 50 * 1024 * 1024;
const ALLOWED_EXT = /\.(jpg|jpeg|png|mp4|mov)$/i;

interface MobileEvidenceDropzoneProps {
  files?: File[];
  onAddFiles?: (files: File[]) => void;
  onRemoveFile?: (index: number) => void;
}

/** Interactive photo/video dropzone on mobile step 03.4 (Figma 2637:18440, Frame 75). */
export function MobileEvidenceDropzone({ files = [], onAddFiles, onRemoveFile }: MobileEvidenceDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const valid: File[] = [];
    for (const file of Array.from(fileList)) {
      if (!ALLOWED_EXT.test(file.name)) {
        setValidationError(`Unsupported file '${file.name}'. Allowed: JPG, PNG, MP4, MOV.`);
        return;
      }
      if (file.size > MAX_BYTES) {
        setValidationError(`'${file.name}' exceeds 50MB limit.`);
        return;
      }
      valid.push(file);
    }
    setValidationError(null);
    onAddFiles?.(valid);
  };

  return (
    <div className="space-y-2.5">
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.mp4,.mov,image/jpeg,image/png,video/mp4,video/quicktime"
        multiple
        onChange={(event) => {
          handleFiles(event.target.files);
          event.target.value = '';
        }}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex h-76.5 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-input-placeholder bg-white px-4 text-center hover:border-primary"
      >
        <img src={uploadIcon} alt="" className="size-10" />
        <span className="mt-4 text-mobile-priority font-bold text-navy">Take Photo, Record Video, or Upload</span>
        <span className="mt-1 text-2xs leading-tight text-subtitle-ink">
          Supports JPG, PNG, MP4, MOV (Max 50MB) • Helps dispatch verify faster
        </span>
        <span className="mt-3 flex h-7 items-center gap-1.5 rounded-pill border border-stepper-border bg-surface px-3 text-2xs font-bold text-primary">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5 fill-none stroke-primary stroke-2">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <circle cx="8.5" cy="9.5" r="1.5" />
            <path d="M21 16l-5-5-9 9" strokeLinejoin="round" />
          </svg>
          Choose File or Drag &amp; Drop Here
        </span>
      </button>
      {validationError && (
        <p role="alert" className="text-xs font-semibold text-exit">
          {validationError}
        </p>
      )}
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center gap-2 rounded-pill border border-outline bg-white px-3 py-1 text-xs shadow-chip-sm"
            >
              <span className="max-w-44 truncate font-semibold text-navy">{file.name}</span>
              <span className="text-placeholder">({Math.max(1, Math.round(file.size / 1024))} KB)</span>
              {onRemoveFile && (
                <button
                  type="button"
                  onClick={() => onRemoveFile(idx)}
                  aria-label={`Remove ${file.name}`}
                  className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-exit text-base leading-none font-bold text-white hover:bg-exit/85"
                >
                  <span aria-hidden="true">×</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
