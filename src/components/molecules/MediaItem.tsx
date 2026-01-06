import { Film, Music, Trash2, Clock } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { IconButton } from '@/components/atoms/IconButton';
import type { MediaFile } from '@/types/editor';

interface MediaItemProps {
  media: MediaFile;
  onRemove: (id: string) => void;
  onDragStart: (e: React.DragEvent, media: MediaFile) => void;
}

const formatDuration = (seconds: number): string => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export function MediaItem({ media, onRemove, onDragStart }: MediaItemProps) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, media)}
      className="group flex items-center gap-3 p-2 rounded-lg bg-secondary/50 hover:bg-secondary cursor-grab active:cursor-grabbing transition-colors border border-transparent hover:border-primary/30"
    >
      {/* Thumbnail */}
      <div className="w-12 h-12 rounded bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
        {media.type === 'video' && media.thumbnail ? (
          <img
            src={media.thumbnail}
            alt={media.name}
            className="w-full h-full object-cover"
          />
        ) : media.type === 'video' ? (
          <Film className="w-5 h-5 text-primary" />
        ) : (
          <Music className="w-5 h-5 text-emerald-400" />
        )}
      </div>
      
      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{media.name}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <Badge variant={media.type === 'video' ? 'video' : 'audio'}>
            {media.type.toUpperCase()}
          </Badge>
          <span className="text-[10px] text-muted-foreground font-mono flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formatDuration(media.duration)}
          </span>
        </div>
      </div>
      
      {/* Remove button */}
      <IconButton
        icon={Trash2}
        size="sm"
        onClick={() => onRemove(media.id)}
        className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
      />
    </div>
  );
}
