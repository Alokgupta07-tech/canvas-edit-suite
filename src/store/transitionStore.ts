import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { Transition, TransitionType } from '@/lib/transitions';

interface TransitionStore {
  transitions: Transition[];
  
  // Actions
  addTransition: (clipAId: string, clipBId: string, type: TransitionType, duration?: number) => void;
  updateTransition: (id: string, updates: Partial<Omit<Transition, 'id'>>) => void;
  removeTransition: (id: string) => void;
  getTransitionBetweenClips: (clipAId: string, clipBId: string) => Transition | undefined;
  getTransitionsForClip: (clipId: string) => Transition[];
  clearTransitions: () => void;
}

export const useTransitionStore = create<TransitionStore>((set, get) => ({
  transitions: [],
  
  addTransition: (clipAId, clipBId, type, duration = 0.5) => {
    // Remove existing transition between these clips
    set((state) => ({
      transitions: state.transitions.filter(
        (t) => !(t.clipAId === clipAId && t.clipBId === clipBId)
      ),
    }));
    
    if (type === 'none') return;
    
    const transition: Transition = {
      id: uuidv4(),
      type,
      duration,
      clipAId,
      clipBId,
    };
    
    set((state) => ({
      transitions: [...state.transitions, transition],
    }));
  },
  
  updateTransition: (id, updates) => {
    set((state) => ({
      transitions: state.transitions.map((t) =>
        t.id === id ? { ...t, ...updates } : t
      ),
    }));
  },
  
  removeTransition: (id) => {
    set((state) => ({
      transitions: state.transitions.filter((t) => t.id !== id),
    }));
  },
  
  getTransitionBetweenClips: (clipAId, clipBId) => {
    return get().transitions.find(
      (t) => t.clipAId === clipAId && t.clipBId === clipBId
    );
  },
  
  getTransitionsForClip: (clipId) => {
    return get().transitions.filter(
      (t) => t.clipAId === clipId || t.clipBId === clipId
    );
  },
  
  clearTransitions: () => {
    set({ transitions: [] });
  },
}));

export const useTransitions = () => useTransitionStore((s) => s.transitions);
