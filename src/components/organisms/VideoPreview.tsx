import { useRef, useEffect, useCallback, useState } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { useVideoPlayback } from '@/hooks/useVideoPlayback';
import { useAudioPlayback } from '@/hooks/useAudioPlayback';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useTextOverlayStore } from '@/store/textOverlayStore';
import { renderAllTextOverlays } from '@/lib/textRenderer';
import { PlaybackControls } from '@/components/molecules/PlaybackControls';
import { ProgressBar } from '@/components/molecules/ProgressBar';
import { Play, Maximize2 } from 'lucide-react';
import { IconButton } from '@/components/atoms/IconButton';

const formatTimecode = (seconds: number): string => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const frames = Math.floor((seconds % 1) * 30);
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}:${frames.toString().padStart(2, '0')}`;
};

export function VideoPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number>();
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 1280, height: 720 });

  const { 
    clips, 
    playheadPosition, 
    isPlaying,
    togglePlayback,
  } = useEditorStore();

  const { activeVideoElement, getPrimaryVideoClip } = useVideoPlayback();
  const { getOverlaysAtTime } = useTextOverlayStore();
  
  // Initialize audio playback sync
  useAudioPlayback();
  
  // Initialize keyboard shortcuts
  useKeyboardShortcuts();

  // Render frame to canvas
  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const { width, height } = canvasDimensions;

    // Clear canvas
    ctx.fillStyle = '#0a0f14';
    ctx.fillRect(0, 0, width, height);

    const primaryVideo = getPrimaryVideoClip(playheadPosition);

    if (primaryVideo && activeVideoElement && activeVideoElement.readyState >= 2) {
      const video = activeVideoElement;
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

      // Draw letterbox background
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, width, height);
      
      // Draw video frame
      ctx.drawImage(video, drawX, drawY, drawWidth, drawHeight);
    } else if (!primaryVideo) {
      // Empty state - draw placeholder
      const centerX = width / 2;
      const centerY = height / 2;
      const radius = 40;
      
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fill();
      
      ctx.beginPath();
      ctx.moveTo(centerX - 12, centerY - 18);
      ctx.lineTo(centerX - 12, centerY + 18);
      ctx.lineTo(centerX + 18, centerY);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Preview Window', centerX, centerY + 70);
    }

    // Render text overlays on top of video
    const activeOverlays = getOverlaysAtTime(playheadPosition);
    if (activeOverlays.length > 0) {
      renderAllTextOverlays(ctx, activeOverlays, playheadPosition, width, height);
    }
  }, [playheadPosition, canvasDimensions, activeVideoElement, getPrimaryVideoClip, getOverlaysAtTime]);

  // Continuous rendering during playback
  useEffect(() => {
    if (!isPlaying) {
      renderFrame();
      return;
    }

    const tick = () => {
      renderFrame();
      animationFrameRef.current = requestAnimationFrame(tick);
    };

    animationFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, renderFrame]);

  // Re-render on scrub when not playing
  useEffect(() => {
    if (!isPlaying) {
      renderFrame();
    }
  }, [playheadPosition, renderFrame, isPlaying]);

  // Re-render when active video element changes or becomes ready
  useEffect(() => {
    if (!activeVideoElement) {
      renderFrame();
      return;
    }

    const handleCanPlay = () => renderFrame();
    const handleSeeked = () => renderFrame();
    const handleTimeUpdate = () => {
      if (!isPlaying) renderFrame();
    };

    activeVideoElement.addEventListener('canplay', handleCanPlay);
    activeVideoElement.addEventListener('seeked', handleSeeked);
    activeVideoElement.addEventListener('timeupdate', handleTimeUpdate);

    // Initial render
    if (activeVideoElement.readyState >= 2) {
      renderFrame();
    }

    return () => {
      activeVideoElement.removeEventListener('canplay', handleCanPlay);
      activeVideoElement.removeEventListener('seeked', handleSeeked);
      activeVideoElement.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, [activeVideoElement, renderFrame, isPlaying]);

  // Handle canvas resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;

      const rect = entry.contentRect;
      const dpr = window.devicePixelRatio || 1;
      
      // Set canvas size with device pixel ratio for sharp rendering
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
      }
      
      setCanvasDimensions({ width: rect.width, height: rect.height });
    });

    resizeObserver.observe(canvas);
    return () => resizeObserver.disconnect();
  }, []);

  const handleFullscreen = () => {
    containerRef.current?.requestFullscreen();
  };

  const hasVideoClips = clips.some((c) => c.type === 'video');

  return (
    <div ref={containerRef} className="flex-1 bg-gradient-to-b from-background to-background/95 flex flex-col items-center justify-center p-6 min-w-0">
      {/* Preview container with enhanced styling */}
      <div className="relative w-full max-w-4xl aspect-video bg-card rounded-2xl overflow-hidden shadow-2xl border border-border/50 ring-1 ring-white/5">
        <canvas
          ref={canvasRef}
          className="w-full h-full cursor-pointer"
          onClick={togglePlayback}
          style={{ imageRendering: 'auto' }}
        />
        
        {/* Play overlay */}
        {!isPlaying && hasVideoClips && (
          <div 
            className="absolute inset-0 flex items-center justify-center cursor-pointer bg-background/20 transition-opacity hover:bg-background/30"
            onClick={togglePlayback}
          >
            <div className="w-20 h-20 rounded-full bg-background/30 backdrop-blur-sm flex items-center justify-center hover:bg-background/40 transition-all hover:scale-110 shadow-lg">
              <Play className="w-10 h-10 text-foreground/90 ml-1" />
            </div>
          </div>
        )}
        
        {/* Timecode - enhanced */}
        <div className="absolute bottom-5 left-5 px-4 py-2 bg-background/70 backdrop-blur-md rounded-lg font-mono text-xl tracking-wider border border-border/30 shadow-lg">
          {formatTimecode(playheadPosition)}
        </div>
        
        {/* Playing indicator */}
        {isPlaying && (
          <div className="absolute top-5 right-5 flex items-center gap-2 px-3 py-1.5 bg-destructive/90 backdrop-blur-sm rounded-lg text-xs font-semibold text-destructive-foreground shadow-lg">
            <div className="w-2 h-2 rounded-full bg-destructive-foreground animate-pulse" />
            PLAYING
          </div>
        )}
      </div>

      {/* Progress Bar */}
      <ProgressBar className="mt-5" />

      {/* Controls - Enhanced with more spacing and professional look */}
      <div className="flex items-center gap-6 mt-4 px-6 py-4 bg-card/50 backdrop-blur-sm rounded-2xl border border-border/30 shadow-lg">
        <PlaybackControls />
        
        <div className="w-px h-8 bg-border/50" />
        
        <IconButton
          icon={Maximize2}
          onClick={handleFullscreen}
          title="Fullscreen"
        />
      </div>
    </div>
  );
}
