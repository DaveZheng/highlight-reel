export type SourceType =
  | 'youtube_video'
  | 'youtube_live'
  | 'twitch_stream'
  | 'twitch_vod'
  | 'local_file';

export interface Highlight {
  id: string;
  startTime: number;
  endTime: number;
  duration: number;
  score: number;
  reason: string;
  metadata?: {
    audioScore?: number;
    motionScore?: number;
  };
}

export interface AnalysisSettings {
  audioWeight: number;
  motionWeight: number;
  threshold: number;
  minDuration: number;
  maxDuration: number;
  maxHighlights: number;
}

export interface ProgressInfo {
  stage: string;
  percent: number;
}
