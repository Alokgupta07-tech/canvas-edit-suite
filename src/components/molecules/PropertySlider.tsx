import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Diamond } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface PropertySliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  className?: string;
  // Keyframe support
  hasKeyframes?: boolean;
  hasKeyframeAtPlayhead?: boolean;
  onAddKeyframe?: () => void;
  keyframeDisabled?: boolean;
}

export function PropertySlider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  unit = '%',
  className,
  hasKeyframes = false,
  hasKeyframeAtPlayhead = false,
  onAddKeyframe,
  keyframeDisabled = false,
}: PropertySliderProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {onAddKeyframe && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      "h-5 w-5 p-0",
                      hasKeyframes && "text-primary",
                      hasKeyframeAtPlayhead && "text-primary"
                    )}
                    onClick={onAddKeyframe}
                    disabled={keyframeDisabled}
                  >
                    <Diamond className={cn(
                      "h-2.5 w-2.5",
                      hasKeyframeAtPlayhead && "fill-current"
                    )} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">
                  <p className="text-xs">
                    {hasKeyframeAtPlayhead 
                      ? 'Keyframe at playhead' 
                      : 'Add keyframe at playhead'}
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          <Label className={cn(
            "text-xs text-muted-foreground",
            hasKeyframes && "text-primary"
          )}>{label}</Label>
        </div>
        <span className="text-xs font-mono text-muted-foreground">
          {value}{unit}
        </span>
      </div>
      <Slider
        value={[value]}
        onValueChange={([v]) => onChange(v)}
        min={min}
        max={max}
        step={step}
        className="w-full"
      />
    </div>
  );
}
