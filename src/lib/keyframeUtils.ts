import type { Keyframe, EasingType } from '@/types/keyframes';

// Easing functions
const easingFunctions: Record<EasingType, (t: number) => number> = {
  linear: (t) => t,
  easeIn: (t) => t * t,
  easeOut: (t) => t * (2 - t),
  easeInOut: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
};

/**
 * Interpolate between keyframes to get value at a specific time
 */
export function interpolateKeyframes(
  keyframes: Keyframe[],
  time: number,
  defaultValue: number = 0
): number {
  if (keyframes.length === 0) return defaultValue;
  
  // Sort keyframes by time
  const sorted = [...keyframes].sort((a, b) => a.time - b.time);
  
  // If before first keyframe, return first value
  if (time <= sorted[0].time) return sorted[0].value;
  
  // If after last keyframe, return last value
  if (time >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].value;
  
  // Find the two keyframes to interpolate between
  let prev = sorted[0];
  let next = sorted[1];
  
  for (let i = 0; i < sorted.length - 1; i++) {
    if (time >= sorted[i].time && time <= sorted[i + 1].time) {
      prev = sorted[i];
      next = sorted[i + 1];
      break;
    }
  }
  
  // Calculate interpolation factor
  const duration = next.time - prev.time;
  const elapsed = time - prev.time;
  const t = duration > 0 ? elapsed / duration : 0;
  
  // Apply easing
  const easedT = easingFunctions[prev.easing](t);
  
  // Linear interpolation with easing
  return prev.value + (next.value - prev.value) * easedT;
}

/**
 * Get all effect values at a specific time for a clip
 */
export function getEffectsAtTime(
  keyframeTracks: Map<string, Keyframe[]>,
  time: number,
  defaults: Record<string, number>
): Record<string, number> {
  const result: Record<string, number> = { ...defaults };
  
  for (const [property, keyframes] of keyframeTracks) {
    result[property] = interpolateKeyframes(keyframes, time, defaults[property] || 0);
  }
  
  return result;
}

/**
 * Format time as MM:SS.ms
 */
export function formatKeyframeTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}
