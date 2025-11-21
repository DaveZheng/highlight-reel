import { forwardRef, useEffect, useState } from 'react';
import type { Highlight } from '../types';

interface VideoPlayerProps {
  src: string;
  highlights: Highlight[];
  selectedHighlight: Highlight | null;
  onAnalyze: () => void;
  isProcessing: boolean;
}

export const VideoPlayer = forwardRef<HTMLVideoElement, VideoPlayerProps>(
  ({ src, highlights, selectedHighlight, onAnalyze, isProcessing }, ref) => {
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);

    useEffect(() => {
      const video = (ref as React.RefObject<HTMLVideoElement>)?.current;
      if (!video) return;

      const handleLoadedMetadata = () => {
        setDuration(video.duration);
      };

      const handleTimeUpdate = () => {
        setCurrentTime(video.currentTime);

        // Auto-pause at highlight end if playing a highlight
        if (selectedHighlight && video.currentTime >= selectedHighlight.endTime) {
          video.pause();
        }
      };

      video.addEventListener('loadedmetadata', handleLoadedMetadata);
      video.addEventListener('timeupdate', handleTimeUpdate);

      return () => {
        video.removeEventListener('loadedmetadata', handleLoadedMetadata);
        video.removeEventListener('timeupdate', handleTimeUpdate);
      };
    }, [ref, selectedHighlight]);

    const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
      const video = (ref as React.RefObject<HTMLVideoElement>)?.current;
      if (!video || !duration) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const percent = (e.clientX - rect.left) / rect.width;
      video.currentTime = percent * duration;
    };

    return (
      <section className="player-section">
        <h2>Video Preview</h2>

        <div className="video-container">
          <video
            ref={ref}
            src={src}
            controls
            crossOrigin="anonymous"
          />
        </div>

        {duration > 0 && (
          <div className="timeline-container">
            <div className="timeline" onClick={handleTimelineClick}>
              {/* Highlight markers */}
              {highlights.map((h) => (
                <div
                  key={h.id}
                  className="timeline-highlight"
                  style={{
                    left: `${(h.startTime / duration) * 100}%`,
                    width: `${(h.duration / duration) * 100}%`,
                    opacity: selectedHighlight?.id === h.id ? 1 : 0.5,
                  }}
                  title={`${formatTime(h.startTime)} - ${h.reason}`}
                />
              ))}

              {/* Current position */}
              <div
                className="timeline-progress"
                style={{ left: `${(currentTime / duration) * 100}%` }}
              />
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: '0.5rem',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)'
            }}>
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>
        )}

        <div style={{ marginTop: '1rem' }}>
          <button
            className="btn btn-primary"
            onClick={onAnalyze}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <>
                <span className="spinner" /> Processing...
              </>
            ) : (
              <>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                Analyze Video
              </>
            )}
          </button>
        </div>
      </section>
    );
  }
);

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
