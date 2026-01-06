import { useRef, useState, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { useTransitionStore } from '@/store/transitionStore';
import { useTextOverlayStore } from '@/store/textOverlayStore';
import { renderTransition, getTransitionProgress } from '@/lib/transitions';
import { renderAllTextOverlays } from '@/lib/textRenderer';
import type { Clip } from '@/types/editor';

interface ExportOptions {
  width: number;
  height: number;
  fps: number;
  quality: number; // 0-1
  format: 'webm' | 'mp4';
}

interface ExportProgress {
  status: 'idle' | 'preparing' | 'rendering' | 'encoding' | 'complete' | 'error';
  progress: number; // 0-100
  message: string;
}

export function useVideoExport() {
  const [exportProgress, setExportProgress] = useState<ExportProgress>({
    status: 'idle',
    progress: 0,
    message: '',
  });
  
  const abortRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const {
    clips,
    getMediaFile,
    getTimelineDuration,
    projectName,
  } = useEditorStore();

  const { transitions, getTransitionBetweenClips } = useTransitionStore();
  const { overlays, getOverlaysAtTime } = useTextOverlayStore();

  // Find adjacent clips for transitions
  const findAdjacentClips = useCallback((clipId: string, trackIndex: number): { prev: Clip | null; next: Clip | null } => {
    const trackClips = clips
      .filter((c) => c.trackIndex === trackIndex && c.type === 'video')
      .sort((a, b) => a.position - b.position);
    
    const currentIndex = trackClips.findIndex((c) => c.id === clipId);
    
    return {
      prev: currentIndex > 0 ? trackClips[currentIndex - 1] : null,
      next: currentIndex < trackClips.length - 1 ? trackClips[currentIndex + 1] : null,
    };
  }, [clips]);

  // Get video frame at specific time
  const getVideoFrameAtTime = useCallback(async (
    video: HTMLVideoElement,
    time: number
  ): Promise<void> => {
    return new Promise((resolve) => {
      if (Math.abs(video.currentTime - time) < 0.05) {
        resolve();
        return;
      }
      
      const handleSeeked = () => {
        video.removeEventListener('seeked', handleSeeked);
        resolve();
      };
      
      video.addEventListener('seeked', handleSeeked);
      video.currentTime = time;
    });
  }, []);

  // Render a single frame
  const renderFrame = useCallback(async (
    ctx: CanvasRenderingContext2D,
    time: number,
    width: number,
    height: number,
    videoElements: Map<string, HTMLVideoElement>
  ): Promise<void> => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);

    // Find active video clips at this time
    const activeVideoClips = clips
      .filter((c) => {
        if (c.type !== 'video') return false;
        const clipEnd = c.position + c.duration;
        return time >= c.position && time < clipEnd;
      })
      .sort((a, b) => a.trackIndex - b.trackIndex);

    if (activeVideoClips.length === 0) return;

    const clip = activeVideoClips[0];
    const video = videoElements.get(clip.id);
    if (!video) return;

    const relativeTime = time - clip.position;
    const mediaTime = clip.startTime + relativeTime;
    
    await getVideoFrameAtTime(video, mediaTime);

    // Check for transitions
    const { prev, next } = findAdjacentClips(clip.id, clip.trackIndex);
    
    // Check if we're in a transition zone
    let inTransition = false;
    
    if (prev) {
      const transition = getTransitionBetweenClips(prev.id, clip.id);
      if (transition && transition.duration > 0) {
        const transitionStart = clip.position;
        const transitionEnd = clip.position + transition.duration;
        
        if (time >= transitionStart && time < transitionEnd) {
          inTransition = true;
          const progress = getTransitionProgress(time, transitionStart, transition.duration);
          const prevVideo = videoElements.get(prev.id);
          
          if (prevVideo) {
            const prevRelativeTime = time - prev.position;
            const prevMediaTime = prev.startTime + prevRelativeTime;
            await getVideoFrameAtTime(prevVideo, prevMediaTime);
          }
          
          renderTransition(ctx, transition.type, progress, prevVideo || null, video, width, height);
          return;
        }
      }
    }

    if (!inTransition) {
      // Draw video maintaining aspect ratio
      const videoAspect = video.videoWidth / video.videoHeight;
      const canvasAspect = width / height;

      let drawWidth, drawHeight, drawX, drawY;

      if (videoAspect > canvasAspect) {
        drawWidth = width;
        drawHeight = width / videoAspect;
        drawX = 0;
        drawY = (height - drawHeight) / 2;
      } else {
        drawHeight = height;
        drawWidth = height * videoAspect;
        drawX = (width - drawWidth) / 2;
        drawY = 0;
      }

      ctx.drawImage(video, drawX, drawY, drawWidth, drawHeight);
    }

    // Render text overlays
    const activeOverlays = getOverlaysAtTime(time);
    if (activeOverlays.length > 0) {
      renderAllTextOverlays(ctx, activeOverlays, time, width, height);
    }
  }, [clips, findAdjacentClips, getTransitionBetweenClips, getVideoFrameAtTime, getOverlaysAtTime]);

  // Main export function
  const exportVideo = useCallback(async (options: ExportOptions = {
    width: 1920,
    height: 1080,
    fps: 30,
    quality: 0.9,
    format: 'webm',
  }) => {
    abortRef.current = false;
    
    const { width, height, fps, quality, format } = options;
    const duration = getTimelineDuration();
    const totalFrames = Math.ceil(duration * fps);
    
    setExportProgress({
      status: 'preparing',
      progress: 0,
      message: 'Preparing video elements...',
    });

    try {
      // Create canvas for rendering
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;

      // Preload all video clips
      const videoElements = new Map<string, HTMLVideoElement>();
      const videoClips = clips.filter((c) => c.type === 'video');
      
      for (const clip of videoClips) {
        const media = getMediaFile(clip.mediaId);
        if (media) {
          const video = document.createElement('video');
          video.src = media.url;
          video.preload = 'auto';
          video.muted = true;
          
          await new Promise<void>((resolve) => {
            video.onloadeddata = () => resolve();
            video.onerror = () => resolve();
            video.load();
          });
          
          videoElements.set(clip.id, video);
        }
      }

      setExportProgress({
        status: 'rendering',
        progress: 5,
        message: 'Setting up recording...',
      });

      // Set up MediaRecorder
      const stream = canvas.captureStream(fps);
      const mimeType = format === 'webm' ? 'video/webm;codecs=vp9' : 'video/mp4';
      
      // Check for supported mime types
      let actualMimeType = mimeType;
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        actualMimeType = 'video/webm';
        if (!MediaRecorder.isTypeSupported(actualMimeType)) {
          actualMimeType = 'video/webm;codecs=vp8';
        }
      }

      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream, {
        mimeType: actualMimeType,
        videoBitsPerSecond: Math.floor(5000000 * quality),
      });
      
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      const recordingComplete = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: actualMimeType });
          resolve(blob);
        };
      });

      recorder.start(100); // Collect data every 100ms

      // Render frames
      const frameInterval = 1 / fps;
      
      for (let frame = 0; frame < totalFrames; frame++) {
        if (abortRef.current) {
          recorder.stop();
          throw new Error('Export cancelled');
        }

        const time = frame * frameInterval;
        
        await renderFrame(ctx, time, width, height, videoElements);
        
        // Small delay to allow MediaRecorder to capture frame
        await new Promise((r) => setTimeout(r, 10));
        
        const progress = Math.floor(5 + (frame / totalFrames) * 85);
        setExportProgress({
          status: 'rendering',
          progress,
          message: `Rendering frame ${frame + 1} of ${totalFrames}...`,
        });
      }

      setExportProgress({
        status: 'encoding',
        progress: 90,
        message: 'Encoding video...',
      });

      recorder.stop();
      const blob = await recordingComplete;

      // Cleanup video elements
      videoElements.forEach((video) => {
        video.pause();
        video.src = '';
      });

      // Download the file
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectName || 'export'}.${format === 'webm' ? 'webm' : 'webm'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportProgress({
        status: 'complete',
        progress: 100,
        message: 'Export complete!',
      });

    } catch (error) {
      console.error('Export error:', error);
      setExportProgress({
        status: 'error',
        progress: 0,
        message: error instanceof Error ? error.message : 'Export failed',
      });
    }
  }, [clips, getMediaFile, getTimelineDuration, projectName, renderFrame]);

  const cancelExport = useCallback(() => {
    abortRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  return {
    exportVideo,
    cancelExport,
    exportProgress,
  };
}
