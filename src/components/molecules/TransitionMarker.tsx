import { useState } from 'react';
import { cn } from '@/lib/utils';
import { TRANSITION_PRESETS, type TransitionType } from '@/lib/transitions';
import { useTransitionStore } from '@/store/transitionStore';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Sparkles } from 'lucide-react';

interface TransitionMarkerProps {
  clipAId: string;
  clipBId: string;
  position: number; // X position in pixels
}

export function TransitionMarker({ clipAId, clipBId, position }: TransitionMarkerProps) {
  const { getTransitionBetweenClips, addTransition, updateTransition } = useTransitionStore();
  const [open, setOpen] = useState(false);
  
  const existingTransition = getTransitionBetweenClips(clipAId, clipBId);
  const hasTransition = !!existingTransition && existingTransition.type !== 'none';
  
  const handleSelectTransition = (type: TransitionType, duration: number) => {
    addTransition(clipAId, clipBId, type, duration);
  };
  
  const handleDurationChange = (duration: number) => {
    if (existingTransition) {
      updateTransition(existingTransition.id, { duration });
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20",
            "w-5 h-5 rounded-full flex items-center justify-center",
            "transition-all hover:scale-125 focus:outline-none",
            hasTransition
              ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
              : "bg-muted-foreground/30 hover:bg-muted-foreground/50 text-muted-foreground"
          )}
          style={{ left: position }}
        >
          <Sparkles className="w-3 h-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" side="top" align="center">
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Transition</h4>
          
          {/* Transition type grid */}
          <div className="grid grid-cols-4 gap-1">
            {TRANSITION_PRESETS.map((preset) => (
              <button
                key={preset.type}
                onClick={() => handleSelectTransition(preset.type, preset.defaultDuration)}
                className={cn(
                  "h-10 rounded flex flex-col items-center justify-center text-xs transition-colors",
                  existingTransition?.type === preset.type
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary hover:bg-secondary/80"
                )}
                title={preset.name}
              >
                <span className="text-base">{preset.icon}</span>
              </button>
            ))}
          </div>
          
          {/* Duration slider (only show if transition selected) */}
          {hasTransition && (
            <div className="space-y-2 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Duration</span>
                <span className="text-xs font-mono">{existingTransition.duration.toFixed(1)}s</span>
              </div>
              <Slider
                value={[existingTransition.duration * 10]}
                onValueChange={([v]) => handleDurationChange(v / 10)}
                min={1}
                max={20}
                step={1}
              />
            </div>
          )}
          
          {/* Selected transition name */}
          <div className="text-center text-xs text-muted-foreground">
            {existingTransition
              ? TRANSITION_PRESETS.find((p) => p.type === existingTransition.type)?.name || 'None'
              : 'No transition'}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
