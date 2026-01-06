import { useMemo } from 'react';

interface WaveformDisplayProps {
  peaks: number[];
  startTime: number;
  endTime: number;
  duration: number;
  width: number;
  height: number;
  isSelected?: boolean;
}

export function WaveformDisplay({
  peaks,
  startTime,
  endTime,
  duration,
  width,
  height,
  isSelected = false,
}: WaveformDisplayProps) {
  const visiblePeaks = useMemo(() => {
    if (peaks.length === 0 || duration === 0) return [];
    
    const startRatio = startTime / duration;
    const endRatio = endTime / duration;
    
    const startIndex = Math.floor(startRatio * peaks.length);
    const endIndex = Math.ceil(endRatio * peaks.length);
    
    return peaks.slice(startIndex, endIndex);
  }, [peaks, startTime, endTime, duration]);

  if (visiblePeaks.length === 0) {
    return null;
  }

  // Draw as connected circles/dots like in the reference
  const dotRadius = 3;
  const spacing = Math.max(8, width / visiblePeaks.length);
  const actualWidth = visiblePeaks.length * spacing;

  return (
    <svg
      width={width}
      height={height}
      className="absolute inset-0 pointer-events-none"
      preserveAspectRatio="none"
      style={{ overflow: 'visible' }}
    >
      <defs>
        <linearGradient id={`waveform-line${isSelected ? '-selected' : ''}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={isSelected ? 'hsl(142, 71%, 65%)' : 'hsl(142, 71%, 55%)'} />
          <stop offset="100%" stopColor={isSelected ? 'hsl(142, 71%, 55%)' : 'hsl(142, 71%, 45%)'} />
        </linearGradient>
      </defs>
      
      {/* Draw connecting lines */}
      <path
        d={visiblePeaks.map((peak, i) => {
          const x = i * spacing + spacing / 2;
          const y = height / 2 + (peak - 0.5) * (height - 12) * (i % 2 === 0 ? -1 : 1) * 0.5;
          return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
        }).join(' ')}
        fill="none"
        stroke={`url(#waveform-line${isSelected ? '-selected' : ''})`}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.6}
      />
      
      {/* Draw dots */}
      {visiblePeaks.map((peak, index) => {
        const x = index * spacing + spacing / 2;
        const y = height / 2 + (peak - 0.5) * (height - 12) * (index % 2 === 0 ? -1 : 1) * 0.5;
        const radius = dotRadius * (0.6 + peak * 0.6);
        
        return (
          <circle
            key={index}
            cx={x}
            cy={y}
            r={radius}
            fill={isSelected ? 'hsl(142, 71%, 65%)' : 'hsl(142, 71%, 55%)'}
            opacity={0.8 + peak * 0.2}
          />
        );
      })}
    </svg>
  );
}
