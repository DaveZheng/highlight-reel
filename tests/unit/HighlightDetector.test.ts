import { HighlightDetector } from '../../src/services/HighlightDetector';
import { AnalysisSignal, SignalType, HighlightConfig, SourceType } from '../../src/types';

describe('HighlightDetector', () => {
  let detector: HighlightDetector;

  beforeEach(() => {
    detector = new HighlightDetector();
  });

  const createMockConfig = (): HighlightConfig => ({
    source: {
      type: SourceType.LOCAL_FILE,
      filePath: 'test.mp4',
    },
    analyzers: {
      audioVolume: {
        enabled: true,
        weight: 0.5,
      },
      motion: {
        enabled: true,
        weight: 0.5,
      },
    },
    detection: {
      minHighlightDuration: 5,
      maxHighlightDuration: 30,
      minScore: 0.3,
      maxHighlights: 10,
      mergeThreshold: 10,
    },
    output: {
      format: 'mp4',
      directory: './outputs',
    },
  });

  it('should return empty array for no signals', () => {
    const config = createMockConfig();
    const highlights = detector.detectHighlights([], config);
    expect(highlights).toEqual([]);
  });

  it('should detect highlights from signals', () => {
    const signals: AnalysisSignal[] = [
      {
        type: SignalType.AUDIO_VOLUME,
        timestamp: 50,
        value: 0.8,
        confidence: 0.9,
      },
      {
        type: SignalType.MOTION,
        timestamp: 51,
        value: 0.7,
        confidence: 0.8,
      },
      {
        type: SignalType.AUDIO_VOLUME,
        timestamp: 52,
        value: 0.9,
        confidence: 0.95,
      },
    ];

    const config = createMockConfig();
    const highlights = detector.detectHighlights(signals, config);

    expect(highlights.length).toBeGreaterThan(0);
    expect(highlights[0]).toHaveProperty('startTime');
    expect(highlights[0]).toHaveProperty('endTime');
    expect(highlights[0]).toHaveProperty('duration');
    expect(highlights[0]).toHaveProperty('score');
    expect(highlights[0]).toHaveProperty('reason');
  });

  it('should respect maxHighlights limit', () => {
    const signals: AnalysisSignal[] = [];

    // Create many high-value signals at different times
    for (let i = 0; i < 20; i++) {
      signals.push({
        type: SignalType.AUDIO_VOLUME,
        timestamp: i * 10,
        value: 0.8,
        confidence: 0.9,
      });
    }

    const config = createMockConfig();
    config.detection.maxHighlights = 5;

    const highlights = detector.detectHighlights(signals, config);

    expect(highlights.length).toBeLessThanOrEqual(5);
  });

  it('should merge nearby highlights', () => {
    const signals: AnalysisSignal[] = [
      {
        type: SignalType.AUDIO_VOLUME,
        timestamp: 50,
        value: 0.8,
        confidence: 0.9,
      },
      {
        type: SignalType.AUDIO_VOLUME,
        timestamp: 55, // Close to previous
        value: 0.8,
        confidence: 0.9,
      },
    ];

    const config = createMockConfig();
    config.detection.mergeThreshold = 10;

    const highlights = detector.detectHighlights(signals, config);

    // Should merge into single highlight since they're within threshold
    expect(highlights.length).toBe(1);
  });

  it('should filter by minimum score', () => {
    const signals: AnalysisSignal[] = [
      {
        type: SignalType.AUDIO_VOLUME,
        timestamp: 50,
        value: 0.2, // Low value
        confidence: 0.3,
      },
    ];

    const config = createMockConfig();
    config.detection.minScore = 0.5;

    const highlights = detector.detectHighlights(signals, config);

    expect(highlights.length).toBe(0);
  });
});
