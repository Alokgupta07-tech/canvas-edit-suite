import { useEffect, useCallback, useRef } from 'react';
import { useEditorStore } from '@/store/editorStore';

// J/K/L scrubbing speeds
const SCRUB_SPEEDS = [-2, -1, 0, 1, 2]; // Multipliers: -2x, -1x, pause, 1x, 2x
const FRAME_DURATION = 1 / 30; // 30fps

export function useKeyboardShortcuts() {
  const { 
    isPlaying, 
    playheadPosition, 
    togglePlayback, 
    setPlayhead, 
    setIsPlaying,
    getTimelineDuration,
    selectedClipId,
    deleteClip,
    splitClip,
  } = useEditorStore();

  const scrubSpeedIndex = useRef(2); // Start at pause (0 speed)
  const scrubIntervalRef = useRef<number | null>(null);

  const clearScrubInterval = useCallback(() => {
    if (scrubIntervalRef.current) {
      cancelAnimationFrame(scrubIntervalRef.current);
      scrubIntervalRef.current = null;
    }
  }, []);

  const startScrubbing = useCallback((speed: number) => {
    clearScrubInterval();
    
    if (speed === 0) {
      setIsPlaying(false);
      return;
    }

    const duration = getTimelineDuration();
    let lastTime = performance.now();

    const tick = () => {
      const now = performance.now();
      const delta = (now - lastTime) / 1000; // Convert to seconds
      lastTime = now;

      const currentPos = useEditorStore.getState().playheadPosition;
      const newPos = Math.max(0, Math.min(duration, currentPos + delta * speed));
      
      setPlayhead(newPos);

      // Stop at boundaries
      if (newPos <= 0 || newPos >= duration) {
        clearScrubInterval();
        setIsPlaying(false);
        scrubSpeedIndex.current = 2; // Reset to pause
        return;
      }

      scrubIntervalRef.current = requestAnimationFrame(tick);
    };

    setIsPlaying(true);
    scrubIntervalRef.current = requestAnimationFrame(tick);
  }, [clearScrubInterval, getTimelineDuration, setIsPlaying, setPlayhead]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Ignore if user is typing in an input
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      (e.target instanceof HTMLElement && e.target.isContentEditable)
    ) {
      return;
    }

    const duration = getTimelineDuration();
    const currentPos = useEditorStore.getState().playheadPosition;

    switch (e.key.toLowerCase()) {
      // Space - Play/Pause
      case ' ':
        e.preventDefault();
        clearScrubInterval();
        scrubSpeedIndex.current = 2;
        togglePlayback();
        break;

      // J - Reverse / Slow down
      case 'j':
        e.preventDefault();
        scrubSpeedIndex.current = Math.max(0, scrubSpeedIndex.current - 1);
        startScrubbing(SCRUB_SPEEDS[scrubSpeedIndex.current]);
        break;

      // K - Pause
      case 'k':
        e.preventDefault();
        clearScrubInterval();
        scrubSpeedIndex.current = 2;
        setIsPlaying(false);
        break;

      // L - Forward / Speed up
      case 'l':
        e.preventDefault();
        scrubSpeedIndex.current = Math.min(SCRUB_SPEEDS.length - 1, scrubSpeedIndex.current + 1);
        startScrubbing(SCRUB_SPEEDS[scrubSpeedIndex.current]);
        break;

      // Arrow Left - Previous frame (or 1 second with Shift)
      case 'arrowleft':
        e.preventDefault();
        clearScrubInterval();
        setIsPlaying(false);
        scrubSpeedIndex.current = 2;
        const leftStep = e.shiftKey ? 1 : FRAME_DURATION;
        setPlayhead(Math.max(0, currentPos - leftStep));
        break;

      // Arrow Right - Next frame (or 1 second with Shift)
      case 'arrowright':
        e.preventDefault();
        clearScrubInterval();
        setIsPlaying(false);
        scrubSpeedIndex.current = 2;
        const rightStep = e.shiftKey ? 1 : FRAME_DURATION;
        setPlayhead(Math.min(duration, currentPos + rightStep));
        break;

      // Home - Go to start
      case 'home':
        e.preventDefault();
        setPlayhead(0);
        break;

      // End - Go to end
      case 'end':
        e.preventDefault();
        setPlayhead(duration);
        break;

      // Delete / Backspace - Delete selected clip
      case 'delete':
      case 'backspace':
        if (selectedClipId && !(e.target instanceof HTMLInputElement)) {
          e.preventDefault();
          deleteClip(selectedClipId);
        }
        break;

      // S - Split clip at playhead
      case 's':
        if (selectedClipId && !e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          splitClip(selectedClipId, currentPos);
        }
        break;
    }
  }, [
    getTimelineDuration,
    togglePlayback,
    setPlayhead,
    setIsPlaying,
    selectedClipId,
    deleteClip,
    splitClip,
    clearScrubInterval,
    startScrubbing,
  ]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearScrubInterval();
    };
  }, [handleKeyDown, clearScrubInterval]);

  // Reset scrub speed when playback stops externally
  useEffect(() => {
    if (!isPlaying) {
      clearScrubInterval();
      scrubSpeedIndex.current = 2;
    }
  }, [isPlaying, clearScrubInterval]);
}
