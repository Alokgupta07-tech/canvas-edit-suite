// Generate thumbnails for video clips at multiple positions

export interface ClipThumbnails {
  clipId: string;
  thumbnails: string[]; // Base64 data URLs
  positions: number[]; // Positions in source media (seconds)
}

const THUMBNAIL_WIDTH = 80;
const THUMBNAIL_HEIGHT = 45;
const THUMBNAIL_CACHE = new Map<string, ClipThumbnails>();

export async function generateClipThumbnails(
  mediaUrl: string,
  mediaId: string,
  startTime: number,
  endTime: number,
  clipId: string,
  count: number = 5
): Promise<ClipThumbnails> {
  // Check cache first
  const cacheKey = `${clipId}-${startTime}-${endTime}-${count}`;
  if (THUMBNAIL_CACHE.has(cacheKey)) {
    return THUMBNAIL_CACHE.get(cacheKey)!;
  }

  const video = document.createElement('video');
  video.preload = 'auto';
  video.src = mediaUrl;
  video.muted = true;
  video.crossOrigin = 'anonymous';

  return new Promise((resolve) => {
    video.onloadeddata = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = THUMBNAIL_WIDTH;
      canvas.height = THUMBNAIL_HEIGHT;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        resolve({ clipId, thumbnails: [], positions: [] });
        return;
      }

      const thumbnails: string[] = [];
      const positions: number[] = [];
      const duration = endTime - startTime;
      const interval = duration / Math.max(1, count - 1);

      for (let i = 0; i < count; i++) {
        const time = Math.min(startTime + i * interval, endTime - 0.1);
        positions.push(time);

        try {
          await seekTo(video, time);
          
          // Draw maintaining aspect ratio
          const videoAspect = video.videoWidth / video.videoHeight;
          const canvasAspect = THUMBNAIL_WIDTH / THUMBNAIL_HEIGHT;
          
          let drawWidth, drawHeight, drawX, drawY;
          
          if (videoAspect > canvasAspect) {
            drawWidth = THUMBNAIL_WIDTH;
            drawHeight = THUMBNAIL_WIDTH / videoAspect;
            drawX = 0;
            drawY = (THUMBNAIL_HEIGHT - drawHeight) / 2;
          } else {
            drawHeight = THUMBNAIL_HEIGHT;
            drawWidth = THUMBNAIL_HEIGHT * videoAspect;
            drawX = (THUMBNAIL_WIDTH - drawWidth) / 2;
            drawY = 0;
          }

          ctx.fillStyle = '#000';
          ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
          ctx.drawImage(video, drawX, drawY, drawWidth, drawHeight);
          
          thumbnails.push(canvas.toDataURL('image/jpeg', 0.6));
        } catch (e) {
          // Use black thumbnail on error
          ctx.fillStyle = '#000';
          ctx.fillRect(0, 0, THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT);
          thumbnails.push(canvas.toDataURL('image/jpeg', 0.6));
        }
      }

      video.src = '';
      
      const result = { clipId, thumbnails, positions };
      THUMBNAIL_CACHE.set(cacheKey, result);
      resolve(result);
    };

    video.onerror = () => {
      resolve({ clipId, thumbnails: [], positions: [] });
    };
  });
}

function seekTo(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const onSeeked = () => {
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
      // Small delay to ensure frame is ready
      setTimeout(resolve, 50);
    };
    
    const onError = () => {
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
      reject(new Error('Seek failed'));
    };
    
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onError);
    video.currentTime = time;
  });
}

export function clearThumbnailCache(): void {
  THUMBNAIL_CACHE.clear();
}

export function getThumbnailCacheKey(clipId: string, startTime: number, endTime: number): string {
  return `${clipId}-${startTime}-${endTime}`;
}
