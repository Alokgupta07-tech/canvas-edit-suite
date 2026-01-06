import { useRef, useCallback, useEffect, useState } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { useAudioMixerStore } from '@/store/audioMixerStore';
import type { Clip, MediaFile, Track } from '@/types/editor';

interface AudioElement {
  element: HTMLAudioElement;
  clipId: string;
  mediaId: string;
  trackId: string;
}

export function useAudioPlayback() {
  const audioPoolRef = useRef<Map<string, AudioElement>>(new Map());

  const {
    clips,
    tracks,
    playheadPosition,
    isPlaying,
    getMediaFile,
  } = useEditorStore();

  const {
    masterVolume,
    masterMuted,
    ducking,
    getTrackSettings,
    getEffectiveVolume,
  } = useAudioMixerStore();

  // Get or create audio element for a clip
  const getAudioElement = useCallback((clipId: string, mediaId: string, trackId: string, url: string): HTMLAudioElement => {
    const pool = audioPoolRef.current;
    
    if (pool.has(clipId)) {
      return pool.get(clipId)!.element;
    }
    
    const audio = document.createElement('audio');
    audio.preload = 'auto';
    audio.src = url;
    audio.load();
    
    pool.set(clipId, { element: audio, clipId, mediaId, trackId });
    return audio;
  }, []);

  // Get track for a clip
  const getTrackForClip = useCallback((trackIndex: number): Track | undefined => {
    return tracks.find((t) => t.index === trackIndex);
  }, [tracks]);

  // Get all active audio clips at current time
  const getActiveAudioClips = useCallback((time: number): { clip: Clip; media: MediaFile; relativeTime: number; track: Track }[] => {
    const active: { clip: Clip; media: MediaFile; relativeTime: number; track: Track }[] = [];
    
    for (const clip of clips) {
      if (clip.type !== 'audio') continue;
      
      const clipEnd = clip.position + clip.duration;
      if (time >= clip.position && time < clipEnd) {
        const media = getMediaFile(clip.mediaId);
        const track = getTrackForClip(clip.trackIndex);
        if (media && track) {
          const relativeTime = time - clip.position;
          active.push({ clip, media, relativeTime, track });
        }
      }
    }
    
    return active;
  }, [clips, getMediaFile, getTrackForClip]);

  // Check if ducking trigger track is active
  const isDuckingTriggerActive = useCallback((time: number): boolean => {
    if (!ducking.enabled || !ducking.triggerTrackId) return false;
    
    const triggerTrack = tracks.find((t) => t.id === ducking.triggerTrackId);
    if (!triggerTrack) return false;
    
    return clips.some((clip) => {
      if (clip.type !== 'audio' || clip.trackIndex !== triggerTrack.index) return false;
      const clipEnd = clip.position + clip.duration;
      return time >= clip.position && time < clipEnd;
    });
  }, [clips, tracks, ducking]);

  // Sync audio element to timeline position
  const syncAudio = useCallback((
    audio: HTMLAudioElement,
    clip: Clip,
    track: Track,
    relativeTime: number,
    shouldPlay: boolean,
    isDuckingActive: boolean
  ) => {
    const mediaTime = clip.startTime + relativeTime;
    
    // Get effective volume from mixer
    const effectiveVolume = getEffectiveVolume(track.id, isDuckingActive);
    audio.volume = masterMuted ? 0 : effectiveVolume;
    
    // Only seek if difference is significant
    if (Math.abs(audio.currentTime - mediaTime) > 0.1) {
      audio.currentTime = mediaTime;
    }
    
    if (shouldPlay && audio.paused) {
      audio.play().catch(() => {});
    } else if (!shouldPlay && !audio.paused) {
      audio.pause();
    }
  }, [getEffectiveVolume, masterMuted]);

  // Sync all audio clips with playhead
  useEffect(() => {
    const activeAudio = getActiveAudioClips(playheadPosition);
    const activeClipIds = new Set(activeAudio.map((a) => a.clip.id));
    const isDuckingActive = isDuckingTriggerActive(playheadPosition);
    
    // Sync active audio
    for (const { clip, media, relativeTime, track } of activeAudio) {
      const audio = getAudioElement(clip.id, media.id, track.id, media.url);
      const isThisDuckingTrigger = ducking.triggerTrackId === track.id;
      syncAudio(audio, clip, track, relativeTime, isPlaying, isDuckingActive && !isThisDuckingTrigger);
    }
    
    // Pause inactive audio
    audioPoolRef.current.forEach(({ element, clipId }) => {
      if (!activeClipIds.has(clipId) && !element.paused) {
        element.pause();
      }
    });
    
    // When not playing, pause all
    if (!isPlaying) {
      audioPoolRef.current.forEach(({ element }) => {
        if (!element.paused) element.pause();
      });
    }
  }, [playheadPosition, isPlaying, getActiveAudioClips, getAudioElement, syncAudio, isDuckingTriggerActive, ducking.triggerTrackId]);

  // Update volume for all audio elements when mixer settings change
  useEffect(() => {
    const isDuckingActive = isDuckingTriggerActive(playheadPosition);
    
    audioPoolRef.current.forEach(({ element, trackId }) => {
      const isThisDuckingTrigger = ducking.triggerTrackId === trackId;
      const effectiveVolume = getEffectiveVolume(trackId, isDuckingActive && !isThisDuckingTrigger);
      element.volume = masterMuted ? 0 : effectiveVolume;
    });
  }, [masterVolume, masterMuted, getEffectiveVolume, isDuckingTriggerActive, playheadPosition, ducking.triggerTrackId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      audioPoolRef.current.forEach(({ element }) => {
        element.pause();
        element.src = '';
      });
      audioPoolRef.current.clear();
    };
  }, []);

  return {
    getActiveAudioClips,
    isDuckingTriggerActive,
  };
}
