import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { Keyframe, KeyframeTrack, EasingType, AnimatableProperty } from '@/types/keyframes';

interface KeyframeStore {
  // State: Map of clipId -> property -> keyframes
  keyframeTracks: KeyframeTrack[];
  selectedKeyframeId: string | null;
  
  // Actions
  addKeyframe: (clipId: string, property: AnimatableProperty, time: number, value: number, easing?: EasingType) => void;
  updateKeyframe: (trackId: string, keyframeId: string, updates: Partial<Omit<Keyframe, 'id'>>) => void;
  deleteKeyframe: (trackId: string, keyframeId: string) => void;
  selectKeyframe: (id: string | null) => void;
  
  // Getters
  getKeyframesForClip: (clipId: string) => KeyframeTrack[];
  getKeyframesForProperty: (clipId: string, property: string) => Keyframe[];
  hasKeyframes: (clipId: string, property: string) => boolean;
  
  // Bulk actions
  clearKeyframesForClip: (clipId: string) => void;
  duplicateKeyframes: (fromClipId: string, toClipId: string) => void;
}

export const useKeyframeStore = create<KeyframeStore>((set, get) => ({
  keyframeTracks: [],
  selectedKeyframeId: null,
  
  addKeyframe: (clipId, property, time, value, easing = 'linear') => {
    set((state) => {
      // Find existing track or create new one
      let track = state.keyframeTracks.find(
        (t) => t.clipId === clipId && t.property === property
      );
      
      if (track) {
        // Check if keyframe at this time already exists
        const existingIndex = track.keyframes.findIndex(
          (k) => Math.abs(k.time - time) < 0.01
        );
        
        const newKeyframe: Keyframe = {
          id: uuidv4(),
          time,
          value,
          easing,
        };
        
        const updatedKeyframes = existingIndex >= 0
          ? track.keyframes.map((k, i) => i === existingIndex ? newKeyframe : k)
          : [...track.keyframes, newKeyframe];
        
        return {
          keyframeTracks: state.keyframeTracks.map((t) =>
            t.id === track!.id
              ? { ...t, keyframes: updatedKeyframes }
              : t
          ),
        };
      } else {
        // Create new track
        const newTrack: KeyframeTrack = {
          id: uuidv4(),
          clipId,
          property,
          keyframes: [{
            id: uuidv4(),
            time,
            value,
            easing,
          }],
        };
        
        return {
          keyframeTracks: [...state.keyframeTracks, newTrack],
        };
      }
    });
  },
  
  updateKeyframe: (trackId, keyframeId, updates) => {
    set((state) => ({
      keyframeTracks: state.keyframeTracks.map((track) =>
        track.id === trackId
          ? {
              ...track,
              keyframes: track.keyframes.map((k) =>
                k.id === keyframeId ? { ...k, ...updates } : k
              ),
            }
          : track
      ),
    }));
  },
  
  deleteKeyframe: (trackId, keyframeId) => {
    set((state) => {
      const updatedTracks = state.keyframeTracks.map((track) =>
        track.id === trackId
          ? { ...track, keyframes: track.keyframes.filter((k) => k.id !== keyframeId) }
          : track
      ).filter((track) => track.keyframes.length > 0); // Remove empty tracks
      
      return {
        keyframeTracks: updatedTracks,
        selectedKeyframeId: state.selectedKeyframeId === keyframeId ? null : state.selectedKeyframeId,
      };
    });
  },
  
  selectKeyframe: (id) => {
    set({ selectedKeyframeId: id });
  },
  
  getKeyframesForClip: (clipId) => {
    return get().keyframeTracks.filter((t) => t.clipId === clipId);
  },
  
  getKeyframesForProperty: (clipId, property) => {
    const track = get().keyframeTracks.find(
      (t) => t.clipId === clipId && t.property === property
    );
    return track?.keyframes || [];
  },
  
  hasKeyframes: (clipId, property) => {
    return get().keyframeTracks.some(
      (t) => t.clipId === clipId && t.property === property && t.keyframes.length > 0
    );
  },
  
  clearKeyframesForClip: (clipId) => {
    set((state) => ({
      keyframeTracks: state.keyframeTracks.filter((t) => t.clipId !== clipId),
    }));
  },
  
  duplicateKeyframes: (fromClipId, toClipId) => {
    const state = get();
    const sourceTracks = state.keyframeTracks.filter((t) => t.clipId === fromClipId);
    
    const newTracks: KeyframeTrack[] = sourceTracks.map((track) => ({
      id: uuidv4(),
      clipId: toClipId,
      property: track.property,
      keyframes: track.keyframes.map((k) => ({
        ...k,
        id: uuidv4(),
      })),
    }));
    
    set((state) => ({
      keyframeTracks: [...state.keyframeTracks, ...newTracks],
    }));
  },
}));

// Selectors
export const useKeyframeTracks = () => useKeyframeStore((s) => s.keyframeTracks);
export const useSelectedKeyframeId = () => useKeyframeStore((s) => s.selectedKeyframeId);
