import { useState } from 'react';
import { useVideoExport } from '@/hooks/useVideoExport';
import { useEditorStore } from '@/store/editorStore';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Download, X, Loader2 } from 'lucide-react';
import { Label } from '@/components/ui/label';

const RESOLUTION_PRESETS = [
  { label: '1080p (1920×1080)', width: 1920, height: 1080 },
  { label: '720p (1280×720)', width: 1280, height: 720 },
  { label: '480p (854×480)', width: 854, height: 480 },
  { label: '4K (3840×2160)', width: 3840, height: 2160 },
];

const FPS_PRESETS = [24, 30, 60];

export function ExportDialog() {
  const [open, setOpen] = useState(false);
  const [resolution, setResolution] = useState(RESOLUTION_PRESETS[0]);
  const [fps, setFps] = useState(30);
  const [quality, setQuality] = useState(0.8);
  
  const { exportVideo, cancelExport, exportProgress } = useVideoExport();
  const clips = useEditorStore((s) => s.clips);
  
  const hasVideoClips = clips.some((c) => c.type === 'video');
  const isExporting = ['preparing', 'rendering', 'encoding'].includes(exportProgress.status);

  const handleExport = async () => {
    await exportVideo({
      width: resolution.width,
      height: resolution.height,
      fps,
      quality,
      format: 'webm',
    });
  };

  const handleClose = () => {
    if (isExporting) {
      cancelExport();
    }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="default" size="sm" disabled={!hasVideoClips}>
          <Download className="w-4 h-4 mr-2" />
          Export
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export Video</DialogTitle>
          <DialogDescription>
            Configure export settings and render your video.
          </DialogDescription>
        </DialogHeader>

        {!isExporting && exportProgress.status !== 'complete' ? (
          <div className="space-y-4 py-4">
            {/* Resolution */}
            <div className="space-y-2">
              <Label>Resolution</Label>
              <Select
                value={`${resolution.width}x${resolution.height}`}
                onValueChange={(v) => {
                  const preset = RESOLUTION_PRESETS.find(
                    (p) => `${p.width}x${p.height}` === v
                  );
                  if (preset) setResolution(preset);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RESOLUTION_PRESETS.map((preset) => (
                    <SelectItem
                      key={`${preset.width}x${preset.height}`}
                      value={`${preset.width}x${preset.height}`}
                    >
                      {preset.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Frame Rate */}
            <div className="space-y-2">
              <Label>Frame Rate</Label>
              <Select value={fps.toString()} onValueChange={(v) => setFps(parseInt(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FPS_PRESETS.map((f) => (
                    <SelectItem key={f} value={f.toString()}>
                      {f} FPS
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Quality */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Quality</Label>
                <span className="text-sm text-muted-foreground">
                  {Math.round(quality * 100)}%
                </span>
              </div>
              <Slider
                value={[quality * 100]}
                onValueChange={([v]) => setQuality(v / 100)}
                min={50}
                max={100}
                step={5}
              />
            </div>

            {/* Format info */}
            <div className="text-xs text-muted-foreground bg-muted p-3 rounded-md">
              <p>Output format: WebM (VP9 codec)</p>
              <p className="mt-1">
                Estimated file size: ~{Math.round((resolution.width * resolution.height * fps * quality) / 100000)} MB/min
              </p>
            </div>
          </div>
        ) : (
          <div className="py-6 space-y-4">
            {/* Progress */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="capitalize">{exportProgress.status}</span>
                <span>{exportProgress.progress}%</span>
              </div>
              <Progress value={exportProgress.progress} />
            </div>
            
            <p className="text-sm text-muted-foreground text-center">
              {exportProgress.message}
            </p>

            {exportProgress.status === 'complete' && (
              <div className="text-center text-primary">
                ✓ Video exported successfully!
              </div>
            )}

            {exportProgress.status === 'error' && (
              <div className="text-center text-destructive">
                ✕ {exportProgress.message}
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          {isExporting ? (
            <Button variant="destructive" onClick={cancelExport}>
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
          ) : exportProgress.status === 'complete' ? (
            <Button onClick={handleClose}>Done</Button>
          ) : (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={handleExport} disabled={!hasVideoClips}>
                {isExporting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 mr-2" />
                )}
                Start Export
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
