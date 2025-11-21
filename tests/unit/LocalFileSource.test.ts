import { LocalFileSource } from '../../src/sources/LocalFileSource';
import { SourceType } from '../../src/types';
import * as path from 'path';

describe('LocalFileSource', () => {
  let source: LocalFileSource;

  beforeEach(() => {
    source = new LocalFileSource();
  });

  it('should have correct type', () => {
    expect(source.type).toBe(SourceType.LOCAL_FILE);
  });

  it('should throw error if file path not provided', async () => {
    await expect(source.prepare({} as any, '/tmp')).rejects.toThrow(
      'File path required'
    );
  });

  it('should throw error if file does not exist', async () => {
    const config = {
      type: SourceType.LOCAL_FILE,
      filePath: '/nonexistent/file.mp4',
    };

    await expect(source.prepare(config, '/tmp')).rejects.toThrow('File not found');
  });

  it('should return empty comments array', async () => {
    const config = {
      type: SourceType.LOCAL_FILE,
      filePath: 'test.mp4',
    };

    const comments = await source.getComments(config);
    expect(comments).toEqual([]);
  });

  describe('isSupportedFormat', () => {
    it('should return true for supported formats', () => {
      expect(LocalFileSource.isSupportedFormat('video.mp4')).toBe(true);
      expect(LocalFileSource.isSupportedFormat('video.webm')).toBe(true);
      expect(LocalFileSource.isSupportedFormat('video.mkv')).toBe(true);
      expect(LocalFileSource.isSupportedFormat('video.avi')).toBe(true);
    });

    it('should return false for unsupported formats', () => {
      expect(LocalFileSource.isSupportedFormat('document.txt')).toBe(false);
      expect(LocalFileSource.isSupportedFormat('image.jpg')).toBe(false);
      expect(LocalFileSource.isSupportedFormat('audio.mp3')).toBe(false);
    });

    it('should be case insensitive', () => {
      expect(LocalFileSource.isSupportedFormat('video.MP4')).toBe(true);
      expect(LocalFileSource.isSupportedFormat('video.WEBM')).toBe(true);
    });
  });
});
