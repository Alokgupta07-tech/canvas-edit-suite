import { useTextOverlayStore } from '@/store/textOverlayStore';
import { useEditorStore } from '@/store/editorStore';
import { DEFAULT_FONTS } from '@/types/textOverlay';
import type { TextAnimation } from '@/types/textOverlay';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Type, 
  Plus, 
  Trash2, 
  Copy, 
  AlignLeft, 
  AlignCenter, 
  AlignRight,
  Bold
} from 'lucide-react';
import { cn } from '@/lib/utils';

const ANIMATIONS: { value: TextAnimation; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'fadeIn', label: 'Fade' },
  { value: 'slideUp', label: 'Slide Up' },
  { value: 'slideDown', label: 'Slide Down' },
  { value: 'slideLeft', label: 'Slide Left' },
  { value: 'slideRight', label: 'Slide Right' },
  { value: 'scaleIn', label: 'Scale' },
  { value: 'typewriter', label: 'Typewriter' },
];

export function TextOverlayPanel() {
  const { overlays, selectedOverlayId, addOverlay, updateOverlay, deleteOverlay, selectOverlay, duplicateOverlay } = useTextOverlayStore();
  const playheadPosition = useEditorStore((s) => s.playheadPosition);
  
  const selectedOverlay = overlays.find((o) => o.id === selectedOverlayId);

  const handleAddText = () => {
    addOverlay(playheadPosition);
  };

  if (!selectedOverlay) {
    return (
      <div className="w-64 flex flex-col">
        {/* Header with gradient */}
        <div className="p-4 border-b border-border/50 flex items-center justify-between bg-gradient-to-r from-amber-500/5 to-transparent">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500/20 to-amber-500/5 flex items-center justify-center">
              <Type className="w-4 h-4 text-amber-400" />
            </div>
            <h2 className="text-sm font-semibold">Text Overlays</h2>
          </div>
          <Button size="sm" variant="ghost" onClick={handleAddText} className="h-8 px-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400">
            <Plus className="w-4 h-4 mr-1" />
            Add
          </Button>
        </div>
        
        {overlays.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-center p-6">
            <div className="text-muted-foreground">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-amber-500/10 to-amber-500/5 flex items-center justify-center">
                <Type className="w-8 h-8 opacity-40" />
              </div>
              <p className="text-sm font-medium">No text overlays</p>
              <p className="text-xs mt-1 opacity-70">Add text to overlay on your video</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {overlays.map((overlay) => (
              <button
                key={overlay.id}
                onClick={() => selectOverlay(overlay.id)}
                className={cn(
                  "w-full p-3 rounded-lg text-left text-xs transition-all border",
                  "hover:bg-amber-500/10 border-transparent",
                  selectedOverlayId === overlay.id && "bg-amber-500/15 ring-1 ring-amber-500/50 border-amber-500/30"
                )}
              >
                <p className="font-medium truncate">{overlay.text || 'Empty text'}</p>
                <p className="text-muted-foreground text-[10px] mt-1">
                  {overlay.startTime.toFixed(1)}s - {(overlay.startTime + overlay.duration).toFixed(1)}s
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-64 flex flex-col">
      {/* Header with gradient */}
      <div className="p-4 border-b border-border/50 flex items-center justify-between bg-gradient-to-r from-amber-500/5 to-transparent">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500/20 to-amber-500/5 flex items-center justify-center">
            <Type className="w-4 h-4 text-amber-400" />
          </div>
          <h2 className="text-sm font-semibold">Text Overlays</h2>
        </div>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => duplicateOverlay(selectedOverlay.id)} className="h-7 w-7 p-0 hover:bg-amber-500/10">
            <Copy className="w-3.5 h-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => deleteOverlay(selectedOverlay.id)} className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10">
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={handleAddText} className="h-7 w-7 p-0 hover:bg-amber-500/10">
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-4">
        {/* Text Content */}
        <div className="space-y-2">
          <Label className="text-xs">Text Content</Label>
          <Input
            value={selectedOverlay.text}
            onChange={(e) => updateOverlay(selectedOverlay.id, { text: e.target.value })}
            placeholder="Enter text..."
            className="h-8 text-xs"
          />
        </div>

        {/* Font Settings */}
        <div className="space-y-2">
          <Label className="text-xs">Font</Label>
          <Select
            value={selectedOverlay.fontFamily}
            onValueChange={(value) => updateOverlay(selectedOverlay.id, { fontFamily: value })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DEFAULT_FONTS.map((font) => (
                <SelectItem key={font} value={font} style={{ fontFamily: font }}>
                  {font}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Font Size & Weight */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-2">
            <Label className="text-xs">Size</Label>
            <div className="flex items-center gap-2">
              <Slider
                value={[selectedOverlay.fontSize]}
                onValueChange={([value]) => updateOverlay(selectedOverlay.id, { fontSize: value })}
                min={12}
                max={120}
                step={1}
                className="flex-1"
              />
              <span className="text-[10px] text-muted-foreground w-6">{selectedOverlay.fontSize}</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Weight</Label>
            <Button
              variant={selectedOverlay.fontWeight === 'bold' ? 'default' : 'outline'}
              size="sm"
              onClick={() => updateOverlay(selectedOverlay.id, { 
                fontWeight: selectedOverlay.fontWeight === 'bold' ? 'normal' : 'bold' 
              })}
              className="h-8 w-full"
            >
              <Bold className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Text Align */}
        <div className="space-y-2">
          <Label className="text-xs">Alignment</Label>
          <div className="flex gap-1">
            {(['left', 'center', 'right'] as const).map((align) => (
              <Button
                key={align}
                variant={selectedOverlay.textAlign === align ? 'default' : 'outline'}
                size="sm"
                onClick={() => updateOverlay(selectedOverlay.id, { textAlign: align })}
                className="flex-1 h-8"
              >
                {align === 'left' && <AlignLeft className="w-4 h-4" />}
                {align === 'center' && <AlignCenter className="w-4 h-4" />}
                {align === 'right' && <AlignRight className="w-4 h-4" />}
              </Button>
            ))}
          </div>
        </div>

        {/* Colors */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-2">
            <Label className="text-xs">Text Color</Label>
            <input
              type="color"
              value={selectedOverlay.color}
              onChange={(e) => updateOverlay(selectedOverlay.id, { color: e.target.value })}
              className="w-full h-8 rounded border border-border cursor-pointer"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs">BG Color</Label>
            <input
              type="color"
              value={selectedOverlay.backgroundColor}
              onChange={(e) => updateOverlay(selectedOverlay.id, { backgroundColor: e.target.value })}
              className="w-full h-8 rounded border border-border cursor-pointer"
            />
          </div>
        </div>

        {/* Background Opacity */}
        <div className="space-y-2">
          <Label className="text-xs">Background Opacity</Label>
          <div className="flex items-center gap-2">
            <Slider
              value={[selectedOverlay.backgroundOpacity * 100]}
              onValueChange={([value]) => updateOverlay(selectedOverlay.id, { backgroundOpacity: value / 100 })}
              min={0}
              max={100}
              step={5}
              className="flex-1"
            />
            <span className="text-[10px] text-muted-foreground w-8">{Math.round(selectedOverlay.backgroundOpacity * 100)}%</span>
          </div>
        </div>

        {/* Position */}
        <div className="space-y-2">
          <Label className="text-xs">Position</Label>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[10px] text-muted-foreground">X</span>
              <div className="flex items-center gap-2">
                <Slider
                  value={[selectedOverlay.x]}
                  onValueChange={([value]) => updateOverlay(selectedOverlay.id, { x: value })}
                  min={0}
                  max={100}
                  step={1}
                  className="flex-1"
                />
                <span className="text-[10px] text-muted-foreground w-6">{selectedOverlay.x}%</span>
              </div>
            </div>
            <div>
              <span className="text-[10px] text-muted-foreground">Y</span>
              <div className="flex items-center gap-2">
                <Slider
                  value={[selectedOverlay.y]}
                  onValueChange={([value]) => updateOverlay(selectedOverlay.id, { y: value })}
                  min={0}
                  max={100}
                  step={1}
                  className="flex-1"
                />
                <span className="text-[10px] text-muted-foreground w-6">{selectedOverlay.y}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Timing */}
        <div className="space-y-2">
          <Label className="text-xs">Timing</Label>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[10px] text-muted-foreground">Start</span>
              <Input
                type="number"
                value={selectedOverlay.startTime.toFixed(1)}
                onChange={(e) => updateOverlay(selectedOverlay.id, { startTime: parseFloat(e.target.value) || 0 })}
                min={0}
                step={0.1}
                className="h-7 text-xs"
              />
            </div>
            <div>
              <span className="text-[10px] text-muted-foreground">Duration</span>
              <Input
                type="number"
                value={selectedOverlay.duration.toFixed(1)}
                onChange={(e) => updateOverlay(selectedOverlay.id, { duration: parseFloat(e.target.value) || 1 })}
                min={0.1}
                step={0.1}
                className="h-7 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Animations */}
        <div className="space-y-2">
          <Label className="text-xs">Animation In</Label>
          <Select
            value={selectedOverlay.animationIn}
            onValueChange={(value: TextAnimation) => updateOverlay(selectedOverlay.id, { animationIn: value })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ANIMATIONS.map((anim) => (
                <SelectItem key={anim.value} value={anim.value}>
                  {anim.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-xs">Animation Out</Label>
          <Select
            value={selectedOverlay.animationOut}
            onValueChange={(value: TextAnimation) => updateOverlay(selectedOverlay.id, { animationOut: value })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ANIMATIONS.map((anim) => (
                <SelectItem key={anim.value} value={anim.value}>
                  {anim.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-xs">Animation Duration</Label>
          <div className="flex items-center gap-2">
            <Slider
              value={[selectedOverlay.animationDuration * 10]}
              onValueChange={([value]) => updateOverlay(selectedOverlay.id, { animationDuration: value / 10 })}
              min={1}
              max={20}
              step={1}
              className="flex-1"
            />
            <span className="text-[10px] text-muted-foreground w-8">{selectedOverlay.animationDuration.toFixed(1)}s</span>
          </div>
        </div>
      </div>

      {/* Overlay list at bottom */}
      <div className="border-t border-border p-2 max-h-32 overflow-y-auto">
        <p className="text-[10px] text-muted-foreground mb-1">All Overlays</p>
        <div className="space-y-1">
          {overlays.map((overlay) => (
            <button
              key={overlay.id}
              onClick={() => selectOverlay(overlay.id)}
              className={cn(
                "w-full p-1.5 rounded text-left text-[10px] transition-colors",
                "hover:bg-secondary/50",
                selectedOverlayId === overlay.id && "bg-primary/20"
              )}
            >
              <span className="truncate block">{overlay.text || 'Empty'}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
