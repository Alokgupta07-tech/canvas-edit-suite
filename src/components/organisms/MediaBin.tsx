import { useState } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { Film, Music, FolderOpen, Grid3X3 } from 'lucide-react';
import { IconButton } from '@/components/atoms/IconButton';
import { MediaItem } from '@/components/molecules/MediaItem';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { MediaFile } from '@/types/editor';

export function MediaBin() {
  const { mediaFiles, removeMediaFile } = useEditorStore();
  const [activeTab, setActiveTab] = useState('all');

  const handleDragStart = (e: React.DragEvent, media: MediaFile) => {
    e.dataTransfer.setData('application/json', JSON.stringify({
      type: 'media',
      mediaId: media.id,
      mediaType: media.type,
    }));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const filteredMedia = mediaFiles.filter((m) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'video') return m.type === 'video';
    if (activeTab === 'audio') return m.type === 'audio';
    return true;
  });

  const videoCount = mediaFiles.filter((m) => m.type === 'video').length;
  const audioCount = mediaFiles.filter((m) => m.type === 'audio').length;

  return (
    <div className="w-72 bg-card border-r border-border/50 flex flex-col">
      {/* Header with gradient accent */}
      <div className="p-4 border-b border-border/50 flex items-center justify-between bg-gradient-to-r from-primary/5 to-transparent">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
            <FolderOpen className="w-4 h-4 text-primary" />
          </div>
          <h2 className="text-sm font-semibold">Media Bin</h2>
        </div>
        <IconButton icon={FolderOpen} size="sm" title="Import media" />
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="px-4 pt-3">
          <TabsList className="w-full grid grid-cols-3 h-10 bg-secondary/50">
            <TabsTrigger value="all" className="text-xs data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
              <Grid3X3 className="w-3.5 h-3.5 mr-1.5" />
              All
            </TabsTrigger>
            <TabsTrigger value="video" className="text-xs data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">
              <Film className="w-3.5 h-3.5 mr-1.5" />
              {videoCount > 0 && `(${videoCount})`}
            </TabsTrigger>
            <TabsTrigger value="audio" className="text-xs data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-400">
              <Music className="w-3.5 h-3.5 mr-1.5" />
              {audioCount > 0 && `(${audioCount})`}
            </TabsTrigger>
          </TabsList>
        </div>
        
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3">
            {filteredMedia.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                  <Film className="w-8 h-8 opacity-40" />
                </div>
                <p className="text-sm font-medium">No media files</p>
                <p className="text-xs mt-1 opacity-70">Upload video or audio</p>
              </div>
            ) : (
              filteredMedia.map((media) => (
                <MediaItem
                  key={media.id}
                  media={media}
                  onRemove={removeMediaFile}
                  onDragStart={handleDragStart}
                />
              ))
            )}
          </div>
        </ScrollArea>
      </Tabs>
    </div>
  );
}
