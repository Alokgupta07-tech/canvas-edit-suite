// Waveform extraction utility using Web Audio API

export interface WaveformData {
  peaks: number[]; // Normalized peaks between 0 and 1
  duration: number;
}

const SAMPLES_PER_SECOND = 50; // Resolution of waveform

export async function extractWaveform(file: File): Promise<WaveformData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        const peaks = extractPeaks(audioBuffer, SAMPLES_PER_SECOND);
        
        audioContext.close();
        
        resolve({
          peaks,
          duration: audioBuffer.duration,
        });
      } catch (error) {
        console.error('Failed to extract waveform:', error);
        // Return empty waveform on error
        resolve({ peaks: [], duration: 0 });
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsArrayBuffer(file);
  });
}

function extractPeaks(audioBuffer: AudioBuffer, samplesPerSecond: number): number[] {
  const channelData = audioBuffer.getChannelData(0); // Use first channel
  const totalSamples = Math.floor(audioBuffer.duration * samplesPerSecond);
  const samplesPerPeak = Math.floor(channelData.length / totalSamples);
  const peaks: number[] = [];
  
  for (let i = 0; i < totalSamples; i++) {
    const start = i * samplesPerPeak;
    const end = Math.min(start + samplesPerPeak, channelData.length);
    
    let max = 0;
    for (let j = start; j < end; j++) {
      const abs = Math.abs(channelData[j]);
      if (abs > max) {
        max = abs;
      }
    }
    
    peaks.push(max);
  }
  
  // Normalize peaks
  const maxPeak = Math.max(...peaks, 0.01);
  return peaks.map((p) => p / maxPeak);
}

// Extract waveform from video file (audio track)
export async function extractWaveformFromVideo(file: File): Promise<WaveformData> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    
    const url = URL.createObjectURL(file);
    video.src = url;
    
    video.onloadedmetadata = async () => {
      try {
        // For video files, we need to extract audio differently
        // We'll read the file as array buffer and try to decode
        const arrayBuffer = await file.arrayBuffer();
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        
        try {
          const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
          const peaks = extractPeaks(audioBuffer, SAMPLES_PER_SECOND);
          
          audioContext.close();
          URL.revokeObjectURL(url);
          
          resolve({
            peaks,
            duration: audioBuffer.duration,
          });
        } catch {
          // If decoding fails (no audio track), return empty waveform
          audioContext.close();
          URL.revokeObjectURL(url);
          resolve({ peaks: [], duration: video.duration });
        }
      } catch (error) {
        URL.revokeObjectURL(url);
        resolve({ peaks: [], duration: 0 });
      }
    };
    
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load video'));
    };
  });
}
