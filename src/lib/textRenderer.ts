import type { TextOverlay, TextAnimation } from '@/types/textOverlay';

// Get animation progress (0-1) based on current time within overlay
function getAnimationProgress(
  currentTime: number,
  startTime: number,
  duration: number,
  animationDuration: number,
  isIn: boolean
): number {
  const elapsedTime = currentTime - startTime;
  const endTime = startTime + duration;
  
  if (isIn) {
    // Animation in: 0 to animationDuration
    if (elapsedTime >= animationDuration) return 1;
    return Math.max(0, elapsedTime / animationDuration);
  } else {
    // Animation out: (duration - animationDuration) to duration
    const outStartTime = duration - animationDuration;
    if (elapsedTime < outStartTime) return 1;
    const outProgress = (elapsedTime - outStartTime) / animationDuration;
    return Math.max(0, 1 - outProgress);
  }
}

// Easing function for smooth animations
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInCubic(t: number): number {
  return t * t * t;
}

// Apply animation transform
function getAnimationTransform(
  animation: TextAnimation,
  progress: number,
  isIn: boolean
): { opacity: number; transform: string } {
  const easedProgress = isIn ? easeOutCubic(progress) : easeInCubic(progress);
  
  switch (animation) {
    case 'fadeIn':
    case 'fadeOut':
      return {
        opacity: easedProgress,
        transform: 'translate(-50%, -50%)',
      };
      
    case 'slideUp':
      const slideUpOffset = (1 - easedProgress) * 50;
      return {
        opacity: easedProgress,
        transform: `translate(-50%, calc(-50% + ${isIn ? slideUpOffset : -slideUpOffset}px))`,
      };
      
    case 'slideDown':
      const slideDownOffset = (1 - easedProgress) * 50;
      return {
        opacity: easedProgress,
        transform: `translate(-50%, calc(-50% + ${isIn ? -slideDownOffset : slideDownOffset}px))`,
      };
      
    case 'slideLeft':
      const slideLeftOffset = (1 - easedProgress) * 50;
      return {
        opacity: easedProgress,
        transform: `translate(calc(-50% + ${isIn ? slideLeftOffset : -slideLeftOffset}px), -50%)`,
      };
      
    case 'slideRight':
      const slideRightOffset = (1 - easedProgress) * 50;
      return {
        opacity: easedProgress,
        transform: `translate(calc(-50% + ${isIn ? -slideRightOffset : slideRightOffset}px), -50%)`,
      };
      
    case 'scaleIn':
      const scale = isIn ? easedProgress : easedProgress;
      return {
        opacity: easedProgress,
        transform: `translate(-50%, -50%) scale(${0.5 + scale * 0.5})`,
      };
      
    case 'typewriter':
      // Typewriter is handled differently - affects text rendering
      return {
        opacity: 1,
        transform: 'translate(-50%, -50%)',
      };
      
    case 'none':
    default:
      return {
        opacity: 1,
        transform: 'translate(-50%, -50%)',
      };
  }
}

export function renderTextOverlay(
  ctx: CanvasRenderingContext2D,
  overlay: TextOverlay,
  currentTime: number,
  canvasWidth: number,
  canvasHeight: number
): void {
  const elapsedTime = currentTime - overlay.startTime;
  const { animationDuration, animationIn, animationOut, duration } = overlay;
  
  // Get animation progress for both in and out
  const inProgress = getAnimationProgress(currentTime, overlay.startTime, duration, animationDuration, true);
  const outProgress = getAnimationProgress(currentTime, overlay.startTime, duration, animationDuration, false);
  
  // Determine which animation phase we're in
  const isInPhase = elapsedTime < animationDuration;
  const isOutPhase = elapsedTime > duration - animationDuration;
  
  let opacity = 1;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  
  if (isInPhase && animationIn !== 'none') {
    const { opacity: animOpacity, transform } = getAnimationTransform(animationIn, inProgress, true);
    opacity = animOpacity;
  } else if (isOutPhase && animationOut !== 'none') {
    const { opacity: animOpacity, transform } = getAnimationTransform(animationOut, outProgress, false);
    opacity = animOpacity;
  }
  
  // Apply scale animation
  if (isInPhase && animationIn === 'scaleIn') {
    scale = 0.5 + easeOutCubic(inProgress) * 0.5;
  } else if (isOutPhase && animationOut === 'scaleIn') {
    scale = 0.5 + easeInCubic(outProgress) * 0.5;
  }
  
  // Apply slide animations
  if (isInPhase) {
    if (animationIn === 'slideUp') offsetY = (1 - easeOutCubic(inProgress)) * 50;
    if (animationIn === 'slideDown') offsetY = -(1 - easeOutCubic(inProgress)) * 50;
    if (animationIn === 'slideLeft') offsetX = (1 - easeOutCubic(inProgress)) * 50;
    if (animationIn === 'slideRight') offsetX = -(1 - easeOutCubic(inProgress)) * 50;
  } else if (isOutPhase) {
    if (animationOut === 'slideUp') offsetY = -(1 - easeInCubic(outProgress)) * 50;
    if (animationOut === 'slideDown') offsetY = (1 - easeInCubic(outProgress)) * 50;
    if (animationOut === 'slideLeft') offsetX = -(1 - easeInCubic(outProgress)) * 50;
    if (animationOut === 'slideRight') offsetX = (1 - easeInCubic(outProgress)) * 50;
  }
  
  // Calculate position
  const x = (overlay.x / 100) * canvasWidth + offsetX;
  const y = (overlay.y / 100) * canvasHeight + offsetY;
  
  ctx.save();
  ctx.globalAlpha = opacity;
  
  // Handle typewriter animation - only show part of text
  let displayText = overlay.text;
  if (isInPhase && animationIn === 'typewriter') {
    const charCount = Math.floor(overlay.text.length * inProgress);
    displayText = overlay.text.substring(0, charCount);
  }
  
  // Set up font
  ctx.font = `${overlay.fontWeight} ${overlay.fontSize * scale}px ${overlay.fontFamily}`;
  ctx.textAlign = overlay.textAlign;
  ctx.textBaseline = 'middle';
  
  // Measure text for background
  const metrics = ctx.measureText(displayText);
  const textWidth = metrics.width;
  const textHeight = overlay.fontSize * scale;
  const padding = 10;
  
  // Draw background if opacity > 0
  if (overlay.backgroundOpacity > 0 && displayText) {
    ctx.fillStyle = overlay.backgroundColor;
    ctx.globalAlpha = opacity * overlay.backgroundOpacity;
    
    let bgX = x;
    if (overlay.textAlign === 'center') bgX = x - textWidth / 2;
    else if (overlay.textAlign === 'right') bgX = x - textWidth;
    
    ctx.fillRect(
      bgX - padding,
      y - textHeight / 2 - padding / 2,
      textWidth + padding * 2,
      textHeight + padding
    );
    
    ctx.globalAlpha = opacity;
  }
  
  // Draw text shadow for better visibility
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillText(displayText, x + 2, y + 2);
  
  // Draw main text
  ctx.fillStyle = overlay.color;
  ctx.fillText(displayText, x, y);
  
  ctx.restore();
}

export function renderAllTextOverlays(
  ctx: CanvasRenderingContext2D,
  overlays: TextOverlay[],
  currentTime: number,
  canvasWidth: number,
  canvasHeight: number
): void {
  // Sort by start time so earlier overlays are rendered first (behind later ones)
  const sortedOverlays = [...overlays].sort((a, b) => a.startTime - b.startTime);
  
  for (const overlay of sortedOverlays) {
    renderTextOverlay(ctx, overlay, currentTime, canvasWidth, canvasHeight);
  }
}
