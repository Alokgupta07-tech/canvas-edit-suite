// Keyframe types for animating effect properties over time

export type EasingType = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';

export interface Keyframe {
  id: string;
  time: number; // Time in seconds relative to clip position
  value: number;
  easing: EasingType;
}

export interface KeyframeTrack {
  id: string;
  clipId: string;
  property: string; // e.g., 'blur', 'exposure', 'brightness'
  keyframes: Keyframe[];
}

// All animatable effect properties
export const ANIMATABLE_PROPERTIES = [
  'blur',
  'sharpen',
  'vignette',
  'exposure',
  'highlights',
  'shadows',
  'temperature',
  'tint',
  'fade',
  'grain',
  'brightness',
  'contrast',
  'saturation',
] as const;

export type AnimatableProperty = typeof ANIMATABLE_PROPERTIES[number];
