import { CommentVelocityAnalyzer } from '../../src/analyzers/CommentVelocityAnalyzer';
import { SignalType, Comment } from '../../src/types';

describe('CommentVelocityAnalyzer', () => {
  let analyzer: CommentVelocityAnalyzer;

  beforeEach(() => {
    analyzer = new CommentVelocityAnalyzer();
  });

  it('should have correct type and name', () => {
    expect(analyzer.type).toBe(SignalType.COMMENT_VELOCITY);
    expect(analyzer.name).toBe('Comment Velocity Analyzer');
  });

  it('should return empty array when disabled', async () => {
    const config = {
      enabled: false,
      weight: 0.5,
    };

    const signals = await analyzer.analyze('test.mp4', config);
    expect(signals).toEqual([]);
  });

  it('should return empty array when no comments provided', async () => {
    const config = {
      enabled: true,
      weight: 0.5,
      metadata: {
        duration: 100,
        comments: [],
      },
    };

    const signals = await analyzer.analyze('test.mp4', config);
    expect(signals).toEqual([]);
  });

  it('should detect comment velocity spikes', async () => {
    const comments: Comment[] = [
      // Cluster of comments at 50s (spike)
      { timestamp: 48, text: 'wow', author: 'user1', platform: 'youtube' },
      { timestamp: 49, text: 'amazing', author: 'user2', platform: 'youtube' },
      { timestamp: 50, text: 'epic', author: 'user3', platform: 'youtube' },
      { timestamp: 51, text: 'nice', author: 'user4', platform: 'youtube' },
      { timestamp: 52, text: 'cool', author: 'user5', platform: 'youtube' },
      // Few scattered comments
      { timestamp: 10, text: 'hi', author: 'user6', platform: 'youtube' },
      { timestamp: 80, text: 'bye', author: 'user7', platform: 'youtube' },
    ];

    const config = {
      enabled: true,
      weight: 0.5,
      threshold: 0.3,
      windowSize: 10,
      metadata: {
        duration: 100,
        comments,
      },
    };

    const signals = await analyzer.analyze('test.mp4', config);

    expect(signals.length).toBeGreaterThan(0);
    expect(signals[0].type).toBe(SignalType.COMMENT_VELOCITY);
    expect(signals[0]).toHaveProperty('timestamp');
    expect(signals[0]).toHaveProperty('value');
    expect(signals[0]).toHaveProperty('confidence');
  });

  it('should validate configuration correctly', () => {
    expect(() =>
      analyzer.validateConfig({ enabled: true, weight: 0.5 })
    ).not.toThrow();

    expect(() =>
      analyzer.validateConfig({ enabled: true, weight: -0.1 })
    ).toThrow('Weight must be between 0 and 1');

    expect(() =>
      analyzer.validateConfig({ enabled: true, weight: 1.5 })
    ).toThrow('Weight must be between 0 and 1');
  });
});
