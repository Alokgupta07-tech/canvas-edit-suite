import { useRef, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/lib/utils';

interface ProgressBarProps {
  className?: string;
}

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export function ProgressBar({ className }: ProgressBarProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const { playheadPosition, setPlayhead, getTimelineDuration, setIsPlaying } = useEditorStore();
  
  const duration = getTimelineDuration();
  const progress = duration > 0 ? (playheadPosition / duration) * 100 : 0;

  const handleSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!barRef.current) return;
    
    const rect = barRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    const newPosition = percentage * duration;
    
    setPlayhead(newPosition);
  }, [duration, setPlayhead]);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    handleSeek(e);
    setIsPlaying(false);
    
    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!barRef.current) return;
      
      const rect = barRef.current.getBoundingClientRect();
      const x = moveEvent.clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, x / rect.width));
      const newPosition = percentage * duration;
      
      setPlayhead(newPosition);
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [duration, handleSeek, setIsPlaying, setPlayhead]);

  return (
    <div className={cn("w-full max-w-4xl", className)}>
      <div 
        ref={barRef}
        className="group relative h-2 bg-secondary/50 rounded-full cursor-pointer overflow-hidden transition-all hover:h-3"
        onMouseDown={handleMouseDown}
      >
        {/* Background track */}
        <div className="absolute inset-0 bg-secondary/30 rounded-full" />
        
        {/* Progress fill */}
        <div 
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary to-primary/80 rounded-full transition-[width] duration-75"
          style={{ width: `${progress}%` }}
        />
        
        {/* Hover highlight */}
        <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
        
        {/* Scrubber handle */}
        <div 
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 bg-primary rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity ring-2 ring-white/20"
          style={{ left: `${progress}%` }}
        />
      </div>
      
      {/* Time labels */}
      <div className="flex justify-between mt-2 text-xs text-muted-foreground font-mono">
        <span>{formatTime(playheadPosition)}</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  );
}
