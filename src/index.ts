/**
 * Highlight Reel Generator
 * Main entry point for programmatic usage
 */

export * from './types';
export * from './analyzers';
export * from './sources';
export * from './services';

// Re-export main class for convenience
export { HighlightReelGenerator } from './services/HighlightReelGenerator';
