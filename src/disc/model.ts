export type DiscPresetId = 'cd' | 'dvd' | 'bd' | 'mini' | 'printable' | 'custom';
export type LayoutPresetId = 'stacked' | 'polaroid' | 'fan' | 'double' | 'scattered';
export type CardAspect = 'auto' | '1:1' | '4:3' | '3:4' | '3:2';
export type CardOrientation = 'tangent' | 'radial' | 'upright' | 'alternating';
export type FrameStyle = 'clean' | 'classic' | 'polaroid' | 'hairline';
export type BgType = 'transparent' | 'solid' | 'radial';
export type PreviewMode = 'color' | 'cd' | 'dvd' | 'bd' | 'mono';
export type ExportFormat = 'png' | 'jpeg' | 'webp';

export interface DiscPresetSpec {
  id: DiscPresetId;
  diameterMm: number;
  innerMm: number;
  outerMm: number;
  holeMm: number;
  innerRatio: number;
  outerRatio: number;
  holeRatio: number;
}

export const DISC_PRESETS: Record<Exclude<DiscPresetId, 'custom'>, DiscPresetSpec> = {
  cd: {
    id: 'cd',
    diameterMm: 120,
    innerMm: 25,
    outerMm: 58,
    holeMm: 7.5,
    innerRatio: 25 / 60,
    outerRatio: 58 / 60,
    holeRatio: 7.5 / 60,
  },
  dvd: {
    id: 'dvd',
    diameterMm: 120,
    innerMm: 24,
    outerMm: 58,
    holeMm: 7.5,
    innerRatio: 24 / 60,
    outerRatio: 58 / 60,
    holeRatio: 7.5 / 60,
  },
  bd: {
    id: 'bd',
    diameterMm: 120,
    innerMm: 24,
    outerMm: 58,
    holeMm: 7.5,
    innerRatio: 24 / 60,
    outerRatio: 58 / 60,
    holeRatio: 7.5 / 60,
  },
  mini: {
    id: 'mini',
    diameterMm: 80,
    innerMm: 24,
    outerMm: 38,
    holeMm: 7.5,
    innerRatio: 24 / 40,
    outerRatio: 38 / 40,
    holeRatio: 7.5 / 40,
  },
  printable: {
    id: 'printable',
    diameterMm: 120,
    innerMm: 18,
    outerMm: 59.5,
    holeMm: 7.5,
    innerRatio: 18 / 60,
    outerRatio: 59.5 / 60,
    holeRatio: 7.5 / 60,
  },
};

export interface PhotoItem {
  id: string;
  name: string;
  url: string;
  width: number;
  height: number;
  /** Manual card center offset, normalized to disc radius R */
  dx: number;
  dy: number;
  /** Manual extra rotation in degrees */
  dRot: number;
  /** Manual scale multiplier */
  dScale: number;
  /** Image pan inside card frame (-1..1) */
  cropX: number;
  cropY: number;
  /** Image zoom inside card frame (1..5) */
  cropZoom: number;
}

export interface DiscDocument {
  photos: PhotoItem[];
  layout: {
    preset: LayoutPresetId;
    cardScale: number; // 0.16..0.58 of disc radius R
    ringRadius: number; // 0.45..0.88 of disc radius R
    startAngle: number; // -180..180 deg
    aspect: CardAspect;
    orientation: CardOrientation;
    angleJitter: number; // 0..30 deg
    radialJitter: number; // 0..0.14 of R
    tiltBias: number; // -45..45 deg
    cyclicWeave: boolean;
    seed: number;
  };
  disc: {
    preset: DiscPresetId;
    innerRatio: number; // 0.20..0.70
    outerRatio: number; // 0.80..1.00
    holeRatio: number; // 0.125
    clipToAnnulus: boolean;
    previewMode: PreviewMode;
    grayscale: boolean;
    contrast: number; // -50..80
    brightness: number; // -40..40
    gamma: number; // 0.5..2.0
  };
  style: {
    frameStyle: FrameStyle;
    borderWidth: number; // 0..16 (% of card short side)
    borderRadius: number; // 0..18 (% of card short side)
    frameColor: string;
    shadowBlur: number; // 0..32
    shadowOpacity: number; // 0..0.65
    bgType: BgType;
    bgColor: string;
    bgColor2: string;
    ringText: string;
    ringTextSize: number; // 10..28
    ringTextRepeat: boolean;
    ringTextColor: string;
  };
  exportConfig: {
    size: 1024 | 2048 | 3000 | 4096;
    format: ExportFormat;
    clipMask: boolean;
    transparentOutside: boolean;
    applyTone: boolean;
  };
}

export function createDefaultDocument(): DiscDocument {
  return {
    photos: [],
    layout: {
      preset: 'stacked',
      cardScale: 0.40,
      ringRadius: 0.69,
      startAngle: -90,
      aspect: '1:1',
      orientation: 'tangent',
      angleJitter: 9,
      radialJitter: 0.038,
      tiltBias: -4,
      cyclicWeave: true,
      seed: 42,
    },
    disc: {
      preset: 'dvd',
      innerRatio: DISC_PRESETS.dvd.innerRatio,
      outerRatio: DISC_PRESETS.dvd.outerRatio,
      holeRatio: DISC_PRESETS.dvd.holeRatio,
      clipToAnnulus: true,
      previewMode: 'color',
      grayscale: false,
      contrast: 0,
      brightness: 0,
      gamma: 1.0,
    },
    style: {
      frameStyle: 'classic',
      borderWidth: 5,
      borderRadius: 4,
      frameColor: '#FFFFFF',
      shadowBlur: 18,
      shadowOpacity: 0.32,
      bgType: 'radial',
      bgColor: '#F3EDF7',
      bgColor2: '#DFD5EC',
      ringText: '',
      ringTextSize: 15,
      ringTextRepeat: true,
      ringTextColor: '#49454F',
    },
    exportConfig: {
      size: 2048,
      format: 'png',
      clipMask: true,
      transparentOutside: true,
      applyTone: false,
    },
  };
}

export function applyLayoutPreset(doc: DiscDocument, preset: LayoutPresetId): DiscDocument {
  const next: DiscDocument = {
    ...doc,
    layout: { ...doc.layout, preset },
    style: { ...doc.style },
  };
  switch (preset) {
    case 'stacked':
      next.layout = {
        ...next.layout,
        cardScale: 0.40,
        ringRadius: 0.69,
        aspect: '1:1',
        orientation: 'tangent',
        angleJitter: 9,
        radialJitter: 0.038,
        tiltBias: -4,
        cyclicWeave: true,
      };
      next.style.frameStyle = 'classic';
      next.style.borderWidth = 5;
      next.style.borderRadius = 4;
      break;
    case 'polaroid':
      next.layout = {
        ...next.layout,
        cardScale: 0.36,
        ringRadius: 0.69,
        aspect: '1:1',
        orientation: 'tangent',
        angleJitter: 14,
        radialJitter: 0.048,
        tiltBias: 2,
        cyclicWeave: true,
      };
      next.style.frameStyle = 'polaroid';
      next.style.borderWidth = 5.5;
      next.style.borderRadius = 2.5;
      break;
    case 'fan':
      next.layout = {
        ...next.layout,
        cardScale: 0.35,
        ringRadius: 0.68,
        aspect: '4:3',
        orientation: 'radial',
        angleJitter: 0,
        radialJitter: 0,
        tiltBias: 0,
        cyclicWeave: true,
      };
      next.style.frameStyle = 'classic';
      next.style.borderWidth = 4;
      next.style.borderRadius = 5;
      break;
    case 'double':
      next.layout = {
        ...next.layout,
        cardScale: 0.28,
        ringRadius: 0.69,
        aspect: '1:1',
        orientation: 'tangent',
        angleJitter: 10,
        radialJitter: 0.025,
        tiltBias: 0,
        cyclicWeave: true,
      };
      next.style.frameStyle = 'classic';
      next.style.borderWidth = 4.5;
      next.style.borderRadius = 4;
      break;
    case 'scattered':
      next.layout = {
        ...next.layout,
        cardScale: 0.34,
        ringRadius: 0.69,
        aspect: 'auto',
        orientation: 'alternating',
        angleJitter: 20,
        radialJitter: 0.075,
        tiltBias: 0,
        cyclicWeave: true,
      };
      next.style.frameStyle = 'polaroid';
      next.style.borderWidth = 5;
      next.style.borderRadius = 3;
      break;
  }
  return next;
}
