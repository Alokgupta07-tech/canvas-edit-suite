import { useRef, useCallback, useEffect, useState } from 'react';
import { useEditorStore } from '@/store/editorStore';
import type { Clip, MediaFile } from '@/types/editor';

interface VideoElement {
  element: HTMLVideoElement;
  clipId: string;
  mediaId: string;
}

interface ActiveMedia {
  clip: Clip;
  media: MediaFile;
  relativeTime: number;
}

export function useVideoPlayback() {
  const videoPoolRef = useRef<Map<string, VideoElement>>(new Map());
  const audioContextRef = useRef<AudioContext | null>(null);
  const animationFrameRef = useRef<number>();
  const lastUpdateRef = useRef<number>(0);
  const [activeVideoElement, setActiveVideoElement] = useState<HTMLVideoElement | null>(null);

  const {
    clips,
    playheadPosition,
    isPlaying,
    getMediaFile,
    setPlayhead,
    setIsPlaying,
    getTimelineDuration,
  } = useEditorStore();

  // Get or create video element for a clip
  const getVideoElement = useCallback((clipId: string, mediaId: string, url: string): HTMLVideoElement => {
    const pool = videoPoolRef.current;
    
    // Check if we have this clip's video
    if (pool.has(clipId)) {
      return pool.get(clipId)!.element;
    }
    
    // Create new video element
    const video = document.createElement('video');
    video.preload = 'auto';
    video.playsInline = true;
    video.src = url;
    video.load();
    
    pool.set(clipId, { element: video, clipId, mediaId });
    return video;
  }, []);

  // Find all active clips at current time
  const getActiveMedia = useCallback((time: number): ActiveMedia[] => {
    const active: ActiveMedia[] = [];
    
    for (const clip of clips) {
      const clipEnd = clip.position + clip.duration;
      if (time >= clip.position && time < clipEnd) {
        const media = getMediaFile(clip.mediaId);
        if (media) {
          const relativeTime = time - clip.position;
          active.push({ clip, media, relativeTime });
        }
      }
    }
    
    return active;
  }, [clips, getMediaFile]);

  // Get the primary (topmost) video clip at current time
  const getPrimaryVideoClip = useCallback((time: number): ActiveMedia | null => {
    const activeMedia = getActiveMedia(time);
    // Find topmost video clip (lowest track index = higher layer)
    const videoClips = activeMedia
      .filter((m) => m.media.type === 'video')
      .sort((a, b) => a.clip.trackIndex - b.clip.trackIndex);
    
    return videoClips[0] || null;
  }, [getActiveMedia]);

  // Sync video element to timeline position
  const syncVideo = useCallback((video: HTMLVideoElement, clip: Clip, relativeTime: number, shouldPlay: boolean) => {
    const mediaTime = clip.startTime + relativeTime;
    
    // Only seek if difference is significant (avoid micro-stutters)
    if (Math.abs(video.currentTime - mediaTime) > 0.1) {
      video.currentTime = mediaTime;
    }
    
    // Handle play state
    if (shouldPlay && video.paused) {
      video.play().catch(() => {
        // Autoplay blocked - continue silently
      });
    } else if (!shouldPlay && !video.paused) {
      video.pause();
    }
  }, []);

  // Main playback loop
  useEffect(() => {
    if (!isPlaying) {
      // Pause all videos
      videoPoolRef.current.forEach(({ element }) => {
        if (!element.paused) element.pause();
      });
      
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    const timelineDuration = getTimelineDuration();
    let lastTime = performance.now();

    const tick = (now: number) => {
      const delta = (now - lastTime) / 1000;
      lastTime = now;

      const currentPosition = useEditorStore.getState().playheadPosition;
      const newTime = currentPosition + delta;

      if (newTime >= timelineDuration) {
        setIsPlaying(false);
        setPlayhead(0);
        return;
      }

      setPlayhead(newTime);
      lastUpdateRef.current = newTime;

      animationFrameRef.current = requestAnimationFrame(tick);
    };

    animationFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, getTimelineDuration, setPlayhead, setIsPlaying]);

  // Sync videos with playhead
  useEffect(() => {
    const primaryVideo = getPrimaryVideoClip(playheadPosition);
    
    if (primaryVideo) {
      const { clip, media, relativeTime } = primaryVideo;
      const video = getVideoElement(clip.id, media.id, media.url);
      
      syncVideo(video, clip, relativeTime, isPlaying);
      setActiveVideoElement(video);
    } else {
      setActiveVideoElement(null);
      // Pause all videos when no active clip
      videoPoolRef.current.forEach(({ element }) => {
        if (!element.paused) element.pause();
      });
    }
    
    // Pause videos for clips not at playhead
    videoPoolRef.current.forEach(({ element, clipId }) => {
      const clip = clips.find((c) => c.id === clipId);
      if (clip) {
        const clipEnd = clip.position + clip.duration;
        const isActive = playheadPosition >= clip.position && playheadPosition < clipEnd;
        if (!isActive && !element.paused) {
          element.pause();
        }
      }
    });
  }, [playheadPosition, clips, isPlaying, getPrimaryVideoClip, getVideoElement, syncVideo]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      videoPoolRef.current.forEach(({ element }) => {
        element.pause();
        element.src = '';
        element.load();
      });
      videoPoolRef.current.clear();
      
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  return {
    activeVideoElement,
    getActiveMedia,
    getPrimaryVideoClip,
  };
}
