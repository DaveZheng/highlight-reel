import {
  IAnalyzer,
  SignalType,
  AnalyzerConfig,
  AnalysisSignal,
  Comment,
} from '../types';

/**
 * Analyzes comment velocity to detect spikes in engagement
 * Higher comment velocity often indicates exciting or noteworthy moments
 */
export class CommentVelocityAnalyzer implements IAnalyzer {
  readonly type = SignalType.COMMENT_VELOCITY;
  readonly name = 'Comment Velocity Analyzer';

  /**
   * Analyze comments to detect velocity spikes
   */
  async analyze(
    videoPath: string,
    config: AnalyzerConfig,
    onProgress?: (progress: number) => void
  ): Promise<AnalysisSignal[]> {
    if (!config.enabled) {
      return [];
    }

    const comments = config.metadata?.comments as Comment[] | undefined;
    if (!comments || comments.length === 0) {
      console.warn('No comments provided for velocity analysis');
      return [];
    }

    const windowSize = config.windowSize || 30; // 30 second windows by default
    const videoDuration = (config.metadata?.duration as number) || 0;

    if (videoDuration === 0) {
      throw new Error('Video duration must be provided in config metadata');
    }

    const signals: AnalysisSignal[] = [];

    // Group comments into time windows
    const windows = this.groupCommentsIntoWindows(comments, windowSize, videoDuration);

    // Calculate velocity for each window
    const velocities = windows.map(w => w.count / windowSize); // comments per second
    const maxVelocity = Math.max(...velocities, 1); // avoid division by zero
    const avgVelocity = velocities.reduce((a, b) => a + b, 0) / velocities.length;
    const stdDev = this.calculateStdDev(velocities, avgVelocity);

    // Generate signals for windows with significant velocity
    windows.forEach((window, index) => {
      const velocity = velocities[index];
      const normalizedVelocity = velocity / maxVelocity;

      // Calculate z-score to determine how unusual this velocity is
      const zScore = stdDev > 0 ? (velocity - avgVelocity) / stdDev : 0;

      // Higher confidence for larger deviations from average
      const confidence = Math.min(Math.abs(zScore) / 3, 1); // 3 std devs = max confidence

      // Only emit signals above threshold
      const threshold = config.threshold || 0.3;
      if (normalizedVelocity >= threshold || confidence >= 0.5) {
        signals.push({
          type: SignalType.COMMENT_VELOCITY,
          timestamp: window.startTime,
          value: normalizedVelocity,
          confidence,
          metadata: {
            commentCount: window.count,
            velocity: velocity.toFixed(2),
            zScore: zScore.toFixed(2),
            windowSize,
          },
        });
      }

      if (onProgress && index % 10 === 0) {
        onProgress(index / windows.length);
      }
    });

    if (onProgress) {
      onProgress(1);
    }

    console.log(
      `Comment Velocity: Found ${signals.length} signals from ${comments.length} comments`
    );

    return signals;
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

    if (config.windowSize && config.windowSize <= 0) {
      throw new Error('Window size must be positive');
    }

    if (config.threshold && (config.threshold < 0 || config.threshold > 1)) {
      throw new Error('Threshold must be between 0 and 1');
    }

    return true;
  }

  /**
   * Group comments into time windows
   */
  private groupCommentsIntoWindows(
    comments: Comment[],
    windowSize: number,
    videoDuration: number
  ): Array<{ startTime: number; count: number }> {
    const windows: Array<{ startTime: number; count: number }> = [];

    for (let time = 0; time < videoDuration; time += windowSize / 2) { // 50% overlap
      const windowEnd = time + windowSize;
      const commentsInWindow = comments.filter(
        c => c.timestamp >= time && c.timestamp < windowEnd
      );

      windows.push({
        startTime: time,
        count: commentsInWindow.length,
      });
    }

    return windows;
  }

  /**
   * Calculate standard deviation
   */
  private calculateStdDev(values: number[], mean: number): number {
    if (values.length === 0) return 0;

    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    const variance = squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
    return Math.sqrt(variance);
  }
}
