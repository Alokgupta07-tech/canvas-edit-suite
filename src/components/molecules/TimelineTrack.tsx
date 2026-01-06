import { useMemo } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { VideoClip } from '@/components/molecules/VideoClip';
import { TransitionMarker } from '@/components/molecules/TransitionMarker';
import { Film, Music } from 'lucide-react';
import type { Track, Clip } from '@/types/editor';
import { cn } from '@/lib/utils';

interface TimelineTrackProps {
  track: Track;
  clips: Clip[];
  zoom: number;
  selectedClipId: string | null;
  onDrop: (e: React.DragEvent, trackIndex: number) => void;
  onDragOver: (e: React.DragEvent) => void;
  onSnapIndicator?: (position: number | null) => void;
}

export function TimelineTrack({
  track,
  clips,
  zoom,
  selectedClipId,
  onDrop,
  onDragOver,
  onSnapIndicator,
}: TimelineTrackProps) {
  const { selectClip, moveClip, trimClip } = useEditorStore();

  const handleClipClick = (clipId: string) => {
    selectClip(clipId);
  };

  const handleClipMove = (clipId: string, newPosition: number) => {
    moveClip(clipId, Math.max(0, newPosition), track.index);
  };

  const handleClipTrim = (clipId: string, edge: 'left' | 'right', deltaTime: number) => {
    trimClip(clipId, edge, deltaTime);
  };

  const isVideo = track.type === 'video';

  // Find adjacent clip pairs for transitions (only for video tracks)
  const adjacentPairs = useMemo(() => {
    if (!isVideo) return [];
    
    const sortedClips = [...clips].sort((a, b) => a.position - b.position);
    const pairs: { clipA: Clip; clipB: Clip; position: number }[] = [];
    
    for (let i = 0; i < sortedClips.length - 1; i++) {
      const clipA = sortedClips[i];
      const clipB = sortedClips[i + 1];
      
      const clipAEnd = clipA.position + clipA.duration;
      const gap = clipB.position - clipAEnd;
      
      // Show transition marker if clips are adjacent (gap < 0.5s) or overlapping
      if (gap < 0.5) {
        const position = (clipAEnd + clipB.position) / 2 * zoom;
        pairs.push({ clipA, clipB, position });
      }
    }
    
    return pairs;
  }, [clips, isVideo, zoom]);

  return (
    <div
      className={cn(
        'h-14 border-b border-border/50 relative transition-colors',
        isVideo
          ? 'bg-secondary/20 hover:bg-secondary/30'
          : 'bg-emerald-950/10 hover:bg-emerald-950/20'
      )}
      onDrop={(e) => onDrop(e, track.index)}
      onDragOver={onDragOver}
    >
      {clips.map((clip) => (
        <VideoClip
          key={clip.id}
          clip={clip}
          zoom={zoom}
          isSelected={selectedClipId === clip.id}
          onClick={() => handleClipClick(clip.id)}
          onMove={handleClipMove}
          onTrim={handleClipTrim}
          onSnapIndicator={onSnapIndicator}
        />
      ))}
      
      {/* Transition markers between adjacent clips */}
      {adjacentPairs.map(({ clipA, clipB, position }) => (
        <TransitionMarker
          key={`${clipA.id}-${clipB.id}`}
          clipAId={clipA.id}
          clipBId={clipB.id}
          position={position}
        />
      ))}
    </div>
  );
}

// Track Label Component
interface TrackLabelProps {
  track: Track;
  label: string;
}

export function TrackLabel({ track, label }: TrackLabelProps) {
  const isVideo = track.type === 'video';
  
  return (
    <div className="h-14 px-2 flex items-center gap-2 border-b border-border/50">
      {isVideo ? (
        <Film className="w-3.5 h-3.5 text-primary" />
      ) : (
        <Music className="w-3.5 h-3.5 text-emerald-400" />
      )}
      <span className="text-xs font-medium">{label}</span>
    </div>
  );
}
