export type TextAnimation = 
  | 'none'
  | 'fadeIn'
  | 'fadeOut'
  | 'slideUp'
  | 'slideDown'
  | 'slideLeft'
  | 'slideRight'
  | 'scaleIn'
  | 'typewriter';

export interface TextOverlay {
  id: string;
  text: string;
  x: number; // 0-100 percentage
  y: number; // 0-100 percentage
  fontSize: number;
  fontFamily: string;
  fontWeight: 'normal' | 'bold';
  color: string;
  backgroundColor: string;
  backgroundOpacity: number;
  textAlign: 'left' | 'center' | 'right';
  startTime: number; // Position on timeline (seconds)
  duration: number;
  animationIn: TextAnimation;
  animationOut: TextAnimation;
  animationDuration: number; // Duration for each animation (seconds)
}

export const DEFAULT_FONTS = [
  'Inter',
  'Arial',
  'Georgia',
  'Times New Roman',
  'Courier New',
  'Impact',
  'Comic Sans MS',
];

export const DEFAULT_TEXT_OVERLAY: Omit<TextOverlay, 'id' | 'startTime'> = {
  text: 'New Text',
  x: 50,
  y: 50,
  fontSize: 48,
  fontFamily: 'Inter',
  fontWeight: 'bold',
  color: '#ffffff',
  backgroundColor: '#000000',
  backgroundOpacity: 0,
  textAlign: 'center',
  duration: 5,
  animationIn: 'fadeIn',
  animationOut: 'fadeOut',
  animationDuration: 0.5,
};
