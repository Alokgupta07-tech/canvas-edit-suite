import { useCallback, useMemo, useRef, useState } from 'react';
import { Diamond, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useKeyframeStore } from '@/store/keyframeStore';
import { useEditorStore } from '@/store/editorStore';
import type { Keyframe } from '@/types/keyframes';
import type { AnimatableProperty } from '@/types/keyframes';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { formatKeyframeTime } from '@/lib/keyframeUtils';

interface KeyframeEditorProps {
  clipId: string;
  property: AnimatableProperty;
  currentValue: number;
  clipDuration: number;
  clipPosition: number;
}

export function KeyframeEditor({
  clipId,
  property,
  currentValue,
  clipDuration,
  clipPosition,
}: KeyframeEditorProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState<string | null>(null);
  
  const { 
    getKeyframesForProperty, 
    addKeyframe, 
    updateKeyframe, 
    deleteKeyframe,
    selectedKeyframeId,
    selectKeyframe,
    keyframeTracks,
  } = useKeyframeStore();
  
  const playheadPosition = useEditorStore((s) => s.playheadPosition);
  
  const track = keyframeTracks.find(
    (t) => t.clipId === clipId && t.property === property
  );
  const keyframes = track?.keyframes || [];
  
  // Calculate relative playhead position within clip
  const relativePlayhead = playheadPosition - clipPosition;
  const isPlayheadInClip = relativePlayhead >= 0 && relativePlayhead <= clipDuration;
  
  const handleAddKeyframe = useCallback(() => {
    if (!isPlayheadInClip) return;
    addKeyframe(clipId, property, relativePlayhead, currentValue);
  }, [clipId, property, relativePlayhead, currentValue, isPlayheadInClip, addKeyframe]);
  
  const handleKeyframeClick = useCallback((e: React.MouseEvent, keyframe: Keyframe) => {
    e.stopPropagation();
    selectKeyframe(keyframe.id);
  }, [selectKeyframe]);
  
  const handleKeyframeDragStart = useCallback((e: React.MouseEvent, keyframeId: string) => {
    e.stopPropagation();
    setIsDragging(keyframeId);
  }, []);
  
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || !trackRef.current || !track) return;
    
    const rect = trackRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const newTime = Math.max(0, Math.min(clipDuration, (x / rect.width) * clipDuration));
    
    updateKeyframe(track.id, isDragging, { time: newTime });
  }, [isDragging, clipDuration, track, updateKeyframe]);
  
  const handleMouseUp = useCallback(() => {
    setIsDragging(null);
  }, []);
  
  const handleDeleteKeyframe = useCallback((keyframeId: string) => {
    if (track) {
      deleteKeyframe(track.id, keyframeId);
    }
  }, [track, deleteKeyframe]);
  
  const hasKeyframeAtPlayhead = useMemo(() => {
    return keyframes.some((k) => Math.abs(k.time - relativePlayhead) < 0.05);
  }, [keyframes, relativePlayhead]);

  return (
    <div className="flex items-center gap-2 mt-1">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "h-6 w-6 p-0",
                hasKeyframeAtPlayhead && "text-primary"
              )}
              onClick={handleAddKeyframe}
              disabled={!isPlayheadInClip}
            >
              <Diamond className={cn(
                "h-3 w-3",
                hasKeyframeAtPlayhead && "fill-current"
              )} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p className="text-xs">Add keyframe at playhead</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      
      {/* Keyframe track */}
      <div
        ref={trackRef}
        className="flex-1 h-4 bg-muted/50 rounded relative cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* Playhead indicator */}
        {isPlayheadInClip && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-destructive z-10"
            style={{ left: `${(relativePlayhead / clipDuration) * 100}%` }}
          />
        )}
        
        {/* Keyframe diamonds */}
        {keyframes.map((keyframe) => (
          <TooltipProvider key={keyframe.id}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  className={cn(
                    "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rotate-45 border transition-all",
                    selectedKeyframeId === keyframe.id
                      ? "bg-primary border-primary-foreground scale-125"
                      : "bg-muted-foreground border-background hover:bg-primary hover:scale-110",
                    isDragging === keyframe.id && "scale-125"
                  )}
                  style={{ left: `${(keyframe.time / clipDuration) * 100}%` }}
                  onClick={(e) => handleKeyframeClick(e, keyframe)}
                  onMouseDown={(e) => handleKeyframeDragStart(e, keyframe.id)}
                />
              </TooltipTrigger>
              <TooltipContent side="top" className="flex items-center gap-2">
                <span className="text-xs">
                  {formatKeyframeTime(keyframe.time)} • {keyframe.value.toFixed(1)}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 text-destructive hover:text-destructive"
                  onClick={() => handleDeleteKeyframe(keyframe.id)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ))}
      </div>
      
      {/* Keyframe count */}
      {keyframes.length > 0 && (
        <span className="text-[10px] text-muted-foreground w-4 text-center">
          {keyframes.length}
        </span>
      )}
    </div>
  );
}
