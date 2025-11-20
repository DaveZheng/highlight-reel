/**
 * Core types and interfaces for the highlight reel generator
 */

/**
 * Supported video source types
 */
export enum SourceType {
  YOUTUBE_VIDEO = 'youtube_video',
  YOUTUBE_LIVE = 'youtube_live',
  TWITCH_STREAM = 'twitch_stream',
  TWITCH_VOD = 'twitch_vod',
  LOCAL_FILE = 'local_file',
}

/**
 * Configuration for video source
 */
export interface SourceConfig {
  type: SourceType;
  url?: string;
  filePath?: string;
  videoId?: string;
  channelId?: string;
}

/**
 * Time range in seconds
 */
export interface TimeRange {
  start: number;
  end: number;
  duration: number;
}

/**
 * Comment data point
 */
export interface Comment {
  timestamp: number; // seconds from start
  text: string;
  author: string;
  platform: string;
}

/**
 * Analysis signal types
 */
export enum SignalType {
  COMMENT_VELOCITY = 'comment_velocity',
  AUDIO_VOLUME = 'audio_volume',
  MOTION = 'motion',
}

/**
 * Analysis data point with confidence score
 */
export interface AnalysisSignal {
  type: SignalType;
  timestamp: number; // seconds from start
  value: number; // normalized 0-1
  confidence: number; // 0-1
  metadata?: Record<string, unknown>;
}

/**
 * Analyzer configuration
 */
export interface AnalyzerConfig {
  enabled: boolean;
  weight: number; // 0-1, importance of this analyzer
  threshold?: number; // minimum value to consider
  windowSize?: number; // analysis window in seconds
  [key: string]: unknown; // allow custom config per analyzer
}

/**
 * Configuration for all analyzers
 */
export interface AnalyzersConfig {
  commentVelocity?: AnalyzerConfig;
  audioVolume?: AnalyzerConfig;
  motion?: AnalyzerConfig;
}

/**
 * Detected highlight segment
 */
export interface Highlight {
  startTime: number;
  endTime: number;
  duration: number;
  score: number; // combined confidence score 0-1
  signals: AnalysisSignal[]; // contributing signals
  reason: string; // human-readable explanation
}

/**
 * Main configuration for highlight detection
 */
export interface HighlightConfig {
  source: SourceConfig;
  analyzers: AnalyzersConfig;
  detection: {
    minHighlightDuration?: number; // minimum seconds for a highlight
    maxHighlightDuration?: number; // maximum seconds for a highlight
    minScore?: number; // minimum combined score to be considered a highlight
    maxHighlights?: number; // maximum number of highlights to return
    mergeThreshold?: number; // merge highlights within N seconds of each other
  };
  output: {
    format?: 'mp4' | 'webm' | 'json'; // output format
    directory?: string; // output directory
    filename?: string; // output filename template
    includeMetadata?: boolean; // include analysis metadata
  };
}

/**
 * Analysis result containing all signals
 */
export interface AnalysisResult {
  sourceInfo: {
    type: SourceType;
    duration: number;
    title?: string;
    author?: string;
  };
  signals: AnalysisSignal[];
  highlights: Highlight[];
  metadata: {
    analyzedAt: Date;
    processingTime: number; // milliseconds
    config: HighlightConfig;
  };
}

/**
 * Progress callback information
 */
export interface ProgressInfo {
  stage: 'downloading' | 'analyzing' | 'generating' | 'complete';
  progress: number; // 0-1
  message: string;
  details?: Record<string, unknown>;
}

/**
 * Base analyzer interface
 */
export interface IAnalyzer {
  readonly type: SignalType;
  readonly name: string;

  /**
   * Analyze video and return signals
   */
  analyze(
    videoPath: string,
    config: AnalyzerConfig,
    onProgress?: (progress: number) => void
  ): Promise<AnalysisSignal[]>;

  /**
   * Validate configuration
   */
  validateConfig(config: AnalyzerConfig): boolean;
}

/**
 * Video source interface
 */
export interface IVideoSource {
  readonly type: SourceType;

  /**
   * Download or prepare video for analysis
   */
  prepare(config: SourceConfig, outputPath: string): Promise<string>;

  /**
   * Get video metadata
   */
  getMetadata(config: SourceConfig): Promise<{
    duration: number;
    title?: string;
    author?: string;
  }>;

  /**
   * Get comments if available
   */
  getComments?(config: SourceConfig): Promise<Comment[]>;
}

/**
 * Export options for highlight generation
 */
export interface ExportOptions {
  inputPath: string;
  highlights: Highlight[];
  outputPath: string;
  format: 'mp4' | 'webm' | 'compilation' | 'json';
  includeTransitions?: boolean;
  quality?: 'high' | 'medium' | 'low';
}
