// Transition types and utilities

export type TransitionType = 'none' | 'fade' | 'dissolve' | 'slideLeft' | 'slideRight' | 'slideUp' | 'slideDown' | 'wipe';

export interface Transition {
  id: string;
  type: TransitionType;
  duration: number; // In seconds
  clipAId: string; // Outgoing clip
  clipBId: string; // Incoming clip
}

export interface TransitionPreset {
  type: TransitionType;
  name: string;
  icon: string;
  defaultDuration: number;
}

export const TRANSITION_PRESETS: TransitionPreset[] = [
  { type: 'none', name: 'None', icon: '✕', defaultDuration: 0 },
  { type: 'fade', name: 'Fade', icon: '◐', defaultDuration: 0.5 },
  { type: 'dissolve', name: 'Dissolve', icon: '◑', defaultDuration: 0.5 },
  { type: 'slideLeft', name: 'Slide Left', icon: '←', defaultDuration: 0.5 },
  { type: 'slideRight', name: 'Slide Right', icon: '→', defaultDuration: 0.5 },
  { type: 'slideUp', name: 'Slide Up', icon: '↑', defaultDuration: 0.5 },
  { type: 'slideDown', name: 'Slide Down', icon: '↓', defaultDuration: 0.5 },
  { type: 'wipe', name: 'Wipe', icon: '▶', defaultDuration: 0.5 },
];

/**
 * Calculate transition progress (0 to 1) based on current time
 */
export function getTransitionProgress(
  currentTime: number,
  transitionStart: number,
  duration: number
): number {
  if (duration <= 0) return 1;
  const elapsed = currentTime - transitionStart;
  return Math.max(0, Math.min(1, elapsed / duration));
}

/**
 * Apply easing to transition progress
 */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Render transition effect on canvas
 */
export function renderTransition(
  ctx: CanvasRenderingContext2D,
  type: TransitionType,
  progress: number,
  clipAFrame: ImageBitmap | HTMLVideoElement | null,
  clipBFrame: ImageBitmap | HTMLVideoElement | null,
  width: number,
  height: number
): void {
  const easedProgress = easeInOutCubic(progress);
  
  // Clear canvas
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  
  switch (type) {
    case 'fade':
      // Draw clip A with fading opacity
      if (clipAFrame) {
        ctx.globalAlpha = 1 - easedProgress;
        ctx.drawImage(clipAFrame, 0, 0, width, height);
      }
      // Draw clip B with increasing opacity
      if (clipBFrame) {
        ctx.globalAlpha = easedProgress;
        ctx.drawImage(clipBFrame, 0, 0, width, height);
      }
      ctx.globalAlpha = 1;
      break;
      
    case 'dissolve':
      // Similar to fade but with cross-dissolve
      if (clipAFrame) {
        ctx.globalAlpha = 1 - easedProgress * 0.7;
        ctx.drawImage(clipAFrame, 0, 0, width, height);
      }
      if (clipBFrame) {
        ctx.globalAlpha = easedProgress;
        ctx.drawImage(clipBFrame, 0, 0, width, height);
      }
      ctx.globalAlpha = 1;
      break;
      
    case 'slideLeft':
      if (clipAFrame) {
        ctx.drawImage(clipAFrame, -width * easedProgress, 0, width, height);
      }
      if (clipBFrame) {
        ctx.drawImage(clipBFrame, width * (1 - easedProgress), 0, width, height);
      }
      break;
      
    case 'slideRight':
      if (clipAFrame) {
        ctx.drawImage(clipAFrame, width * easedProgress, 0, width, height);
      }
      if (clipBFrame) {
        ctx.drawImage(clipBFrame, -width * (1 - easedProgress), 0, width, height);
      }
      break;
      
    case 'slideUp':
      if (clipAFrame) {
        ctx.drawImage(clipAFrame, 0, -height * easedProgress, width, height);
      }
      if (clipBFrame) {
        ctx.drawImage(clipBFrame, 0, height * (1 - easedProgress), width, height);
      }
      break;
      
    case 'slideDown':
      if (clipAFrame) {
        ctx.drawImage(clipAFrame, 0, height * easedProgress, width, height);
      }
      if (clipBFrame) {
        ctx.drawImage(clipBFrame, 0, -height * (1 - easedProgress), width, height);
      }
      break;
      
    case 'wipe':
      // Horizontal wipe
      if (clipAFrame) {
        ctx.drawImage(clipAFrame, 0, 0, width, height);
      }
      if (clipBFrame) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width * easedProgress, height);
        ctx.clip();
        ctx.drawImage(clipBFrame, 0, 0, width, height);
        ctx.restore();
      }
      break;
      
    default:
      // No transition - just draw clip B (or A if B not available)
      if (clipBFrame) {
        ctx.drawImage(clipBFrame, 0, 0, width, height);
      } else if (clipAFrame) {
        ctx.drawImage(clipAFrame, 0, 0, width, height);
      }
  }
}
