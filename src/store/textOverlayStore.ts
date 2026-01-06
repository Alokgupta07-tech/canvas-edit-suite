import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { TextOverlay, TextAnimation } from '@/types/textOverlay';
import { DEFAULT_TEXT_OVERLAY } from '@/types/textOverlay';

interface TextOverlayStore {
  overlays: TextOverlay[];
  selectedOverlayId: string | null;
  
  addOverlay: (startTime: number) => string;
  updateOverlay: (id: string, updates: Partial<TextOverlay>) => void;
  deleteOverlay: (id: string) => void;
  selectOverlay: (id: string | null) => void;
  duplicateOverlay: (id: string) => void;
  getOverlaysAtTime: (time: number) => TextOverlay[];
}

export const useTextOverlayStore = create<TextOverlayStore>((set, get) => ({
  overlays: [],
  selectedOverlayId: null,
  
  addOverlay: (startTime: number) => {
    const id = uuidv4();
    const newOverlay: TextOverlay = {
      ...DEFAULT_TEXT_OVERLAY,
      id,
      startTime,
    };
    
    set((state) => ({
      overlays: [...state.overlays, newOverlay],
      selectedOverlayId: id,
    }));
    
    return id;
  },
  
  updateOverlay: (id: string, updates: Partial<TextOverlay>) => {
    set((state) => ({
      overlays: state.overlays.map((o) =>
        o.id === id ? { ...o, ...updates } : o
      ),
    }));
  },
  
  deleteOverlay: (id: string) => {
    set((state) => ({
      overlays: state.overlays.filter((o) => o.id !== id),
      selectedOverlayId: state.selectedOverlayId === id ? null : state.selectedOverlayId,
    }));
  },
  
  selectOverlay: (id: string | null) => {
    set({ selectedOverlayId: id });
  },
  
  duplicateOverlay: (id: string) => {
    const overlay = get().overlays.find((o) => o.id === id);
    if (!overlay) return;
    
    const newId = uuidv4();
    const newOverlay: TextOverlay = {
      ...overlay,
      id: newId,
      startTime: overlay.startTime + overlay.duration,
    };
    
    set((state) => ({
      overlays: [...state.overlays, newOverlay],
      selectedOverlayId: newId,
    }));
  },
  
  getOverlaysAtTime: (time: number) => {
    return get().overlays.filter((o) => {
      const endTime = o.startTime + o.duration;
      return time >= o.startTime && time < endTime;
    });
  },
}));
