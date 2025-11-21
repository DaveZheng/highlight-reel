import {
  AnalysisSignal,
  Highlight,
  HighlightConfig,
  SignalType,
} from '../types';

/**
 * Combines signals from multiple analyzers to detect highlights
 */
export class HighlightDetector {
  /**
   * Detect highlights from analysis signals
   */
  detectHighlights(
    signals: AnalysisSignal[],
    config: HighlightConfig
  ): Highlight[] {
    if (signals.length === 0) {
      console.warn('No signals provided for highlight detection');
      return [];
    }

    // Combine signals into time-based scores
    const timeScores = this.combineSignals(signals, config);

    // Find peaks in the combined scores
    const peaks = this.findPeaks(timeScores, config);

    // Convert peaks to highlights
    let highlights = this.peaksToHighlights(peaks, signals, config);

    // Merge nearby highlights
    highlights = this.mergeHighlights(highlights, config);

    // Sort by score and limit to max highlights
    highlights.sort((a, b) => b.score - a.score);

    const maxHighlights = config.detection.maxHighlights || 10;
    highlights = highlights.slice(0, maxHighlights);

    // Sort by time for final output
    highlights.sort((a, b) => a.startTime - b.startTime);

    console.log(`Detected ${highlights.length} highlights`);

    return highlights;
  }

  /**
   * Combine signals from different analyzers using weighted sum
   */
  private combineSignals(
    signals: AnalysisSignal[],
    config: HighlightConfig
  ): Map<number, number> {
    const timeScores = new Map<number, number>();

    // Get weights for each signal type
    const weights = {
      [SignalType.COMMENT_VELOCITY]:
        config.analyzers.commentVelocity?.weight || 0,
      [SignalType.AUDIO_VOLUME]:
        config.analyzers.audioVolume?.weight || 0,
      [SignalType.MOTION]:
        config.analyzers.motion?.weight || 0,
    };

    // Normalize weights to sum to 1
    const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);
    if (totalWeight > 0) {
      Object.keys(weights).forEach((key) => {
        weights[key as SignalType] /= totalWeight;
      });
    }

    // Combine signals with weights
    for (const signal of signals) {
      const weight = weights[signal.type] || 0;
      const score = signal.value * signal.confidence * weight;

      // Round timestamp to nearest second for grouping
      const timeKey = Math.floor(signal.timestamp);

      const currentScore = timeScores.get(timeKey) || 0;
      timeScores.set(timeKey, currentScore + score);
    }

    return timeScores;
  }

  /**
   * Find peaks in the time-based scores
   */
  private findPeaks(
    timeScores: Map<number, number>,
    config: HighlightConfig
  ): Array<{ time: number; score: number }> {
    const minScore = config.detection.minScore || 0.3;
    const peaks: Array<{ time: number; score: number }> = [];

    // Convert map to sorted array
    const sortedTimes = Array.from(timeScores.keys()).sort((a, b) => a - b);

    // Use simple peak detection: local maxima above threshold
    for (let i = 0; i < sortedTimes.length; i++) {
      const time = sortedTimes[i];
      const score = timeScores.get(time) || 0;

      if (score < minScore) {
        continue;
      }

      // Check if this is a local maximum
      const prevScore = i > 0 ? timeScores.get(sortedTimes[i - 1]) || 0 : 0;
      const nextScore =
        i < sortedTimes.length - 1
          ? timeScores.get(sortedTimes[i + 1]) || 0
          : 0;

      if (score >= prevScore && score >= nextScore) {
        peaks.push({ time, score });
      }
    }

    return peaks;
  }

  /**
   * Convert peaks to highlight segments
   */
  private peaksToHighlights(
    peaks: Array<{ time: number; score: number }>,
    signals: AnalysisSignal[],
    config: HighlightConfig
  ): Highlight[] {
    const highlights: Highlight[] = [];
    const minDuration = config.detection.minHighlightDuration || 5;
    const maxDuration = config.detection.maxHighlightDuration || 30;

    for (const peak of peaks) {
      // Determine highlight boundaries
      // Start a bit before peak, end a bit after
      const startTime = Math.max(0, peak.time - minDuration / 2);
      const endTime = peak.time + minDuration / 2;
      const duration = Math.min(endTime - startTime, maxDuration);

      // Find contributing signals
      const contributingSignals = signals.filter(
        (s) => s.timestamp >= startTime && s.timestamp <= endTime
      );

      // Generate explanation
      const reason = this.generateReason(contributingSignals);

      highlights.push({
        startTime,
        endTime: startTime + duration,
        duration,
        score: peak.score,
        signals: contributingSignals,
        reason,
      });
    }

    return highlights;
  }

  /**
   * Merge nearby or overlapping highlights
   */
  private mergeHighlights(
    highlights: Highlight[],
    config: HighlightConfig
  ): Highlight[] {
    if (highlights.length === 0) {
      return [];
    }

    const mergeThreshold = config.detection.mergeThreshold || 10; // seconds
    const merged: Highlight[] = [];

    // Sort by start time
    highlights.sort((a, b) => a.startTime - b.startTime);

    let current = highlights[0];

    for (let i = 1; i < highlights.length; i++) {
      const next = highlights[i];

      // Check if highlights should be merged
      if (next.startTime - current.endTime <= mergeThreshold) {
        // Merge
        current = {
          startTime: current.startTime,
          endTime: Math.max(current.endTime, next.endTime),
          duration: 0, // will be recalculated
          score: Math.max(current.score, next.score),
          signals: [...current.signals, ...next.signals],
          reason: this.generateReason([...current.signals, ...next.signals]),
        };
        current.duration = current.endTime - current.startTime;
      } else {
        // Add current and move to next
        merged.push(current);
        current = next;
      }
    }

    // Add last highlight
    merged.push(current);

    return merged;
  }

  /**
   * Generate human-readable explanation for why this is a highlight
   */
  private generateReason(signals: AnalysisSignal[]): string {
    const byType: Record<string, AnalysisSignal[]> = {
      [SignalType.COMMENT_VELOCITY]: [],
      [SignalType.AUDIO_VOLUME]: [],
      [SignalType.MOTION]: [],
    };

    // Group signals by type
    for (const signal of signals) {
      byType[signal.type].push(signal);
    }

    const reasons: string[] = [];

    // Comment velocity
    if (byType[SignalType.COMMENT_VELOCITY].length > 0) {
      const avg =
        byType[SignalType.COMMENT_VELOCITY].reduce(
          (sum, s) => sum + s.value,
          0
        ) / byType[SignalType.COMMENT_VELOCITY].length;
      if (avg > 0.6) {
        reasons.push('high comment activity');
      } else if (avg > 0.3) {
        reasons.push('increased comments');
      }
    }

    // Audio volume
    if (byType[SignalType.AUDIO_VOLUME].length > 0) {
      const avg =
        byType[SignalType.AUDIO_VOLUME].reduce((sum, s) => sum + s.value, 0) /
        byType[SignalType.AUDIO_VOLUME].length;
      if (avg > 0.7) {
        reasons.push('very loud audio');
      } else if (avg > 0.4) {
        reasons.push('elevated volume');
      }
    }

    // Motion
    if (byType[SignalType.MOTION].length > 0) {
      const avg =
        byType[SignalType.MOTION].reduce((sum, s) => sum + s.value, 0) /
        byType[SignalType.MOTION].length;
      if (avg > 0.6) {
        reasons.push('intense action');
      } else if (avg > 0.3) {
        reasons.push('significant motion');
      }
    }

    if (reasons.length === 0) {
      return 'Notable moment';
    }

    return reasons.join(', ');
  }
}
