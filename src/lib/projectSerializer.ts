import type { Clip, Track } from '@/types/editor';

export interface ProjectData {
  version: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  timeline: {
    clips: SerializedClip[];
    tracks: Track[];
    playheadPosition: number;
    zoomLevel: number;
  };
}

// Serialized clip without runtime-only data
interface SerializedClip {
  id: string;
  mediaId: string;
  trackIndex: number;
  type: 'video' | 'audio';
  name: string;
  startTime: number;
  endTime: number;
  position: number;
  duration: number;
  // Reference to original media file name for re-linking
  mediaFileName?: string;
}

export function serializeProject(
  clips: Clip[],
  tracks: Track[],
  playheadPosition: number,
  zoomLevel: number,
  projectName: string = 'Untitled_project'
): ProjectData {
  const serializedClips: SerializedClip[] = clips.map((clip) => ({
    id: clip.id,
    mediaId: clip.mediaId,
    trackIndex: clip.trackIndex,
    type: clip.type,
    name: clip.name,
    startTime: clip.startTime,
    endTime: clip.endTime,
    position: clip.position,
    duration: clip.duration,
  }));

  return {
    version: '1.0.0',
    name: projectName,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    timeline: {
      clips: serializedClips,
      tracks,
      playheadPosition,
      zoomLevel,
    },
  };
}

export function deserializeProject(data: ProjectData): {
  clips: Clip[];
  tracks: Track[];
  playheadPosition: number;
  zoomLevel: number;
} {
  // Validate version
  if (!data.version || !data.timeline) {
    throw new Error('Invalid project file format');
  }

  const clips: Clip[] = data.timeline.clips.map((clip) => ({
    id: clip.id,
    mediaId: clip.mediaId,
    trackIndex: clip.trackIndex,
    type: clip.type,
    name: clip.name,
    startTime: clip.startTime,
    endTime: clip.endTime,
    position: clip.position,
    duration: clip.duration,
  }));

  return {
    clips,
    tracks: data.timeline.tracks,
    playheadPosition: data.timeline.playheadPosition,
    zoomLevel: data.timeline.zoomLevel,
  };
}

export function downloadProjectFile(project: ProjectData): void {
  const json = JSON.stringify(project, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name}.vforge`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function readProjectFile(file: File): Promise<ProjectData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content) as ProjectData;
        resolve(data);
      } catch (error) {
        reject(new Error('Failed to parse project file'));
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read project file'));
    };
    
    reader.readAsText(file);
  });
}
