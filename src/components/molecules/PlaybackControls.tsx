import { useEditorStore } from '@/store/editorStore';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Gauge } from 'lucide-react';
import { IconButton } from '@/components/atoms/IconButton';
import { Slider } from '@/components/ui/slider';
import { useState, useEffect, useCallback } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';

interface PlaybackControlsProps {
  showVolume?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const PLAYBACK_SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];

// Global state that persists across component re-renders
let globalVolume = 100;
let globalMuted = false;
let globalPlaybackSpeed = 1;

export function PlaybackControls({ showVolume = true, size = 'md' }: PlaybackControlsProps) {
  const { isPlaying, playheadPosition, clips, togglePlayback, setPlayhead, getTimelineDuration } = useEditorStore();
  const [volume, setVolumeState] = useState(globalVolume);
  const [isMuted, setIsMuted] = useState(globalMuted);
  const [playbackSpeed, setPlaybackSpeedState] = useState(globalPlaybackSpeed);

  const handleSkipBack = () => setPlayhead(Math.max(0, playheadPosition - 5));
  const handleSkipForward = () => setPlayhead(Math.min(getTimelineDuration(), playheadPosition + 5));

  // Update volume for all video/audio elements
  const updateVolume = useCallback((newVolume: number, muted: boolean) => {
    const actualVolume = muted ? 0 : newVolume / 100;
    
    document.querySelectorAll('video').forEach((video) => {
      video.volume = actualVolume;
      video.muted = muted;
    });
    
    document.querySelectorAll('audio').forEach((audio) => {
      audio.volume = actualVolume;
      audio.muted = muted;
    });
  }, []);

  // Update playback rate for all video/audio elements
  const updatePlaybackRate = useCallback((speed: number) => {
    document.querySelectorAll('video').forEach((video) => {
      video.playbackRate = speed;
    });
    
    document.querySelectorAll('audio').forEach((audio) => {
      audio.playbackRate = speed;
    });
  }, []);

  // Apply volume changes
  useEffect(() => {
    globalVolume = volume;
    globalMuted = isMuted;
    updateVolume(volume, isMuted);
  }, [volume, isMuted, updateVolume]);

  // Apply playback speed changes
  useEffect(() => {
    globalPlaybackSpeed = playbackSpeed;
    updatePlaybackRate(playbackSpeed);
  }, [playbackSpeed, updatePlaybackRate]);

  // Apply settings to new media elements when clips change
  useEffect(() => {
    updateVolume(volume, isMuted);
    updatePlaybackRate(playbackSpeed);
  }, [clips, updateVolume, updatePlaybackRate, volume, isMuted, playbackSpeed]);

  const handleVolumeChange = ([v]: number[]) => {
    setVolumeState(v);
    if (v > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  const handleMuteToggle = () => {
    setIsMuted(!isMuted);
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeedState(speed);
  };

  return (
    <div className="flex items-center gap-3">
      <IconButton
        icon={SkipBack}
        onClick={handleSkipBack}
        size={size}
        title="Skip back 5s (double-click for start)"
      />
      
      <div className="mx-1">
        <IconButton
          icon={isPlaying ? Pause : Play}
          onClick={togglePlayback}
          variant="primary"
          size={size === 'sm' ? 'md' : 'lg'}
          title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
        />
      </div>
      
      <IconButton
        icon={SkipForward}
        onClick={handleSkipForward}
        size={size}
        title="Skip forward 5s (double-click for end)"
      />
      
      {showVolume && (
        <>
          <div className="w-px h-8 bg-border/50 mx-3" />
          
          <IconButton
            icon={isMuted || volume === 0 ? VolumeX : Volume2}
            onClick={handleMuteToggle}
            size={size}
            title={isMuted ? 'Unmute' : 'Mute'}
          />
          
          <div className="w-28 px-1">
            <Slider
              value={[isMuted ? 0 : volume]}
              onValueChange={handleVolumeChange}
              max={100}
              step={1}
              className="cursor-pointer"
            />
          </div>
          
          <div className="w-px h-8 bg-border/50 mx-3" />
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-9 px-3 gap-1.5 font-mono text-sm hover:bg-secondary/80"
                title="Playback speed"
              >
                <Gauge className="w-4 h-4" />
                <span className="min-w-[2.5rem]">{playbackSpeed}x</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="min-w-[100px]">
              {PLAYBACK_SPEEDS.map((speed) => (
                <DropdownMenuItem
                  key={speed}
                  onClick={() => handleSpeedChange(speed)}
                  className={`justify-center font-mono ${playbackSpeed === speed ? 'bg-primary/20 text-primary' : ''}`}
                >
                  {speed}x
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}
    </div>
  );
}
