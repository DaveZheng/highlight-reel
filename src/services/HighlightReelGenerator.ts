import * as path from 'path';
import * as os from 'os';
import * as fs from 'fs';
import {
  HighlightConfig,
  AnalysisResult,
  SourceType,
  IVideoSource,
  IAnalyzer,
  ProgressInfo,
  SignalType,
  AnalysisSignal,
} from '../types';
import { YouTubeSource, TwitchSource, LocalFileSource } from '../sources';
import { CommentVelocityAnalyzer, AudioVolumeAnalyzer, MotionDetector } from '../analyzers';
import { HighlightDetector } from './HighlightDetector';
import { VideoExporter } from './VideoExporter';

/**
 * Main service that orchestrates the highlight reel generation
 */
export class HighlightReelGenerator {
  private sources: Map<SourceType, IVideoSource>;
  private analyzers: IAnalyzer[];
  private detector: HighlightDetector;
  private exporter: VideoExporter;

  constructor() {
    // Initialize sources
    this.sources = new Map([
      [SourceType.YOUTUBE_VIDEO, new YouTubeSource()],
      [SourceType.YOUTUBE_LIVE, new YouTubeSource()],
      [SourceType.TWITCH_VOD, new TwitchSource()],
      [SourceType.TWITCH_STREAM, new TwitchSource()],
      [SourceType.LOCAL_FILE, new LocalFileSource()],
    ]);

    // Initialize analyzers
    this.analyzers = [
      new CommentVelocityAnalyzer(),
      new AudioVolumeAnalyzer(),
      new MotionDetector(),
    ];

    this.detector = new HighlightDetector();
    this.exporter = new VideoExporter();
  }

  /**
   * Generate highlights from video source
   */
  async generate(
    config: HighlightConfig,
    onProgress?: (info: ProgressInfo) => void
  ): Promise<AnalysisResult> {
    const startTime = Date.now();

    try {
      // Validate configuration
      this.validateConfig(config);

      // Step 1: Download/prepare video
      onProgress?.({
        stage: 'downloading',
        progress: 0,
        message: 'Preparing video source...',
      });

      const source = this.sources.get(config.source.type);
      if (!source) {
        throw new Error(`Unsupported source type: ${config.source.type}`);
      }

      const tempDir = path.join(os.tmpdir(), `highlight-reel-${Date.now()}`);
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const videoPath = await source.prepare(config.source, tempDir);
      const metadata = await source.getMetadata(config.source);

      onProgress?.({
        stage: 'downloading',
        progress: 1,
        message: 'Video prepared',
        details: { path: videoPath, duration: metadata.duration },
      });

      // Step 2: Get comments if available and enabled
      let comments: any[] = [];
      if (
        config.analyzers.commentVelocity?.enabled &&
        source.getComments
      ) {
        console.log('Fetching comments...');
        comments = await source.getComments(config.source);
      }

      // Step 3: Run analyzers
      onProgress?.({
        stage: 'analyzing',
        progress: 0,
        message: 'Analyzing video...',
      });

      const allSignals: AnalysisSignal[] = [];

      for (let i = 0; i < this.analyzers.length; i++) {
        const analyzer = this.analyzers[i];
        const analyzerConfig = this.getAnalyzerConfig(analyzer.type, config);

        if (!analyzerConfig.enabled) {
          console.log(`Skipping ${analyzer.name}`);
          continue;
        }

        console.log(`Running ${analyzer.name}...`);

        // Add metadata for analyzer
        analyzerConfig.metadata = {
          ...analyzerConfig.metadata,
          duration: metadata.duration,
          comments: analyzer.type === SignalType.COMMENT_VELOCITY ? comments : undefined,
        };

        const signals = await analyzer.analyze(
          videoPath,
          analyzerConfig,
          (progress) => {
            onProgress?.({
              stage: 'analyzing',
              progress: (i + progress) / this.analyzers.length,
              message: `Running ${analyzer.name}... ${(progress * 100).toFixed(0)}%`,
            });
          }
        );

        allSignals.push(...signals);
      }

      onProgress?.({
        stage: 'analyzing',
        progress: 1,
        message: `Analysis complete: ${allSignals.length} signals detected`,
      });

      // Step 4: Detect highlights
      console.log('Detecting highlights...');
      const highlights = this.detector.detectHighlights(allSignals, config);

      // Step 5: Generate output
      onProgress?.({
        stage: 'generating',
        progress: 0,
        message: 'Generating highlight reel...',
      });

      const outputPaths = await this.exporter.export({
        inputPath: videoPath,
        highlights,
        outputPath: this.getOutputPath(config, metadata.title),
        format: config.output.format || 'mp4',
        includeTransitions: false,
      });

      onProgress?.({
        stage: 'generating',
        progress: 1,
        message: `Generated ${outputPaths.length} file(s)`,
      });

      // Create result
      const result: AnalysisResult = {
        sourceInfo: {
          type: config.source.type,
          duration: metadata.duration,
          title: metadata.title,
          author: metadata.author,
        },
        signals: allSignals,
        highlights,
        metadata: {
          analyzedAt: new Date(),
          processingTime: Date.now() - startTime,
          config,
        },
      };

      // Save metadata if requested
      if (config.output.includeMetadata) {
        const metadataPath = this.getOutputPath(config, metadata.title).replace(
          /\.(mp4|webm)$/,
          '.json'
        );
        fs.writeFileSync(metadataPath, JSON.stringify(result, null, 2));
        console.log(`Metadata saved to: ${metadataPath}`);
      }

      onProgress?.({
        stage: 'complete',
        progress: 1,
        message: 'Highlight reel generation complete',
        details: {
          outputPaths,
          highlightCount: highlights.length,
          processingTime: result.metadata.processingTime,
        },
      });

      return result;
    } catch (error) {
      console.error('Error generating highlights:', error);
      throw error;
    }
  }

  /**
   * Validate configuration
   */
  private validateConfig(config: HighlightConfig): void {
    if (!config.source) {
      throw new Error('Source configuration required');
    }

    if (!config.analyzers) {
      throw new Error('Analyzer configuration required');
    }

    // Validate at least one analyzer is enabled
    const enabled = [
      config.analyzers.commentVelocity?.enabled,
      config.analyzers.audioVolume?.enabled,
      config.analyzers.motion?.enabled,
    ];

    if (!enabled.some((e) => e)) {
      throw new Error('At least one analyzer must be enabled');
    }

    // Validate analyzer configs
    for (const analyzer of this.analyzers) {
      const analyzerConfig = this.getAnalyzerConfig(analyzer.type, config);
      if (analyzerConfig.enabled) {
        analyzer.validateConfig(analyzerConfig);
      }
    }
  }

  /**
   * Get analyzer configuration by type
   */
  private getAnalyzerConfig(type: SignalType, config: HighlightConfig): any {
    switch (type) {
      case SignalType.COMMENT_VELOCITY:
        return config.analyzers.commentVelocity || { enabled: false, weight: 0 };
      case SignalType.AUDIO_VOLUME:
        return config.analyzers.audioVolume || { enabled: false, weight: 0 };
      case SignalType.MOTION:
        return config.analyzers.motion || { enabled: false, weight: 0 };
      default:
        return { enabled: false, weight: 0 };
    }
  }

  /**
   * Generate output path
   */
  private getOutputPath(config: HighlightConfig, title?: string): string {
    const outputDir = config.output.directory || './outputs';

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const filename =
      config.output.filename ||
      `highlights_${this.sanitizeFilename(title || 'video')}_${Date.now()}`;

    const ext = config.output.format === 'json' ? '.json' : '.mp4';

    return path.join(outputDir, filename + ext);
  }

  /**
   * Sanitize filename
   */
  private sanitizeFilename(name: string): string {
    return name
      .replace(/[^a-z0-9]/gi, '_')
      .replace(/_+/g, '_')
      .toLowerCase()
      .substring(0, 50);
  }
}
