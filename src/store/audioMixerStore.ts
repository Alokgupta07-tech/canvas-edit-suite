import { create } from 'zustand';

interface TrackMixSettings {
  volume: number; // 0-1
  pan: number; // -1 to 1
  muted: boolean;
  solo: boolean;
}

interface AudioDuckingSettings {
  enabled: boolean;
  threshold: number; // 0-1, volume level that triggers ducking
  reduction: number; // 0-1, how much to reduce other tracks
  attackTime: number; // seconds
  releaseTime: number; // seconds
  triggerTrackId: string | null; // Track that triggers ducking (usually voiceover)
}

interface AudioMixerStore {
  trackSettings: Record<string, TrackMixSettings>;
  masterVolume: number;
  masterMuted: boolean;
  ducking: AudioDuckingSettings;
  
  // Actions
  setTrackVolume: (trackId: string, volume: number) => void;
  setTrackPan: (trackId: string, pan: number) => void;
  setTrackMuted: (trackId: string, muted: boolean) => void;
  setTrackSolo: (trackId: string, solo: boolean) => void;
  setMasterVolume: (volume: number) => void;
  setMasterMuted: (muted: boolean) => void;
  getTrackSettings: (trackId: string) => TrackMixSettings;
  setDuckingEnabled: (enabled: boolean) => void;
  setDuckingTriggerTrack: (trackId: string | null) => void;
  setDuckingSettings: (settings: Partial<AudioDuckingSettings>) => void;
  getEffectiveVolume: (trackId: string, isActiveVoiceover: boolean) => number;
  initializeTrack: (trackId: string) => void;
}

const defaultTrackSettings: TrackMixSettings = {
  volume: 1,
  pan: 0,
  muted: false,
  solo: false,
};

const defaultDuckingSettings: AudioDuckingSettings = {
  enabled: false,
  threshold: 0.1,
  reduction: 0.3,
  attackTime: 0.1,
  releaseTime: 0.5,
  triggerTrackId: null,
};

export const useAudioMixerStore = create<AudioMixerStore>((set, get) => ({
  trackSettings: {},
  masterVolume: 1,
  masterMuted: false,
  ducking: defaultDuckingSettings,
  
  setTrackVolume: (trackId: string, volume: number) => {
    set((state) => ({
      trackSettings: {
        ...state.trackSettings,
        [trackId]: {
          ...state.trackSettings[trackId] || defaultTrackSettings,
          volume: Math.max(0, Math.min(1, volume)),
        },
      },
    }));
  },
  
  setTrackPan: (trackId: string, pan: number) => {
    set((state) => ({
      trackSettings: {
        ...state.trackSettings,
        [trackId]: {
          ...state.trackSettings[trackId] || defaultTrackSettings,
          pan: Math.max(-1, Math.min(1, pan)),
        },
      },
    }));
  },
  
  setTrackMuted: (trackId: string, muted: boolean) => {
    set((state) => ({
      trackSettings: {
        ...state.trackSettings,
        [trackId]: {
          ...state.trackSettings[trackId] || defaultTrackSettings,
          muted,
        },
      },
    }));
  },
  
  setTrackSolo: (trackId: string, solo: boolean) => {
    set((state) => ({
      trackSettings: {
        ...state.trackSettings,
        [trackId]: {
          ...state.trackSettings[trackId] || defaultTrackSettings,
          solo,
        },
      },
    }));
  },
  
  setMasterVolume: (volume: number) => {
    set({ masterVolume: Math.max(0, Math.min(1, volume)) });
  },
  
  setMasterMuted: (muted: boolean) => {
    set({ masterMuted: muted });
  },
  
  getTrackSettings: (trackId: string) => {
    return get().trackSettings[trackId] || defaultTrackSettings;
  },
  
  setDuckingEnabled: (enabled: boolean) => {
    set((state) => ({
      ducking: { ...state.ducking, enabled },
    }));
  },
  
  setDuckingTriggerTrack: (trackId: string | null) => {
    set((state) => ({
      ducking: { ...state.ducking, triggerTrackId: trackId },
    }));
  },
  
  setDuckingSettings: (settings: Partial<AudioDuckingSettings>) => {
    set((state) => ({
      ducking: { ...state.ducking, ...settings },
    }));
  },
  
  getEffectiveVolume: (trackId: string, isActiveVoiceover: boolean) => {
    const state = get();
    const settings = state.trackSettings[trackId] || defaultTrackSettings;
    const { ducking, masterVolume, masterMuted } = state;
    
    if (masterMuted || settings.muted) return 0;
    
    // Check for solo - if any track is solo'd, only those tracks play
    const hasSoloTracks = Object.values(state.trackSettings).some((s) => s.solo);
    if (hasSoloTracks && !settings.solo) return 0;
    
    let volume = settings.volume * masterVolume;
    
    // Apply ducking if enabled and this is not the trigger track
    if (ducking.enabled && ducking.triggerTrackId && trackId !== ducking.triggerTrackId && isActiveVoiceover) {
      volume *= ducking.reduction;
    }
    
    return volume;
  },
  
  initializeTrack: (trackId: string) => {
    const state = get();
    if (!state.trackSettings[trackId]) {
      set((state) => ({
        trackSettings: {
          ...state.trackSettings,
          [trackId]: { ...defaultTrackSettings },
        },
      }));
    }
  },
}));
