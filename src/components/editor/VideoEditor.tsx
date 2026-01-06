import { useState } from 'react';
import { TopBar } from '@/components/organisms/TopBar';
import { MediaBin } from '@/components/organisms/MediaBin';
import { TimelinePanel } from '@/components/organisms/TimelinePanel';
import { VideoPreview } from '@/components/organisms/VideoPreview';
import { PropertiesPanel } from '@/components/organisms/PropertiesPanel';
import { EffectsPanel } from '@/components/organisms/EffectsPanel';
import { TextOverlayPanel } from '@/components/organisms/TextOverlayPanel';
import { AudioMixerPanel } from '@/components/organisms/AudioMixerPanel';
import { Button } from '@/components/ui/button';
import { Sparkles, Type, AudioLines } from 'lucide-react';
import { cn } from '@/lib/utils';

type RightPanel = 'effects' | 'text' | 'audio';

export function VideoEditor() {
  const [activeRightPanel, setActiveRightPanel] = useState<RightPanel>('effects');

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">
      <TopBar />
      
      <div className="flex-1 flex overflow-hidden gap-1 p-1 pt-0">
        {/* Left: Media Bin */}
        <div className="rounded-lg overflow-hidden shadow-lg">
          <MediaBin />
        </div>
        
        {/* Center: Video Preview */}
        <VideoPreview />
        
        {/* Right: Properties & Panels */}
        <div className="flex gap-1">
          <div className="rounded-lg overflow-hidden shadow-lg">
            <PropertiesPanel />
          </div>
          
          {/* Panel with tabs */}
          <div className="flex flex-col bg-card rounded-lg overflow-hidden shadow-lg border border-border/50">
            {/* Stylized tab buttons */}
            <div className="flex p-1.5 gap-1 bg-secondary/30 border-b border-border/50">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveRightPanel('effects')}
                className={cn(
                  "flex-1 h-9 rounded-md text-xs gap-1.5 transition-all",
                  activeRightPanel === 'effects' 
                    ? "bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 text-violet-400 shadow-inner border border-violet-500/30" 
                    : "hover:bg-secondary/50"
                )}
              >
                <Sparkles className={cn("w-3.5 h-3.5", activeRightPanel === 'effects' && "text-violet-400")} />
                FX
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveRightPanel('text')}
                className={cn(
                  "flex-1 h-9 rounded-md text-xs gap-1.5 transition-all",
                  activeRightPanel === 'text' 
                    ? "bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-400 shadow-inner border border-amber-500/30" 
                    : "hover:bg-secondary/50"
                )}
              >
                <Type className={cn("w-3.5 h-3.5", activeRightPanel === 'text' && "text-amber-400")} />
                Text
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveRightPanel('audio')}
                className={cn(
                  "flex-1 h-9 rounded-md text-xs gap-1.5 transition-all",
                  activeRightPanel === 'audio' 
                    ? "bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-400 shadow-inner border border-emerald-500/30" 
                    : "hover:bg-secondary/50"
                )}
              >
                <AudioLines className={cn("w-3.5 h-3.5", activeRightPanel === 'audio' && "text-emerald-400")} />
                Mix
              </Button>
            </div>
            
            {/* Active panel content */}
            <div className="flex-1 overflow-hidden">
              {activeRightPanel === 'effects' && <EffectsPanel />}
              {activeRightPanel === 'text' && <TextOverlayPanel />}
              {activeRightPanel === 'audio' && <AudioMixerPanel />}
            </div>
          </div>
        </div>
      </div>
      
      {/* Bottom: Timeline Panel */}
      <div className="mx-1 mb-1 rounded-lg overflow-hidden shadow-lg">
        <TimelinePanel />
      </div>
    </div>
  );
}
