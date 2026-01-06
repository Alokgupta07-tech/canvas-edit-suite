import { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import { Film, Music, Diamond } from 'lucide-react';
import type { Clip } from '@/types/editor';
import type { WaveformData } from '@/lib/waveform';
import { WaveformDisplay } from '@/components/editor/WaveformDisplay';
import { useEditorStore } from '@/store/editorStore';
import { useKeyframeStore } from '@/store/keyframeStore';
import { cn } from '@/lib/utils';
import { getSnapPoints, snapToPoints, type SnapPoint } from '@/lib/snapUtils';
import { generateClipThumbnails, type ClipThumbnails } from '@/lib/thumbnailGenerator';

interface VideoClipProps {
  clip: Clip;
  zoom: number;
  isSelected: boolean;
  onClick: () => void;
  onMove: (clipId: string, newPosition: number) => void;
  onTrim: (clipId: string, edge: 'left' | 'right', deltaTime: number) => void;
  onSnapIndicator?: (position: number | null) => void;
}

export function VideoClip({
  clip,
  zoom,
  isSelected,
  onClick,
  onMove,
  onTrim,
  onSnapIndicator,
}: VideoClipProps) {
  const clipRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState<'left' | 'right' | null>(null);
  const [dragStartX, setDragStartX] = useState(0);
  const [initialPosition, setInitialPosition] = useState(0);
  const [activeSnapPoint, setActiveSnapPoint] = useState<SnapPoint | null>(null);
  const [thumbnails, setThumbnails] = useState<ClipThumbnails | null>(null);

  const getMediaFile = useEditorStore((s) => s.getMediaFile);
  const clips = useEditorStore((s) => s.clips);
  const playheadPosition = useEditorStore((s) => s.playheadPosition);
  const keyframeTracks = useKeyframeStore((s) => s.keyframeTracks);
  
  const media = getMediaFile(clip.mediaId);
  const waveform: WaveformData | undefined = media?.waveform;

  // Check if clip has keyframes
  const hasKeyframes = useMemo(() => {
    return keyframeTracks.some((t) => t.clipId === clip.id && t.keyframes.length > 0);
  }, [keyframeTracks, clip.id]);

  // Generate thumbnails for video clips
  useEffect(() => {
    if (clip.type !== 'video' || !media) return;
    
    const thumbnailCount = Math.max(2, Math.min(8, Math.ceil(clip.duration / 2)));
    
    generateClipThumbnails(
      media.url,
      media.id,
      clip.startTime,
      clip.endTime,
      clip.id,
      thumbnailCount
    ).then(setThumbnails);
  }, [clip.id, clip.type, clip.startTime, clip.endTime, clip.duration, media]);

  const width = clip.duration * zoom;
  const left = clip.position * zoom;

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onClick();

      const target = e.target as HTMLElement;
      
      if (target.classList.contains('resize-handle-left')) {
        setIsResizing('left');
      } else if (target.classList.contains('resize-handle-right')) {
        setIsResizing('right');
      } else {
        setIsDragging(true);
        setInitialPosition(clip.position);
      }
      
      setDragStartX(e.clientX);
    },
    [clip.position, onClick]
  );

  useEffect(() => {
    if (!isDragging && !isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - dragStartX;
      const deltaTime = deltaX / zoom;

      if (isDragging) {
        const rawPosition = initialPosition + deltaTime;
        
        // Get snap points excluding current clip
        const snapPoints = getSnapPoints(clips, playheadPosition, clip.id);
        
        // Check for snapping
        const { snappedPosition, snapPoint } = snapToPoints(
          rawPosition,
          clip.duration,
          snapPoints,
          zoom
        );
        
        setActiveSnapPoint(snapPoint);
        onSnapIndicator?.(snapPoint ? snapPoint.position * zoom : null);
        onMove(clip.id, snappedPosition);
      } else if (isResizing) {
        onTrim(clip.id, isResizing, deltaTime);
        setDragStartX(e.clientX);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(null);
      setActiveSnapPoint(null);
      onSnapIndicator?.(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, dragStartX, zoom, clip.id, clip.duration, initialPosition, onMove, onTrim, clips, playheadPosition, onSnapIndicator]);

  const isVideo = clip.type === 'video';

  return (
    <div
      ref={clipRef}
      className={cn(
        'clip absolute top-1.5 bottom-1.5 rounded-md cursor-move select-none overflow-hidden transition-shadow',
        isVideo
          ? isSelected
            ? 'ring-2 ring-primary shadow-lg shadow-primary/30'
            : 'hover:ring-1 hover:ring-primary/50'
          : isSelected
            ? 'bg-emerald-500/90 ring-2 ring-emerald-400 shadow-lg shadow-emerald-500/30'
            : 'bg-emerald-600/70 hover:bg-emerald-600/80',
        activeSnapPoint && 'ring-2 ring-yellow-400',
        isVideo && !thumbnails && 'bg-primary/70'
      )}
      style={{
        left,
        width: Math.max(width, 24),
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Video thumbnails background */}
      {isVideo && thumbnails && thumbnails.thumbnails.length > 0 && (
        <div className="absolute inset-0 flex overflow-hidden">
          {thumbnails.thumbnails.map((thumb, i) => (
            <div
              key={i}
              className="h-full flex-shrink-0"
              style={{
                width: `${100 / thumbnails.thumbnails.length}%`,
                backgroundImage: `url(${thumb})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            />
          ))}
          {/* Gradient overlay for better text visibility */}
          <div className="absolute inset-0 bg-gradient-to-r from-background/40 via-transparent to-background/40" />
          <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-background/60 to-transparent" />
        </div>
      )}

      {/* Left resize handle */}
      <div className="resize-handle-left absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize bg-background/20 hover:bg-background/40 rounded-l-md z-10" />
      
      {/* Waveform for audio clips */}
      {!isVideo && waveform && waveform.peaks.length > 0 && (
        <WaveformDisplay
          peaks={waveform.peaks}
          startTime={clip.startTime}
          endTime={clip.endTime}
          duration={media?.duration || clip.duration}
          width={Math.max(width, 24)}
          height={44}
          isSelected={isSelected}
        />
      )}
      
      {/* Content */}
      <div className="h-full flex items-center px-2.5 overflow-hidden pointer-events-none relative z-[1]">
        {isVideo ? (
          <Film className="w-3.5 h-3.5 mr-1.5 flex-shrink-0 opacity-90 text-primary-foreground drop-shadow-md" />
        ) : (
          <Music className="w-3.5 h-3.5 mr-1.5 flex-shrink-0 opacity-80 text-primary-foreground" />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium truncate text-primary-foreground drop-shadow-md">
            {clip.name.replace(/\.[^/.]+$/, '')}
          </p>
        </div>
        {/* Keyframe indicator */}
        {hasKeyframes && (
          <Diamond className="w-3 h-3 flex-shrink-0 text-primary-foreground fill-current opacity-80 drop-shadow-md" />
        )}
      </div>
      
      {/* Right resize handle */}
      <div className="resize-handle-right absolute right-0 top-0 bottom-0 w-1.5 cursor-ew-resize bg-background/20 hover:bg-background/40 rounded-r-md z-10" />
    </div>
  );
}
