import * as ffmpeg from 'fluent-ffmpeg';
import { IAnalyzer, SignalType, AnalyzerConfig, AnalysisSignal } from '../types';

/**
 * Detects motion and scene changes in video
 * High motion often indicates action sequences or exciting gameplay
 */
export class MotionDetector implements IAnalyzer {
  readonly type = SignalType.MOTION;
  readonly name = 'Motion Detector';

  /**
   * Analyze video for motion and scene changes
   */
  async analyze(
    videoPath: string,
    config: AnalyzerConfig,
    onProgress?: (progress: number) => void
  ): Promise<AnalysisSignal[]> {
    if (!config.enabled) {
      return [];
    }

    try {
      // Use ffmpeg scene detection to identify significant motion
      const sceneChanges = await this.detectSceneChanges(videoPath, config, onProgress);

      console.log(`Motion Detection: Found ${sceneChanges.length} scene changes/motion signals`);

      return sceneChanges;
    } catch (error) {
      console.error('Error detecting motion:', error);
      throw error;
    }
  }

  /**
   * Validate analyzer configuration
   */
  validateConfig(config: AnalyzerConfig): boolean {
    if (!config.enabled) {
      return true;
    }

    if (config.weight < 0 || config.weight > 1) {
      throw new Error('Weight must be between 0 and 1');
    }

    if (config.threshold && (config.threshold < 0 || config.threshold > 1)) {
      throw new Error('Threshold must be between 0 and 1');
    }

    return true;
  }

  /**
   * Detect scene changes using ffmpeg
   */
  private async detectSceneChanges(
    videoPath: string,
    config: AnalyzerConfig,
    onProgress?: (progress: number) => void
  ): Promise<AnalysisSignal[]> {
    return new Promise((resolve, reject) => {
      const signals: AnalysisSignal[] = [];
      const sceneThreshold = config.metadata?.sceneThreshold || 0.4; // ffmpeg scene detection threshold

      let stderr = '';
      let totalDuration = 0;

      const command = ffmpeg(videoPath)
        .videoFilters([`select='gt(scene,${sceneThreshold})',metadata=print`])
        .format('null')
        .output('-');

      command
        .on('stderr', (line: string) => {
          stderr += line + '\n';

          // Parse duration
          const durationMatch = line.match(/Duration:\s*(\d+):(\d+):([\d.]+)/);
          if (durationMatch && totalDuration === 0) {
            const hours = parseInt(durationMatch[1]);
            const minutes = parseInt(durationMatch[2]);
            const seconds = parseFloat(durationMatch[3]);
            totalDuration = hours * 3600 + minutes * 60 + seconds;
          }

          // Parse scene detection metadata
          // Format: frame:123 pts:1234567 pts_time:12.34
          const ptsTimeMatch = line.match(/pts_time:([\d.]+)/);
          const sceneMatch = line.match(/lavfi\.scene_score=([\d.]+)/);

          if (ptsTimeMatch) {
            const timestamp = parseFloat(ptsTimeMatch[1]);
            const sceneScore = sceneMatch ? parseFloat(sceneMatch[1]) : sceneThreshold;

            // Normalize scene score (0-1 range, typical values 0-1)
            const normalizedScore = Math.min(sceneScore, 1);

            // Higher scene scores = more motion/change
            const confidence = normalizedScore;

            signals.push({
              type: SignalType.MOTION,
              timestamp,
              value: normalizedScore,
              confidence,
              metadata: {
                sceneScore: sceneScore.toFixed(3),
                sceneThreshold,
              },
            });

            if (onProgress && totalDuration > 0) {
              onProgress(Math.min(timestamp / totalDuration, 0.99));
            }
          }
        })
        .on('end', () => {
          if (onProgress) {
            onProgress(1);
          }

          // Group nearby scene changes and create aggregate signals
          const aggregatedSignals = this.aggregateSceneChanges(signals, config);

          resolve(aggregatedSignals);
        })
        .on('error', (err: Error) => {
          console.error('FFmpeg stderr:', stderr);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Aggregate nearby scene changes into motion intensity signals
   */
  private aggregateSceneChanges(
    signals: AnalysisSignal[],
    config: AnalyzerConfig
  ): AnalysisSignal[] {
    if (signals.length === 0) {
      return [];
    }

    const windowSize = config.windowSize || 5; // 5 second windows
    const aggregated: AnalysisSignal[] = [];

    // Sort by timestamp
    signals.sort((a, b) => a.timestamp - b.timestamp);

    let windowStart = 0;
    const maxTimestamp = signals[signals.length - 1].timestamp;

    while (windowStart <= maxTimestamp) {
      const windowEnd = windowStart + windowSize;

      // Get all signals in this window
      const windowSignals = signals.filter(
        (s) => s.timestamp >= windowStart && s.timestamp < windowEnd
      );

      if (windowSignals.length > 0) {
        // Calculate aggregate metrics
        const avgValue = windowSignals.reduce((sum, s) => sum + s.value, 0) / windowSignals.length;
        const maxValue = Math.max(...windowSignals.map((s) => s.value));
        const count = windowSignals.length;

        // More scene changes + higher scores = higher motion intensity
        const motionIntensity = Math.min((avgValue * count) / windowSize, 1);
        const confidence = Math.min(count / 5, 1); // More changes = higher confidence

        const threshold = config.threshold || 0.3;
        if (motionIntensity >= threshold || count >= 2) {
          aggregated.push({
            type: SignalType.MOTION,
            timestamp: windowStart,
            value: motionIntensity,
            confidence,
            metadata: {
              sceneChangeCount: count,
              avgScore: avgValue.toFixed(3),
              maxScore: maxValue.toFixed(3),
              windowSize,
            },
          });
        }
      }

      windowStart += windowSize / 2; // 50% overlap
    }

    return aggregated;
  }
}
