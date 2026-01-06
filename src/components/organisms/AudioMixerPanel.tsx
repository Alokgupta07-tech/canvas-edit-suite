import { useAudioMixerStore } from '@/store/audioMixerStore';
import { useEditorStore } from '@/store/editorStore';
import { useEffect } from 'react';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Volume2, 
  VolumeX, 
  Music2,
  Headphones,
  AudioLines
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function AudioMixerPanel() {
  const tracks = useEditorStore((s) => s.tracks);
  const audioTracks = tracks.filter((t) => t.type === 'audio');
  
  const {
    trackSettings,
    masterVolume,
    masterMuted,
    ducking,
    setTrackVolume,
    setTrackMuted,
    setTrackSolo,
    setMasterVolume,
    setMasterMuted,
    setDuckingEnabled,
    setDuckingTriggerTrack,
    setDuckingSettings,
    initializeTrack,
    getTrackSettings,
  } = useAudioMixerStore();

  // Initialize track settings
  useEffect(() => {
    audioTracks.forEach((track) => {
      initializeTrack(track.id);
    });
  }, [audioTracks, initializeTrack]);

  return (
    <div className="w-64 flex flex-col">
      {/* Header with gradient */}
      <div className="p-4 border-b border-border/50 bg-gradient-to-r from-emerald-500/5 to-transparent">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 flex items-center justify-center">
            <AudioLines className="w-4 h-4 text-emerald-400" />
          </div>
          <h2 className="text-sm font-semibold">Audio Mixer</h2>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {/* Master Volume */}
        <div className="p-4 border-b border-border/50">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-cyan-500/20 to-cyan-500/5 flex items-center justify-center">
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <span className="text-xs font-medium">Master</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMasterMuted(!masterMuted)}
              className={cn(
                "h-7 w-7 p-0 rounded-lg",
                masterMuted && "bg-destructive/20 text-destructive"
              )}
            >
              {masterMuted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-secondary/50 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-full transition-all"
                style={{ width: `${masterMuted ? 0 : masterVolume * 100}%` }}
              />
            </div>
            <span className="text-xs font-mono text-muted-foreground w-10 text-right">
              {Math.round(masterVolume * 100)}%
            </span>
          </div>
          <Slider
            value={[masterVolume * 100]}
            onValueChange={([value]) => setMasterVolume(value / 100)}
            min={0}
            max={100}
            step={1}
            className="mt-2"
            disabled={masterMuted}
          />
        </div>

        {/* Track Mixer */}
        <div className="p-4 border-b border-border/50">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-violet-500/20 to-violet-500/5 flex items-center justify-center">
              <Music2 className="w-3.5 h-3.5 text-violet-400" />
            </div>
            <span className="text-xs font-medium">Track Volumes</span>
          </div>
          
          {audioTracks.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-gradient-to-br from-violet-500/10 to-violet-500/5 flex items-center justify-center">
                <Music2 className="w-6 h-6 opacity-40" />
              </div>
              <p className="text-xs">No audio tracks</p>
            </div>
          ) : (
            <div className="space-y-4">
              {audioTracks.map((track, index) => {
                const settings = getTrackSettings(track.id);
                return (
                  <div key={track.id} className="p-3 rounded-lg bg-secondary/30 border border-border/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">
                        A{index + 1} - {track.name}
                      </span>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setTrackMuted(track.id, !settings.muted)}
                          className={cn(
                            "h-6 w-6 p-0 text-[10px] font-bold rounded-md",
                            settings.muted 
                              ? "bg-destructive/30 text-destructive border border-destructive/50" 
                              : "hover:bg-destructive/10"
                          )}
                          title="Mute"
                        >
                          M
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setTrackSolo(track.id, !settings.solo)}
                          className={cn(
                            "h-6 w-6 p-0 text-[10px] font-bold rounded-md",
                            settings.solo 
                              ? "bg-amber-500/30 text-amber-400 border border-amber-500/50" 
                              : "hover:bg-amber-500/10"
                          )}
                          title="Solo"
                        >
                          S
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Slider
                        value={[settings.volume * 100]}
                        onValueChange={([value]) => setTrackVolume(track.id, value / 100)}
                        min={0}
                        max={100}
                        step={1}
                        className="flex-1"
                        disabled={settings.muted}
                      />
                      <span className="text-xs font-mono text-muted-foreground w-8 text-right">
                        {Math.round(settings.volume * 100)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Audio Ducking */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-pink-500/20 to-pink-500/5 flex items-center justify-center">
                <Headphones className="w-3.5 h-3.5 text-pink-400" />
              </div>
              <span className="text-xs font-medium">Audio Ducking</span>
            </div>
            <Switch
              checked={ducking.enabled}
              onCheckedChange={setDuckingEnabled}
            />
          </div>

          {ducking.enabled && (
            <div className="space-y-4 p-3 rounded-lg bg-pink-500/5 border border-pink-500/20">
              <div className="space-y-2">
                <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Trigger Track</Label>
                <Select
                  value={ducking.triggerTrackId || ''}
                  onValueChange={(value) => setDuckingTriggerTrack(value || null)}
                >
                  <SelectTrigger className="h-8 text-xs bg-secondary/30">
                    <SelectValue placeholder="Select track..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">None</SelectItem>
                    {audioTracks.map((track, index) => (
                      <SelectItem key={track.id} value={track.id}>
                        A{index + 1} - {track.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Reduction</Label>
                  <span className="text-xs font-mono text-pink-400">{Math.round(ducking.reduction * 100)}%</span>
                </div>
                <Slider
                  value={[ducking.reduction * 100]}
                  onValueChange={([value]) => setDuckingSettings({ reduction: value / 100 })}
                  min={0}
                  max={100}
                  step={5}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Attack</Label>
                  <div className="text-xs font-mono text-center bg-secondary/30 rounded py-1">
                    {ducking.attackTime.toFixed(1)}s
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">Release</Label>
                  <div className="text-xs font-mono text-center bg-secondary/30 rounded py-1">
                    {ducking.releaseTime.toFixed(1)}s
                  </div>
                </div>
              </div>

              <p className="text-[10px] text-muted-foreground leading-relaxed">
                When the trigger track plays, other audio tracks reduce to {Math.round(ducking.reduction * 100)}% volume.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
