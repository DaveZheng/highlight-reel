import type { SourceType } from '../types';

interface SourceSelectorProps {
  sourceType: SourceType;
  onSourceTypeChange: (type: SourceType) => void;
  videoUrl: string;
  onVideoUrlChange: (url: string) => void;
  onUrlSubmit: () => void;
  onFileSelect: (file: File) => void;
  disabled: boolean;
}

const SOURCE_OPTIONS: { type: SourceType; label: string }[] = [
  { type: 'youtube_video', label: 'YouTube Video' },
  { type: 'youtube_live', label: 'YouTube Live' },
  { type: 'twitch_vod', label: 'Twitch VOD' },
  { type: 'twitch_stream', label: 'Twitch Stream' },
  { type: 'local_file', label: 'Upload File' },
];

export function SourceSelector({
  sourceType,
  onSourceTypeChange,
  videoUrl,
  onVideoUrlChange,
  onUrlSubmit,
  onFileSelect,
  disabled,
}: SourceSelectorProps) {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onUrlSubmit();
    }
  };

  const isFileSource = sourceType === 'local_file';

  return (
    <section className="source-section">
      <h2>Select Video Source</h2>

      <div className="source-tabs">
        {SOURCE_OPTIONS.map(({ type, label }) => (
          <button
            key={type}
            className={`source-tab ${sourceType === type ? 'active' : ''}`}
            onClick={() => onSourceTypeChange(type)}
            disabled={disabled}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="url-input-group">
        {isFileSource ? (
          <div className="file-input-wrapper">
            <input
              type="file"
              id="video-file"
              className="file-input"
              accept="video/*"
              onChange={handleFileChange}
              disabled={disabled}
            />
            <label htmlFor="video-file" className="file-label">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              Choose Video File
            </label>
          </div>
        ) : (
          <>
            <input
              type="url"
              className="url-input"
              placeholder={getPlaceholder(sourceType)}
              value={videoUrl}
              onChange={(e) => onVideoUrlChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={disabled}
            />
            <button
              className="btn btn-primary"
              onClick={onUrlSubmit}
              disabled={disabled || !videoUrl}
            >
              Load Video
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function getPlaceholder(type: SourceType): string {
  switch (type) {
    case 'youtube_video':
    case 'youtube_live':
      return 'https://www.youtube.com/watch?v=... or direct video URL';
    case 'twitch_vod':
    case 'twitch_stream':
      return 'https://www.twitch.tv/videos/... or direct video URL';
    default:
      return 'Enter video URL';
  }
}
