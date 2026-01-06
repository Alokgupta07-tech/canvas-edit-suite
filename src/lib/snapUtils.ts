import type { Clip } from '@/types/editor';

export interface SnapPoint {
  position: number;
  type: 'clip-start' | 'clip-end' | 'playhead';
  clipId?: string;
}

export interface SnapResult {
  snappedPosition: number;
  snapPoint: SnapPoint | null;
}

const SNAP_THRESHOLD_PX = 10; // Pixels within which snapping occurs

export function getSnapPoints(
  clips: Clip[],
  playheadPosition: number,
  excludeClipId?: string
): SnapPoint[] {
  const points: SnapPoint[] = [];

  // Add playhead as snap point
  points.push({
    position: playheadPosition,
    type: 'playhead',
  });

  // Add clip edges as snap points
  clips.forEach((clip) => {
    if (clip.id === excludeClipId) return;

    points.push({
      position: clip.position,
      type: 'clip-start',
      clipId: clip.id,
    });

    points.push({
      position: clip.position + clip.duration,
      type: 'clip-end',
      clipId: clip.id,
    });
  });

  return points;
}

export function snapToPoints(
  position: number,
  duration: number,
  snapPoints: SnapPoint[],
  zoom: number,
  edge: 'start' | 'end' | 'both' = 'both'
): SnapResult {
  const thresholdTime = SNAP_THRESHOLD_PX / zoom;
  
  let closestSnap: SnapPoint | null = null;
  let closestDistance = Infinity;
  let snappedPosition = position;

  snapPoints.forEach((point) => {
    // Check start edge
    if (edge === 'start' || edge === 'both') {
      const distanceToStart = Math.abs(position - point.position);
      if (distanceToStart < thresholdTime && distanceToStart < closestDistance) {
        closestDistance = distanceToStart;
        closestSnap = point;
        snappedPosition = point.position;
      }
    }

    // Check end edge
    if (edge === 'end' || edge === 'both') {
      const endPosition = position + duration;
      const distanceToEnd = Math.abs(endPosition - point.position);
      if (distanceToEnd < thresholdTime && distanceToEnd < closestDistance) {
        closestDistance = distanceToEnd;
        closestSnap = point;
        snappedPosition = point.position - duration;
      }
    }
  });

  return {
    snappedPosition: Math.max(0, snappedPosition),
    snapPoint: closestSnap,
  };
}

export function getSnapIndicatorPosition(
  snapPoint: SnapPoint | null,
  zoom: number
): number | null {
  if (!snapPoint) return null;
  return snapPoint.position * zoom;
}
