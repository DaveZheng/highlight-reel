import { useState, useRef, useCallback } from 'react';
import { SourceSelector } from './components/SourceSelector';
import { SettingsPanel } from './components/SettingsPanel';
import { ProgressBar } from './components/ProgressBar';
import { VideoPlayer } from './components/VideoPlayer';
import { HighlightsList } from './components/HighlightsList';
import { useFFmpeg } from './hooks/useFFmpeg';
import { useVideoAnalysis } from './hooks/useVideoAnalysis';
import type { Highlight, SourceType, AnalysisSettings } from './types';

function App() {
  const [sourceType, setSourceType] = useState<SourceType>('youtube_video');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [selectedHighlight, setSelectedHighlight] = useState<Highlight | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ stage: '', percent: 0 });
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<AnalysisSettings>({
    audioWeight: 0.5,
    motionWeight: 0.5,
    threshold: 0.4,
    minDuration: 5,
    maxDuration: 30,
    maxHighlights: 10,
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const { loaded: ffmpegLoaded, load: loadFFmpeg, extractClip } = useFFmpeg();
  const { analyzeVideo } = useVideoAnalysis();

  const handleFileSelect = useCallback((file: File) => {
    setVideoFile(file);
    setVideoUrl('');
    setVideoSrc(URL.createObjectURL(file));
    setHighlights([]);
    setError(null);
  }, []);

  const handleUrlSubmit = useCallback(async () => {
    if (!videoUrl) return;

    setError(null);
    setProgress({ stage: 'Loading video...', percent: 10 });

    // For YouTube/Twitch, we need a proxy or user-provided direct URL
    // For demo, show info message
    setError(
      'Note: Due to browser security restrictions, YouTube/Twitch URLs require a direct video URL or downloaded file. ' +
      'Please use "Upload File" to upload a video file, or provide a direct video URL (.mp4, .webm).'
    );

    // If it's a direct video URL, try to load it
    if (videoUrl.match(/\.(mp4|webm|ogg)$/i)) {
      setVideoSrc(videoUrl);
      setHighlights([]);
    }
  }, [videoUrl]);

  const handleAnalyze = useCallback(async () => {
    if (!videoSrc || !videoRef.current) return;

    setIsProcessing(true);
    setError(null);
    setHighlights([]);

    try {
      // Load FFmpeg if not loaded
      if (!ffmpegLoaded) {
        setProgress({ stage: 'Loading FFmpeg...', percent: 5 });
        await loadFFmpeg();
      }

      setProgress({ stage: 'Analyzing video...', percent: 20 });

      // Get video duration
      const duration = videoRef.current.duration;
      if (!duration || duration === Infinity) {
        throw new Error('Could not determine video duration');
      }

      // Analyze video
      const detectedHighlights = await analyzeVideo(
        videoRef.current,
        videoFile,
        settings,
        (p) => setProgress({ stage: 'Analyzing...', percent: 20 + p * 60 })
      );

      setHighlights(detectedHighlights);
      setProgress({ stage: 'Complete!', percent: 100 });

      if (detectedHighlights.length === 0) {
        setError('No highlights detected. Try adjusting the threshold or weights.');
      }
    } catch (err) {
      console.error('Analysis error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred during analysis');
    } finally {
      setIsProcessing(false);
    }
  }, [videoSrc, videoFile, settings, ffmpegLoaded, loadFFmpeg, analyzeVideo]);

  const handleHighlightClick = useCallback((highlight: Highlight) => {
    setSelectedHighlight(highlight);
    if (videoRef.current) {
      videoRef.current.currentTime = highlight.startTime;
      videoRef.current.play();
    }
  }, []);

  const handleDownloadHighlight = useCallback(async (highlight: Highlight) => {
    if (!videoFile) {
      setError('Download requires an uploaded video file');
      return;
    }

    setIsProcessing(true);
    setProgress({ stage: 'Extracting clip...', percent: 0 });

    try {
      if (!ffmpegLoaded) {
        await loadFFmpeg();
      }

      const clipBlob = await extractClip(
        videoFile,
        highlight.startTime,
        highlight.endTime,
        (p) => setProgress({ stage: 'Extracting...', percent: p * 100 })
      );

      // Download the clip
      const url = URL.createObjectURL(clipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `highlight_${highlight.startTime.toFixed(0)}s.mp4`;
      a.click();
      URL.revokeObjectURL(url);

      setProgress({ stage: 'Download complete!', percent: 100 });
    } catch (err) {
      console.error('Download error:', err);
      setError(err instanceof Error ? err.message : 'Failed to extract clip');
    } finally {
      setIsProcessing(false);
    }
  }, [videoFile, ffmpegLoaded, loadFFmpeg, extractClip]);

  const handleDownloadAll = useCallback(async () => {
    if (highlights.length === 0) return;

    for (const highlight of highlights) {
      await handleDownloadHighlight(highlight);
    }
  }, [highlights, handleDownloadHighlight]);

  return (
    <div className="app">
      <header className="header">
        <h1>Highlight Reel Generator</h1>
        <p>Automatically detect and extract video highlights</p>
      </header>

      <main className="main-content">
        {error && (
          <div className={`alert ${error.includes('Note:') ? 'alert-info' : 'alert-error'}`}>
            {error}
          </div>
        )}

        <SourceSelector
          sourceType={sourceType}
          onSourceTypeChange={setSourceType}
          videoUrl={videoUrl}
          onVideoUrlChange={setVideoUrl}
          onUrlSubmit={handleUrlSubmit}
          onFileSelect={handleFileSelect}
          disabled={isProcessing}
        />

        <SettingsPanel
          settings={settings}
          onChange={setSettings}
          disabled={isProcessing}
        />

        {videoSrc && (
          <>
            <VideoPlayer
              ref={videoRef}
              src={videoSrc}
              highlights={highlights}
              selectedHighlight={selectedHighlight}
              onAnalyze={handleAnalyze}
              isProcessing={isProcessing}
            />

            {isProcessing && (
              <ProgressBar stage={progress.stage} percent={progress.percent} />
            )}

            {highlights.length > 0 && (
              <HighlightsList
                highlights={highlights}
                selectedHighlight={selectedHighlight}
                onHighlightClick={handleHighlightClick}
                onDownload={handleDownloadHighlight}
                onDownloadAll={handleDownloadAll}
                isProcessing={isProcessing}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
