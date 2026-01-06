import { useRef, useEffect, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { useStore } from 'zustand';
import { IconButton } from '@/components/atoms/IconButton';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';
import { ExportDialog } from '@/components/organisms/ExportDialog';
import {
  Upload,
  Music,
  ZoomIn,
  ZoomOut,
  Scissors,
  Film,
  Settings,
  Undo2,
  Redo2,
  Save,
  FolderOpen,
} from 'lucide-react';
import {
  serializeProject,
  deserializeProject,
  downloadProjectFile,
  readProjectFile,
} from '@/lib/projectSerializer';

export function TopBar() {
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);

  const {
    addMediaFile,
    zoomLevel,
    setZoom,
    selectedClipId,
    splitClip,
    playheadPosition,
    clips,
    tracks,
    projectName,
    setProjectName,
    loadProject,
  } = useEditorStore();

  // Get temporal store for undo/redo
  const temporalStore = useEditorStore.temporal;
  const { undo, redo, pastStates, futureStates, clear } = useStore(temporalStore);
  
  const canUndo = pastStates.length > 0;
  const canRedo = futureStates.length > 0;

  const handleUndo = useCallback(() => {
    if (canUndo) undo();
  }, [canUndo, undo]);

  const handleRedo = useCallback(() => {
    if (canRedo) redo();
  }, [canRedo, redo]);

  const handleSave = useCallback(() => {
    const project = serializeProject(clips, tracks, playheadPosition, zoomLevel, projectName);
    downloadProjectFile(project);
    toast({
      title: 'Project saved',
      description: `${projectName}.vforge downloaded successfully`,
    });
  }, [clips, tracks, playheadPosition, zoomLevel, projectName]);

  const handleLoad = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      const projectData = await readProjectFile(file);
      const { clips: loadedClips, tracks: loadedTracks, playheadPosition: loadedPlayhead, zoomLevel: loadedZoom } = deserializeProject(projectData);
      
      loadProject(loadedClips, loadedTracks, loadedPlayhead, loadedZoom);
      setProjectName(projectData.name);
      clear(); // Clear undo history after loading
      
      toast({
        title: 'Project loaded',
        description: `${projectData.name} loaded successfully`,
      });
    } catch (error) {
      toast({
        title: 'Failed to load project',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    }
    
    e.target.value = '';
  }, [loadProject, setProjectName, clear]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'y') {
        e.preventDefault();
        handleRedo();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'o') {
        e.preventDefault();
        projectInputRef.current?.click();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo, handleSave]);

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file) => {
        if (file.type.startsWith('video/')) {
          addMediaFile(file);
        }
      });
    }
    e.target.value = '';
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file) => {
        if (file.type.startsWith('audio/')) {
          addMediaFile(file);
        }
      });
    }
    e.target.value = '';
  };

  const handleSplit = () => {
    if (selectedClipId) {
      splitClip(selectedClipId, playheadPosition);
    }
  };

  return (
    <header className="h-12 bg-card border-b border-border flex items-center justify-between px-4">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Film className="w-5 h-5 text-primary" />
          <span className="font-semibold text-base tracking-tight">VideoForge</span>
        </div>
        
        <Separator orientation="vertical" className="h-5 mx-2" />
        
        <span className="text-sm text-muted-foreground">{projectName}.vforge</span>
      </div>

      <div className="flex items-center gap-1">
        {/* File inputs */}
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          multiple
          className="hidden"
          onChange={handleVideoUpload}
        />
        <input
          ref={audioInputRef}
          type="file"
          accept="audio/*"
          multiple
          className="hidden"
          onChange={handleAudioUpload}
        />
        <input
          ref={projectInputRef}
          type="file"
          accept=".vforge,.json"
          className="hidden"
          onChange={handleLoad}
        />
        
        <button
          onClick={() => videoInputRef.current?.click()}
          className="h-8 px-3 text-sm flex items-center gap-1.5 rounded-md hover:bg-secondary transition-colors"
        >
          <Upload className="w-4 h-4" />
          Video
        </button>
        
        <button
          onClick={() => audioInputRef.current?.click()}
          className="h-8 px-3 text-sm flex items-center gap-1.5 rounded-md hover:bg-secondary transition-colors"
        >
          <Music className="w-4 h-4" />
          Audio
        </button>

        <Separator orientation="vertical" className="h-5 mx-2" />

        {/* Edit tools */}
        <IconButton 
          icon={Undo2} 
          title="Undo (Ctrl+Z)" 
          onClick={handleUndo}
          disabled={!canUndo}
        />
        <IconButton 
          icon={Redo2} 
          title="Redo (Ctrl+Shift+Z)" 
          onClick={handleRedo}
          disabled={!canRedo}
        />
        
        <IconButton
          icon={Scissors}
          onClick={handleSplit}
          disabled={!selectedClipId}
          title="Split clip at playhead (S)"
        />

        <Separator orientation="vertical" className="h-5 mx-2" />

        {/* Zoom controls */}
        <IconButton
          icon={ZoomOut}
          onClick={() => setZoom(zoomLevel - 10)}
          disabled={zoomLevel <= 10}
          title="Zoom out"
        />
        <span className="text-xs text-muted-foreground w-10 text-center font-mono">
          {Math.round((zoomLevel / 50) * 100)}%
        </span>
        <IconButton
          icon={ZoomIn}
          onClick={() => setZoom(zoomLevel + 10)}
          disabled={zoomLevel >= 200}
          title="Zoom in"
        />
      </div>

      <div className="flex items-center gap-2">
        <IconButton 
          icon={FolderOpen} 
          title="Open project (Ctrl+O)" 
          onClick={() => projectInputRef.current?.click()}
        />
        <IconButton 
          icon={Save} 
          title="Save project (Ctrl+S)" 
          onClick={handleSave}
        />
        <IconButton icon={Settings} title="Settings" />
        
        <Separator orientation="vertical" className="h-5 mx-2" />
        
        <ExportDialog />
      </div>
    </header>
  );
}
