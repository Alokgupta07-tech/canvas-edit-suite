import { useEditorStore } from '@/store/editorStore';
import { Move, Sliders, Palette } from 'lucide-react';
import { PropertySlider } from '@/components/molecules/PropertySlider';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useState, useEffect } from 'react';
import type { ClipEffects, ClipTransform } from '@/types/editor';

export function PropertiesPanel() {
  const { selectedClipId, clips, getMediaFile } = useEditorStore();
  const selectedClip = clips.find((c) => c.id === selectedClipId);
  const media = selectedClip ? getMediaFile(selectedClip.mediaId) : null;

  const [effects, setEffects] = useState<ClipEffects>({
    brightness: 100,
    contrast: 100,
    saturation: 100,
  });

  const [transform, setTransform] = useState<ClipTransform>({
    x: 0,
    y: 0,
    width: 1920,
    height: 1080,
    rotation: 0,
    scale: 100,
  });

  useEffect(() => {
    setEffects({ brightness: 100, contrast: 100, saturation: 100 });
    setTransform({ x: 0, y: 0, width: 1920, height: 1080, rotation: 0, scale: 100 });
  }, [selectedClipId]);

  return (
    <div className="w-72 bg-card border-l border-border/50 flex flex-col">
      {/* Header with gradient */}
      <div className="p-4 border-b border-border/50 bg-gradient-to-r from-rose-500/5 to-transparent">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500/20 to-rose-500/5 flex items-center justify-center">
            <Sliders className="w-4 h-4 text-rose-400" />
          </div>
          <h2 className="text-sm font-semibold">Properties</h2>
        </div>
      </div>
      
      {selectedClip ? (
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {/* Transform Section */}
          <div className="p-4 border-b border-border/50">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500/20 to-blue-500/5 flex items-center justify-center">
                <Move className="w-3.5 h-3.5 text-blue-400" />
              </div>
              <span className="text-sm font-medium">Transform</span>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">X Position</Label>
                <Input
                  type="number"
                  value={transform.x}
                  onChange={(e) => setTransform({ ...transform, x: Number(e.target.value) })}
                  className="h-9 text-sm font-mono bg-secondary/30 border-border/50"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Y Position</Label>
                <Input
                  type="number"
                  value={transform.y}
                  onChange={(e) => setTransform({ ...transform, y: Number(e.target.value) })}
                  className="h-9 text-sm font-mono bg-secondary/30 border-border/50"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Width</Label>
                <Input
                  type="number"
                  value={transform.width}
                  onChange={(e) => setTransform({ ...transform, width: Number(e.target.value) })}
                  className="h-9 text-sm font-mono bg-secondary/30 border-border/50"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Height</Label>
                <Input
                  type="number"
                  value={transform.height}
                  onChange={(e) => setTransform({ ...transform, height: Number(e.target.value) })}
                  className="h-9 text-sm font-mono bg-secondary/30 border-border/50"
                />
              </div>
            </div>
          </div>

          {/* Effects Section - Video only */}
          {selectedClip.type === 'video' && (
            <div className="p-4 border-b border-border/50">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-6 h-6 rounded-md bg-gradient-to-br from-violet-500/20 to-violet-500/5 flex items-center justify-center">
                  <Sliders className="w-3.5 h-3.5 text-violet-400" />
                </div>
                <span className="text-sm font-medium">Effects</span>
              </div>
              
              <div className="space-y-5">
                <PropertySlider
                  label="Brightness"
                  value={effects.brightness}
                  onChange={(v) => setEffects({ ...effects, brightness: v })}
                  min={0}
                  max={200}
                />
                <PropertySlider
                  label="Contrast"
                  value={effects.contrast}
                  onChange={(v) => setEffects({ ...effects, contrast: v })}
                  min={0}
                  max={200}
                />
                <PropertySlider
                  label="Saturation"
                  value={effects.saturation}
                  onChange={(v) => setEffects({ ...effects, saturation: v })}
                  min={0}
                  max={200}
                />
              </div>
            </div>
          )}

          {/* Color Grade Section */}
          {selectedClip.type === 'video' && (
            <div className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-6 h-6 rounded-md bg-gradient-to-br from-orange-500/20 to-orange-500/5 flex items-center justify-center">
                  <Palette className="w-3.5 h-3.5 text-orange-400" />
                </div>
                <span className="text-sm font-medium">Color Grade</span>
              </div>
              
              <div className="h-28 rounded-xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all shadow-lg" style={{
                background: 'linear-gradient(135deg, hsl(25, 70%, 45%) 0%, hsl(200, 50%, 35%) 100%)'
              }} />
              
              <p className="text-xs text-muted-foreground mt-3 text-center">
                Click to apply color grade
              </p>
            </div>
          )}

          {/* Clip Info */}
          <div className="p-4 border-t border-border/50 mt-auto bg-secondary/20">
            <div className="text-xs space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Name</span>
                <span className="font-medium truncate ml-2">{selectedClip.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Type</span>
                <span className={`font-medium px-2 py-0.5 rounded-full text-[10px] ${selectedClip.type === 'video' ? 'bg-blue-500/20 text-blue-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                  {selectedClip.type.toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Duration</span>
                <span className="font-mono">{selectedClip.duration.toFixed(2)}s</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Position</span>
                <span className="font-mono">{selectedClip.position.toFixed(2)}s</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-center p-6">
          <div className="text-muted-foreground">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-rose-500/10 to-rose-500/5 flex items-center justify-center">
              <Sliders className="w-8 h-8 opacity-40" />
            </div>
            <p className="text-sm font-medium">No clip selected</p>
            <p className="text-xs mt-1 opacity-70">Select a clip to edit properties</p>
          </div>
        </div>
      )}
    </div>
  );
}
