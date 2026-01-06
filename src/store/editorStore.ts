import { create } from 'zustand';
import { temporal } from 'zundo';
import { v4 as uuidv4 } from 'uuid';
import type { EditorStore, MediaFile, Clip, Track, MediaType } from '@/types/editor';
import { extractWaveform } from '@/lib/waveform';

// State that should be tracked for undo/redo (timeline-related only)
interface TemporalState {
  clips: Clip[];
  tracks: Track[];
}

// Helper to generate video thumbnail
const generateThumbnail = (file: File, video: HTMLVideoElement): Promise<string> => {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 90;
    const ctx = canvas.getContext('2d');
    
    const handleSeeked = () => {
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      } else {
        resolve('');
      }
      video.removeEventListener('seeked', handleSeeked);
    };
    
    video.addEventListener('seeked', handleSeeked);
    video.currentTime = 1;
  });
};

// Helper to get media duration
const getMediaDuration = (file: File): Promise<{ duration: number; thumbnail?: string }> => {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    
    if (file.type.startsWith('video/')) {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.src = url;
      
      video.onloadedmetadata = async () => {
        const duration = video.duration;
        const thumbnail = await generateThumbnail(file, video);
        URL.revokeObjectURL(url);
        resolve({ duration, thumbnail });
      };
      
      video.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({ duration: 0 });
      };
    } else if (file.type.startsWith('audio/')) {
      const audio = document.createElement('audio');
      audio.preload = 'metadata';
      audio.src = url;
      
      audio.onloadedmetadata = () => {
        const duration = audio.duration;
        URL.revokeObjectURL(url);
        resolve({ duration });
      };
      
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({ duration: 0 });
      };
    } else {
      URL.revokeObjectURL(url);
      resolve({ duration: 0 });
    }
  });
};

// Default tracks
const defaultTracks: Track[] = [
  { id: 'v1', name: 'Video 1', type: 'video', index: 0, muted: false, locked: false },
  { id: 'v2', name: 'Video 2', type: 'video', index: 1, muted: false, locked: false },
  { id: 'a1', name: 'Audio 1', type: 'audio', index: 2, muted: false, locked: false },
  { id: 'a2', name: 'Audio 2', type: 'audio', index: 3, muted: false, locked: false },
];

export const useEditorStore = create<EditorStore>()(
  temporal(
    (set, get) => ({
  // === TimelineStore State ===
  clips: [],
  playheadPosition: 0,
  zoomLevel: 50, // pixels per second
  selectedClipId: null,
  
  // === Extended State ===
  mediaFiles: [],
  tracks: defaultTracks,
  isPlaying: false,
  projectName: 'Untitled_project',

  // === TimelineStore Actions ===
  addClip: (clip: Clip) => {
    set((state) => ({
      clips: [...state.clips, clip],
    }));
  },

  moveClip: (id: string, newPosition: number, newTrack: number) => {
    set((state) => ({
      clips: state.clips.map((clip) =>
        clip.id === id
          ? { ...clip, position: Math.max(0, newPosition), trackIndex: newTrack }
          : clip
      ),
    }));
  },

  deleteClip: (id: string) => {
    set((state) => ({
      clips: state.clips.filter((c) => c.id !== id),
      selectedClipId: state.selectedClipId === id ? null : state.selectedClipId,
    }));
  },

  setPlayhead: (position: number) => {
    set({ playheadPosition: Math.max(0, position) });
  },

  setZoom: (level: number) => {
    set({ zoomLevel: Math.max(10, Math.min(200, level)) });
  },

  selectClip: (id: string | null) => {
    set({ selectedClipId: id });
  },

  // === Media Actions ===
  addMediaFile: async (file: File) => {
    const type: MediaType = file.type.startsWith('video/') ? 'video' : 'audio';
    const { duration, thumbnail } = await getMediaDuration(file);
    const url = URL.createObjectURL(file);
    
    let waveform;
    if (type === 'audio') {
      try {
        waveform = await extractWaveform(file);
      } catch (e) {
        console.warn('Could not extract waveform:', e);
      }
    }
    
    const mediaFile: MediaFile = {
      id: uuidv4(),
      name: file.name,
      type,
      duration,
      size: file.size,
      url,
      thumbnail,
      waveform,
      file,
    };
    
    set((state) => ({
      mediaFiles: [...state.mediaFiles, mediaFile],
    }));
  },

  removeMediaFile: (id: string) => {
    const state = get();
    const media = state.mediaFiles.find((m) => m.id === id);
    if (media) {
      URL.revokeObjectURL(media.url);
    }
    
    set((state) => ({
      mediaFiles: state.mediaFiles.filter((m) => m.id !== id),
      clips: state.clips.filter((c) => c.mediaId !== id),
    }));
  },

  getMediaFile: (id: string) => {
    return get().mediaFiles.find((m) => m.id === id);
  },

  // === Extended Clip Actions ===
  splitClip: (id: string, splitTime: number) => {
    const state = get();
    const clip = state.clips.find((c) => c.id === id);
    if (!clip) return;
    
    const relativeTime = splitTime - clip.position;
    const mediaSplitTime = clip.startTime + relativeTime;
    
    if (mediaSplitTime <= clip.startTime || mediaSplitTime >= clip.endTime) return;
    
    const leftClip: Clip = {
      ...clip,
      id: uuidv4(),
      endTime: mediaSplitTime,
      duration: mediaSplitTime - clip.startTime,
    };
    
    const rightClip: Clip = {
      ...clip,
      id: uuidv4(),
      startTime: mediaSplitTime,
      position: splitTime,
      duration: clip.endTime - mediaSplitTime,
    };
    
    set((state) => ({
      clips: [
        ...state.clips.filter((c) => c.id !== id),
        leftClip,
        rightClip,
      ],
      selectedClipId: null,
    }));
  },

  trimClip: (id: string, edge: 'left' | 'right', deltaTime: number) => {
    const state = get();
    const clip = state.clips.find((c) => c.id === id);
    if (!clip) return;
    
    if (edge === 'left') {
      const newStartTime = Math.max(0, clip.startTime + deltaTime);
      const newPosition = clip.position + deltaTime;
      if (newStartTime < clip.endTime && newPosition >= 0) {
        set((state) => ({
          clips: state.clips.map((c) =>
            c.id === id
              ? {
                  ...c,
                  startTime: newStartTime,
                  position: newPosition,
                  duration: c.endTime - newStartTime,
                }
              : c
          ),
        }));
      }
    } else {
      const media = get().getMediaFile(clip.mediaId);
      if (media) {
        const newEndTime = Math.min(media.duration, clip.endTime + deltaTime);
        if (newEndTime > clip.startTime) {
          set((state) => ({
            clips: state.clips.map((c) =>
              c.id === id
                ? { ...c, endTime: newEndTime, duration: newEndTime - c.startTime }
                : c
            ),
          }));
        }
      }
    }
  },

  // === Track Actions ===
  addTrack: (type: MediaType) => {
    const state = get();
    const tracksOfType = state.tracks.filter((t) => t.type === type);
    const newIndex = Math.max(...state.tracks.map((t) => t.index), -1) + 1;
    
    const track: Track = {
      id: uuidv4(),
      name: `${type === 'video' ? 'Video' : 'Audio'} ${tracksOfType.length + 1}`,
      type,
      index: newIndex,
      muted: false,
      locked: false,
    };
    
    set((state) => ({
      tracks: [...state.tracks, track],
    }));
  },

  removeTrack: (index: number) => {
    set((state) => ({
      tracks: state.tracks.filter((t) => t.index !== index),
      clips: state.clips.filter((c) => c.trackIndex !== index),
    }));
  },

  // === Playback Actions ===
  togglePlayback: () => {
    set((state) => ({ isPlaying: !state.isPlaying }));
  },

  setIsPlaying: (isPlaying: boolean) => {
    set({ isPlaying });
  },

  // === Project Actions ===
  setProjectName: (name: string) => {
    set({ projectName: name });
  },

  loadProject: (clips, tracks, playheadPosition, zoomLevel) => {
    set({
      clips,
      tracks,
      playheadPosition,
      zoomLevel,
      selectedClipId: null,
      isPlaying: false,
    });
  },

  // === Computed ===
  getTimelineDuration: () => {
    const state = get();
    const clips = state.clips;
    if (clips.length === 0) return 30;
    return Math.max(...clips.map((c) => c.position + c.duration), 30);
  },
}),
    {
      // Only track clips and tracks for undo/redo
      partialize: (state): TemporalState => ({
        clips: state.clips,
        tracks: state.tracks,
      }),
      // Limit history to prevent memory issues
      limit: 50,
      // Equality function to prevent duplicate history entries
      equality: (pastState, currentState) =>
        JSON.stringify(pastState) === JSON.stringify(currentState),
    }
  )
);

// Selector hooks for optimized re-renders
export const useClips = () => useEditorStore((s) => s.clips);
export const usePlayheadPosition = () => useEditorStore((s) => s.playheadPosition);
export const useZoomLevel = () => useEditorStore((s) => s.zoomLevel);
export const useSelectedClipId = () => useEditorStore((s) => s.selectedClipId);
export const useIsPlaying = () => useEditorStore((s) => s.isPlaying);

// Temporal store for undo/redo
export const useTemporalStore = () => useEditorStore.temporal;

// Undo/Redo hooks
export const useUndo = () => {
  const temporal = useEditorStore.temporal;
  return {
    undo: temporal.getState().undo,
    canUndo: temporal.getState().pastStates.length > 0,
  };
};

export const useRedo = () => {
  const temporal = useEditorStore.temporal;
  return {
    redo: temporal.getState().redo,
    canRedo: temporal.getState().futureStates.length > 0,
  };
};
