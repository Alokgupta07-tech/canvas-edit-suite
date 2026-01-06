import { useRef, useCallback, useEffect, useState, useMemo } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { TimelineTrack, TrackLabel } from '@/components/molecules/TimelineTrack';
import { Layers } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import type { Clip } from '@/types/editor';

// Playhead component
function Playhead({ position, zoom, height, onMouseDown }: {
  position: number;
  zoom: number;
  height: number;
  onMouseDown: () => void;
}) {
  const x = position * zoom;

  return (
    <div
      className="absolute top-0 z-20 cursor-ew-resize"
      style={{ left: x - 6, height }}
      onMouseDown={onMouseDown}
    >
      <div className="w-3 h-4 bg-destructive rounded-b relative left-[3px]">
        <div className="absolute left-1/2 -translate-x-1/2 top-1 w-1 h-1 rounded-full bg-destructive-foreground" />
      </div>
      <div 
        className="w-0.5 absolute left-[5px] bg-destructive"
        style={{ height: height - 16, boxShadow: '0 0 8px hsl(0 72% 50% / 0.6)' }}
      />
    </div>
  );
}

// Timeline Ruler
function TimelineRuler({ width, zoom, scrollX, currentTime }: {
  width: number;
  zoom: number;
  scrollX: number;
  currentTime: number;
}) {
  const markers = useMemo(() => {
    const result: { time: number; x: number; isMajor: boolean }[] = [];
    
    let interval = 1;
    if (zoom < 20) interval = 10;
    else if (zoom < 40) interval = 5;
    else if (zoom < 80) interval = 2;
    else if (zoom > 100) interval = 0.5;
    
    const majorInterval = interval * 5;
    const duration = width / zoom;
    
    for (let t = 0; t <= duration; t += interval) {
      result.push({
        time: t,
        x: t * zoom,
        isMajor: t % majorInterval === 0,
      });
    }
    
    return result;
  }, [width, zoom]);

  return (
    <div className="h-7 bg-secondary/30 border-b border-border flex">
      <div className="w-16 flex-shrink-0 border-r border-border flex items-center justify-center">
        <span className="text-[10px] text-muted-foreground">⏱</span>
      </div>
      
      <div className="flex-1 overflow-hidden relative">
        <svg
          width={width}
          height={28}
          className="absolute top-0 left-0"
          style={{ transform: `translateX(-${scrollX}px)` }}
        >
          {markers.map(({ time, x, isMajor }) => (
            <g key={time}>
              <line
                x1={x}
                y1={isMajor ? 10 : 18}
                x2={x}
                y2={28}
                stroke="hsl(var(--border))"
                strokeWidth={isMajor ? 1 : 0.5}
              />
              {isMajor && (
                <text
                  x={x + 4}
                  y={16}
                  fill="hsl(var(--muted-foreground))"
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                >
                  {Math.floor(time)}s
                </text>
              )}
            </g>
          ))}
          
          <line
            x1={currentTime * zoom}
            y1={0}
            x2={currentTime * zoom}
            y2={28}
            stroke="hsl(var(--destructive))"
            strokeWidth={2}
          />
        </svg>
      </div>
    </div>
  );
}

export function TimelinePanel() {
  const tracksRef = useRef<HTMLDivElement>(null);
  const [isDraggingPlayhead, setIsDraggingPlayhead] = useState(false);
  const [scrollX, setScrollX] = useState(0);
  const [snapIndicatorX, setSnapIndicatorX] = useState<number | null>(null);

  const {
    tracks,
    clips,
    zoomLevel,
    playheadPosition,
    selectedClipId,
    setPlayhead,
    selectClip,
    addClip,
    deleteClip,
    getTimelineDuration,
    getMediaFile,
  } = useEditorStore();

  const timelineDuration = getTimelineDuration();
  const timelineWidth = timelineDuration * zoomLevel;

  // Sort tracks: video first, then audio
  const sortedTracks = useMemo(() => 
    [...tracks].sort((a, b) => {
      if (a.type === b.type) return a.index - b.index;
      return a.type === 'video' ? -1 : 1;
    }), [tracks]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent, trackIndex: number) => {
      e.preventDefault();
      
      try {
        const data = JSON.parse(e.dataTransfer.getData('application/json'));
        if (data.type === 'media') {
          const rect = tracksRef.current?.getBoundingClientRect();
          if (rect) {
            const x = e.clientX - rect.left + scrollX;
            const position = Math.max(0, x / zoomLevel);
            
            const media = getMediaFile(data.mediaId);
            if (media) {
              const newClip: Clip = {
                id: uuidv4(),
                mediaId: data.mediaId,
                trackIndex,
                type: media.type,
                name: media.name,
                startTime: 0,
                endTime: media.duration,
                position,
                duration: media.duration,
              };
              addClip(newClip);
            }
          }
        }
      } catch (err) {
        console.error('Failed to parse drop data:', err);
      }
    },
    [zoomLevel, scrollX, addClip, getMediaFile]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleTimelineClick = useCallback(
    (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest('.clip')) return;
      
      const rect = tracksRef.current?.getBoundingClientRect();
      if (rect) {
        const x = e.clientX - rect.left + scrollX;
        const time = Math.max(0, x / zoomLevel);
        setPlayhead(time);
        selectClip(null);
      }
    },
    [zoomLevel, scrollX, setPlayhead, selectClip]
  );

  const handlePlayheadDrag = useCallback(
    (e: MouseEvent) => {
      const rect = tracksRef.current?.getBoundingClientRect();
      if (rect) {
        const x = e.clientX - rect.left + scrollX;
        const time = Math.max(0, x / zoomLevel);
        setPlayhead(time);
      }
    },
    [zoomLevel, scrollX, setPlayhead]
  );

  useEffect(() => {
    if (!isDraggingPlayhead) return;

    const handleMouseMove = (e: MouseEvent) => handlePlayheadDrag(e);
    const handleMouseUp = () => setIsDraggingPlayhead(false);

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingPlayhead, handlePlayheadDrag]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        useEditorStore.getState().togglePlayback();
      }
      if ((e.code === 'Delete' || e.code === 'Backspace') && selectedClipId) {
        deleteClip(selectedClipId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedClipId, deleteClip]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.shiftKey) {
      e.preventDefault();
      setScrollX((prev) => Math.max(0, prev + e.deltaY));
    }
  }, []);

  const getTrackLabel = (track: typeof tracks[0], index: number) => {
    const typeIndex = sortedTracks.filter((t, i) => i <= index && t.type === track.type).length;
    return track.type === 'video' ? `V${typeIndex}` : `A${typeIndex}`;
  };

  return (
    <div className="h-64 bg-card border-t border-border flex flex-col">
      {/* Header */}
      <div className="h-8 border-b border-border flex items-center px-3 bg-secondary/30">
        <Layers className="w-4 h-4 text-muted-foreground mr-2" />
        <span className="text-xs font-medium text-muted-foreground">Timeline</span>
      </div>

      {/* Ruler */}
      <TimelineRuler
        width={timelineWidth}
        zoom={zoomLevel}
        scrollX={scrollX}
        currentTime={playheadPosition}
      />

      {/* Tracks area */}
      <div className="flex-1 flex overflow-hidden" onWheel={handleWheel}>
        {/* Track labels */}
        <div className="w-16 flex-shrink-0 bg-secondary/20 border-r border-border">
          {sortedTracks.map((track, index) => (
            <TrackLabel
              key={track.id}
              track={track}
              label={getTrackLabel(track, index)}
            />
          ))}
        </div>

        {/* Tracks content */}
        <div className="flex-1 overflow-x-auto scrollbar-thin">
          <div
            ref={tracksRef}
            className="relative"
            style={{ width: timelineWidth, minWidth: '100%' }}
            onClick={handleTimelineClick}
          >
            {sortedTracks.map((track) => (
              <TimelineTrack
                key={track.id}
                track={track}
                clips={clips.filter((c) => c.trackIndex === track.index)}
                zoom={zoomLevel}
                selectedClipId={selectedClipId}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onSnapIndicator={setSnapIndicatorX}
              />
            ))}

            {/* Snap indicator line */}
            {snapIndicatorX !== null && (
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-yellow-400 z-30 pointer-events-none"
                style={{ 
                  left: snapIndicatorX, 
                  boxShadow: '0 0 8px hsl(48 96% 53% / 0.8)' 
                }}
              />
            )}

            <Playhead
              position={playheadPosition}
              zoom={zoomLevel}
              height={sortedTracks.length * 56}
              onMouseDown={() => setIsDraggingPlayhead(true)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
