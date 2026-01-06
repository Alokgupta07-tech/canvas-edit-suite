import type { WaveformData } from '@/lib/waveform';

export type MediaType = 'video' | 'audio';

export interface MediaFile {
  id: string;
  name: string;
  type: MediaType;
  duration: number;
  size: number;
  url: string;
  thumbnail?: string;
  waveform?: WaveformData;
  file: File;
}

// Core Clip interface as per architecture
export interface Clip {
  id: string;
  mediaId: string;
  trackIndex: number;
  type: MediaType;
  name: string;
  startTime: number; // Start time within source media (for trimming)
  endTime: number; // End time within source media (for trimming)
  position: number; // Position on timeline (in seconds)
  duration: number; // Computed: endTime - startTime
}

export interface Track {
  id: string;
  name: string;
  type: MediaType;
  index: number;
  muted: boolean;
  locked: boolean;
}

// TimelineStore interface as per architecture diagram
export interface TimelineStore {
  // State
  clips: Clip[];
  playheadPosition: number;
  zoomLevel: number;
  selectedClipId: string | null;
  
  // Actions
  addClip: (clip: Clip) => void;
  moveClip: (id: string, newPosition: number, newTrack: number) => void;
  deleteClip: (id: string) => void;
  setPlayhead: (position: number) => void;
  setZoom: (level: number) => void;
  selectClip: (id: string | null) => void;
}

// Extended EditorStore (combines TimelineStore with media management)
export interface EditorStore extends TimelineStore {
  // Media management
  mediaFiles: MediaFile[];
  tracks: Track[];
  
  // Playback state
  isPlaying: boolean;
  
  // Project state
  projectName: string;
  
  // Media actions
  addMediaFile: (file: File) => Promise<void>;
  removeMediaFile: (id: string) => void;
  getMediaFile: (id: string) => MediaFile | undefined;
  
  // Clip actions (extended)
  splitClip: (id: string, splitTime: number) => void;
  trimClip: (id: string, edge: 'left' | 'right', deltaTime: number) => void;
  
  // Track actions
  addTrack: (type: MediaType) => void;
  removeTrack: (index: number) => void;
  
  // Playback actions
  togglePlayback: () => void;
  setIsPlaying: (isPlaying: boolean) => void;
  
  // Project actions
  setProjectName: (name: string) => void;
  loadProject: (clips: Clip[], tracks: Track[], playheadPosition: number, zoomLevel: number) => void;
  
  // Computed
  getTimelineDuration: () => number;
}

// Effects state for video clips
export interface ClipEffects {
  brightness: number;
  contrast: number;
  saturation: number;
}

// Transform state for clips
export interface ClipTransform {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scale: number;
}
