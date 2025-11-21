import { useCallback } from 'react';
import type { Highlight, AnalysisSettings } from '../types';

interface AnalysisSignal {
  timestamp: number;
  audioScore: number;
  motionScore: number;
  combinedScore: number;
}

export function useVideoAnalysis() {
  const analyzeVideo = useCallback(
    async (
      video: HTMLVideoElement,
      file: File | null,
      settings: AnalysisSettings,
      onProgress?: (progress: number) => void
    ): Promise<Highlight[]> => {
      const duration = video.duration;
      if (!duration || duration === Infinity) {
        throw new Error('Invalid video duration');
      }

      const signals: AnalysisSignal[] = [];
      const windowSize = 2; // 2 second windows
      const totalWindows = Math.ceil(duration / windowSize);

      // Create canvas for motion detection
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        throw new Error('Could not create canvas context');
      }

      // Set canvas size (use lower resolution for performance)
      const scale = 0.25;
      canvas.width = video.videoWidth * scale;
      canvas.height = video.videoHeight * scale;

      let prevFrameData: ImageData | null = null;

      // Analyze video in windows
      for (let i = 0; i < totalWindows; i++) {
        const timestamp = i * windowSize;

        // Seek to timestamp
        video.currentTime = timestamp;
        await waitForSeek(video);

        // Capture frame for motion detection
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const currentFrameData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        // Calculate motion score
        let motionScore = 0;
        if (prevFrameData) {
          motionScore = calculateMotionScore(prevFrameData, currentFrameData);
        }
        prevFrameData = currentFrameData;

        // For audio, we'll use a simplified approach - analyze later if file is available
        // For now, use brightness as a proxy (brighter scenes often correlate with action)
        const brightnessScore = calculateBrightnessScore(currentFrameData);

        // Combine scores
        const audioScore = brightnessScore; // Placeholder, will be enhanced
        const combinedScore =
          audioScore * settings.audioWeight +
          motionScore * settings.motionWeight;

        signals.push({
          timestamp,
          audioScore,
          motionScore,
          combinedScore,
        });

        onProgress?.(i / totalWindows);
      }

      // Reset video position
      video.currentTime = 0;

      // Normalize scores
      const maxScore = Math.max(...signals.map((s) => s.combinedScore), 0.001);
      signals.forEach((s) => {
        s.combinedScore /= maxScore;
        s.audioScore /= maxScore || 1;
        s.motionScore /= maxScore || 1;
      });

      // Find peaks and create highlights
      const highlights = findHighlights(signals, settings, duration);

      onProgress?.(1);

      return highlights;
    },
    []
  );

  return { analyzeVideo };
}

function waitForSeek(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Seek timeout'));
    }, 5000);

    const handleSeeked = () => {
      clearTimeout(timeout);
      video.removeEventListener('seeked', handleSeeked);
      resolve();
    };

    video.addEventListener('seeked', handleSeeked);
  });
}

function calculateMotionScore(prev: ImageData, current: ImageData): number {
  const prevData = prev.data;
  const currData = current.data;
  let diff = 0;
  const pixelCount = prevData.length / 4;

  // Sample every 4th pixel for performance
  for (let i = 0; i < prevData.length; i += 16) {
    const rDiff = Math.abs(prevData[i] - currData[i]);
    const gDiff = Math.abs(prevData[i + 1] - currData[i + 1]);
    const bDiff = Math.abs(prevData[i + 2] - currData[i + 2]);
    diff += (rDiff + gDiff + bDiff) / 3;
  }

  // Normalize to 0-1 range
  return Math.min(diff / (pixelCount / 4) / 50, 1);
}

function calculateBrightnessScore(frame: ImageData): number {
  const data = frame.data;
  let totalBrightness = 0;
  let pixelCount = 0;

  // Sample every 4th pixel
  for (let i = 0; i < data.length; i += 16) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    // Perceived brightness formula
    totalBrightness += 0.299 * r + 0.587 * g + 0.114 * b;
    pixelCount++;
  }

  return totalBrightness / pixelCount / 255;
}

function findHighlights(
  signals: AnalysisSignal[],
  settings: AnalysisSettings,
  duration: number
): Highlight[] {
  const highlights: Highlight[] = [];
  const threshold = settings.threshold;

  // Find peaks above threshold
  const peaks: { index: number; score: number }[] = [];

  for (let i = 1; i < signals.length - 1; i++) {
    const signal = signals[i];
    const prevSignal = signals[i - 1];
    const nextSignal = signals[i + 1];

    if (
      signal.combinedScore >= threshold &&
      signal.combinedScore >= prevSignal.combinedScore &&
      signal.combinedScore >= nextSignal.combinedScore
    ) {
      peaks.push({ index: i, score: signal.combinedScore });
    }
  }

  // Sort by score and take top N
  peaks.sort((a, b) => b.score - a.score);
  const topPeaks = peaks.slice(0, settings.maxHighlights);

  // Convert peaks to highlights
  for (const peak of topPeaks) {
    const signal = signals[peak.index];
    const startTime = Math.max(0, signal.timestamp - settings.minDuration / 2);
    const endTime = Math.min(
      duration,
      signal.timestamp + settings.minDuration / 2
    );
    const highlightDuration = Math.min(endTime - startTime, settings.maxDuration);

    // Generate reason based on scores
    const reasons: string[] = [];
    if (signal.motionScore > 0.5) reasons.push('High motion');
    if (signal.audioScore > 0.5) reasons.push('High intensity');
    if (reasons.length === 0) reasons.push('Notable moment');

    highlights.push({
      id: `highlight-${peak.index}`,
      startTime,
      endTime: startTime + highlightDuration,
      duration: highlightDuration,
      score: signal.combinedScore,
      reason: reasons.join(', '),
      metadata: {
        audioScore: signal.audioScore,
        motionScore: signal.motionScore,
      },
    });
  }

  // Merge overlapping highlights
  highlights.sort((a, b) => a.startTime - b.startTime);
  const merged: Highlight[] = [];

  for (const highlight of highlights) {
    const last = merged[merged.length - 1];

    if (last && highlight.startTime < last.endTime + 5) {
      // Merge
      last.endTime = Math.max(last.endTime, highlight.endTime);
      last.duration = last.endTime - last.startTime;
      last.score = Math.max(last.score, highlight.score);
      last.reason = [...new Set([last.reason, highlight.reason].join(', ').split(', '))].join(', ');
    } else {
      merged.push(highlight);
    }
  }

  // Sort by time
  merged.sort((a, b) => a.startTime - b.startTime);

  return merged;
}
