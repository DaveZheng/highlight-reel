import type { Highlight } from '../types';

interface HighlightsListProps {
  highlights: Highlight[];
  selectedHighlight: Highlight | null;
  onHighlightClick: (highlight: Highlight) => void;
  onDownload: (highlight: Highlight) => void;
  onDownloadAll: () => void;
  isProcessing: boolean;
}

export function HighlightsList({
  highlights,
  selectedHighlight,
  onHighlightClick,
  onDownload,
  onDownloadAll,
  isProcessing,
}: HighlightsListProps) {
  return (
    <section className="highlights-section">
      <h2>Detected Highlights ({highlights.length})</h2>

      <div className="highlights-list">
        {highlights.map((highlight, index) => (
          <div
            key={highlight.id}
            className={`highlight-item ${selectedHighlight?.id === highlight.id ? 'active' : ''}`}
            onClick={() => onHighlightClick(highlight)}
          >
            <span style={{
              fontWeight: 'bold',
              color: 'var(--accent)',
              minWidth: '30px'
            }}>
              #{index + 1}
            </span>

            <span className="highlight-time">
              {formatTime(highlight.startTime)} - {formatTime(highlight.endTime)}
            </span>

            <span className="highlight-reason">{highlight.reason}</span>

            <span className="highlight-score">
              {(highlight.score * 100).toFixed(0)}%
            </span>

            <button
              className="btn btn-secondary"
              style={{ padding: '0.5rem 0.75rem', fontSize: '0.8rem' }}
              onClick={(e) => {
                e.stopPropagation();
                onDownload(highlight);
              }}
              disabled={isProcessing}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      <div className="download-section">
        <button
          className="btn btn-primary"
          onClick={onDownloadAll}
          disabled={isProcessing || highlights.length === 0}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download All Clips
        </button>
      </div>
    </section>
  );
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
