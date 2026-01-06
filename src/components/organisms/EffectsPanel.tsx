import { useEditorStore } from '@/store/editorStore';
import { useKeyframeStore } from '@/store/keyframeStore';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { PropertySlider } from '@/components/molecules/PropertySlider';
import { interpolateKeyframes } from '@/lib/keyframeUtils';
import { 
  Sparkles, 
  CircleDot, 
  Focus, 
  Sun, 
  Droplets,
  Palette,
  RotateCcw,
  Diamond
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { AnimatableProperty } from '@/types/keyframes';

interface AdvancedEffects {
  blur: number;
  sharpen: number;
  vignette: number;
  exposure: number;
  highlights: number;
  shadows: number;
  temperature: number;
  tint: number;
  fade: number;
  grain: number;
}

interface ColorPreset {
  id: string;
  name: string;
  gradient: string;
  effects: Partial<AdvancedEffects>;
}

const colorPresets: ColorPreset[] = [
  {
    id: 'cinematic',
    name: 'Cinematic',
    gradient: 'linear-gradient(135deg, hsl(25, 70%, 35%) 0%, hsl(200, 50%, 25%) 100%)',
    effects: { temperature: -15, shadows: -10, highlights: 5, fade: 10 }
  },
  {
    id: 'vintage',
    name: 'Vintage',
    gradient: 'linear-gradient(135deg, hsl(40, 60%, 45%) 0%, hsl(30, 40%, 30%) 100%)',
    effects: { temperature: 20, fade: 25, grain: 15, shadows: 10 }
  },
  {
    id: 'cool-blue',
    name: 'Cool Blue',
    gradient: 'linear-gradient(135deg, hsl(200, 80%, 50%) 0%, hsl(220, 60%, 30%) 100%)',
    effects: { temperature: -30, tint: -10, highlights: 10 }
  },
  {
    id: 'warm-sunset',
    name: 'Warm Sunset',
    gradient: 'linear-gradient(135deg, hsl(30, 90%, 55%) 0%, hsl(350, 70%, 40%) 100%)',
    effects: { temperature: 35, tint: 10, highlights: 15, shadows: -5 }
  },
  {
    id: 'noir',
    name: 'Noir',
    gradient: 'linear-gradient(135deg, hsl(0, 0%, 20%) 0%, hsl(0, 0%, 5%) 100%)',
    effects: { highlights: 20, shadows: -20, fade: 5, grain: 10 }
  },
  {
    id: 'vivid',
    name: 'Vivid',
    gradient: 'linear-gradient(135deg, hsl(280, 80%, 55%) 0%, hsl(340, 90%, 50%) 100%)',
    effects: { highlights: 15, shadows: 10, exposure: 5 }
  },
];

const defaultEffects: AdvancedEffects = {
  blur: 0,
  sharpen: 0,
  vignette: 0,
  exposure: 0,
  highlights: 0,
  shadows: 0,
  temperature: 0,
  tint: 0,
  fade: 0,
  grain: 0,
};

export function EffectsPanel() {
  const { selectedClipId, clips, playheadPosition } = useEditorStore();
  const { addKeyframe, getKeyframesForProperty, hasKeyframes, keyframeTracks, clearKeyframesForClip } = useKeyframeStore();
  const selectedClip = clips.find((c) => c.id === selectedClipId);
  
  const [effects, setEffects] = useState<AdvancedEffects>(defaultEffects);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [keyframeMode, setKeyframeMode] = useState(false);

  // Calculate relative playhead position within clip
  const relativePlayhead = selectedClip 
    ? playheadPosition - selectedClip.position 
    : 0;
  const isPlayheadInClip = selectedClip 
    ? relativePlayhead >= 0 && relativePlayhead <= selectedClip.duration 
    : false;

  // Update effects based on keyframes when playhead moves
  useEffect(() => {
    if (!selectedClipId || !keyframeMode) return;
    
    const updatedEffects = { ...defaultEffects };
    const effectKeys = Object.keys(defaultEffects) as (keyof AdvancedEffects)[];
    
    effectKeys.forEach((key) => {
      const keyframes = getKeyframesForProperty(selectedClipId, key);
      if (keyframes.length > 0) {
        updatedEffects[key] = interpolateKeyframes(keyframes, relativePlayhead, defaultEffects[key]);
      }
    });
    
    setEffects(updatedEffects);
  }, [selectedClipId, playheadPosition, keyframeTracks, keyframeMode, relativePlayhead, getKeyframesForProperty]);

  useEffect(() => {
    setEffects(defaultEffects);
    setActivePreset(null);
  }, [selectedClipId]);

  const handlePresetClick = (preset: ColorPreset) => {
    setActivePreset(preset.id);
    setEffects({
      ...defaultEffects,
      ...preset.effects,
    });
  };

  const handleReset = () => {
    setEffects(defaultEffects);
    setActivePreset(null);
    if (selectedClipId) {
      clearKeyframesForClip(selectedClipId);
    }
  };

  const handleAddKeyframe = useCallback((property: AnimatableProperty, value: number) => {
    if (!selectedClipId || !isPlayheadInClip) return;
    addKeyframe(selectedClipId, property, relativePlayhead, value);
  }, [selectedClipId, relativePlayhead, isPlayheadInClip, addKeyframe]);

  const getPropertyKeyframeInfo = useCallback((property: AnimatableProperty) => {
    if (!selectedClipId) return { hasKf: false, hasKfAtPlayhead: false };
    const keyframes = getKeyframesForProperty(selectedClipId, property);
    const hasKf = keyframes.length > 0;
    const hasKfAtPlayhead = keyframes.some((k) => Math.abs(k.time - relativePlayhead) < 0.05);
    return { hasKf, hasKfAtPlayhead };
  }, [selectedClipId, relativePlayhead, getKeyframesForProperty]);

  // Count total keyframes for this clip
  const totalKeyframes = useMemo(() => {
    if (!selectedClipId) return 0;
    return keyframeTracks
      .filter((t) => t.clipId === selectedClipId)
      .reduce((sum, t) => sum + t.keyframes.length, 0);
  }, [selectedClipId, keyframeTracks]);

  const isVideoClip = selectedClip?.type === 'video';

  if (!selectedClip) {
    return (
      <div className="w-64 flex flex-col">
        <div className="flex-1 flex items-center justify-center text-center p-6">
          <div className="text-muted-foreground">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-violet-500/10 to-violet-500/5 flex items-center justify-center">
              <Sparkles className="w-8 h-8 opacity-40" />
            </div>
            <p className="text-sm font-medium">No clip selected</p>
            <p className="text-xs mt-1 opacity-70">Select a video clip to apply effects</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isVideoClip) {
    return (
      <div className="w-64 flex flex-col">
        <div className="flex-1 flex items-center justify-center text-center p-6">
          <div className="text-muted-foreground">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 flex items-center justify-center">
              <Sparkles className="w-8 h-8 opacity-40" />
            </div>
            <p className="text-sm font-medium">Audio clip selected</p>
            <p className="text-xs mt-1 opacity-70">Effects are only available for video clips</p>
          </div>
        </div>
      </div>
    );
  }

  const renderSlider = (
    label: string,
    property: keyof AdvancedEffects,
    min: number = 0,
    max: number = 100
  ) => {
    const { hasKf, hasKfAtPlayhead } = getPropertyKeyframeInfo(property as AnimatableProperty);
    return (
      <PropertySlider
        label={label}
        value={Math.round(effects[property])}
        onChange={(v) => setEffects({ ...effects, [property]: v })}
        min={min}
        max={max}
        hasKeyframes={hasKf}
        hasKeyframeAtPlayhead={hasKfAtPlayhead}
        onAddKeyframe={keyframeMode ? () => handleAddKeyframe(property as AnimatableProperty, effects[property]) : undefined}
        keyframeDisabled={!isPlayheadInClip}
      />
    );
  };

  return (
    <div className="w-64 flex flex-col">
      {/* Header with gradient */}
      <div className="p-4 border-b border-border/50 flex items-center justify-between bg-gradient-to-r from-violet-500/5 to-transparent">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500/20 to-violet-500/5 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-violet-400" />
          </div>
          <h2 className="text-sm font-semibold">Effects</h2>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant={keyframeMode ? "default" : "ghost"}
            size="sm"
            onClick={() => setKeyframeMode(!keyframeMode)}
            className={cn("h-7 px-2 text-xs", keyframeMode ? "bg-violet-500 text-white hover:bg-violet-600" : "hover:bg-violet-500/10")}
          >
            <Diamond className={cn("w-3 h-3 mr-1", keyframeMode && "fill-current")} />
            {totalKeyframes > 0 && <span className="mr-1">{totalKeyframes}</span>}
            KF
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-7 px-2 text-xs hover:bg-secondary/50"
          >
            <RotateCcw className="w-3 h-3 mr-1" />
            Reset
          </Button>
        </div>
      </div>

      {keyframeMode && (
        <div className="px-4 py-2 bg-violet-500/10 border-b border-violet-500/20">
          <p className="text-[10px] text-violet-300">
            <Diamond className="w-3 h-3 inline-block mr-1" />
            Click diamond icons to add keyframes at playhead position
          </p>
        </div>
      )}

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {/* Blur & Sharpen */}
        <div className="p-4 border-b border-border/50">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500/20 to-blue-500/5 flex items-center justify-center">
              <Focus className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <span className="text-sm font-medium">Focus</span>
          </div>
          <div className="space-y-5">
            {renderSlider("Blur", "blur")}
            {renderSlider("Sharpen", "sharpen")}
          </div>
        </div>

        {/* Vignette & Grain */}
        <div className="p-4 border-b border-border/50">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-fuchsia-500/20 to-fuchsia-500/5 flex items-center justify-center">
              <CircleDot className="w-3.5 h-3.5 text-fuchsia-400" />
            </div>
            <span className="text-sm font-medium">Style</span>
          </div>
          <div className="space-y-5">
            {renderSlider("Vignette", "vignette")}
            {renderSlider("Grain", "grain")}
            {renderSlider("Fade", "fade")}
          </div>
        </div>

        {/* Light */}
        <div className="p-4 border-b border-border/50">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-amber-500/20 to-amber-500/5 flex items-center justify-center">
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <span className="text-sm font-medium">Light</span>
          </div>
          <div className="space-y-5">
            {renderSlider("Exposure", "exposure", -100, 100)}
            {renderSlider("Highlights", "highlights", -100, 100)}
            {renderSlider("Shadows", "shadows", -100, 100)}
          </div>
        </div>

        {/* Color */}
        <div className="p-4 border-b border-border/50">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-cyan-500/20 to-cyan-500/5 flex items-center justify-center">
              <Droplets className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <span className="text-sm font-medium">Color</span>
          </div>
          <div className="space-y-5">
            {renderSlider("Temperature", "temperature", -100, 100)}
            {renderSlider("Tint", "tint", -100, 100)}
          </div>
        </div>

        {/* Color Presets */}
        <div className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-pink-500/20 to-pink-500/5 flex items-center justify-center">
              <Palette className="w-3.5 h-3.5 text-pink-400" />
            </div>
            <span className="text-sm font-medium">Color Presets</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {colorPresets.map((preset) => (
              <button
                key={preset.id}
                onClick={() => handlePresetClick(preset)}
                className={cn(
                  "h-20 rounded-xl overflow-hidden transition-all shadow-md",
                  "hover:ring-2 hover:ring-white/30 hover:scale-[1.02]",
                  "focus:outline-none focus:ring-2 focus:ring-primary",
                  activePreset === preset.id && "ring-2 ring-primary shadow-lg"
                )}
                style={{ background: preset.gradient }}
              >
                <div className="h-full w-full flex items-end p-2 bg-gradient-to-t from-black/70 to-transparent">
                  <span className="text-[10px] font-medium text-white">
                    {preset.name}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
