import type { CardAspect, DiscDocument, PhotoItem } from './model';

export interface ComputedCard {
  index: number;
  ring: number; // 0 = main/outer, 1 = inner (for double ring)
  ringIndex: number;
  ringCount: number;
  item: PhotoItem;
  /** Center position in canvas pixels */
  cx: number;
  cy: number;
  /** Polar angle around disc center (radians) */
  polarAngle: number;
  /** Card rotation angle (radians) */
  rotation: number;
  /** Outer card dimensions in canvas pixels */
  w: number;
  h: number;
  /** Inner photo rect relative to card center */
  imgX: number;
  imgY: number;
  imgW: number;
  imgH: number;
  cornerRadius: number;
}

/** Deterministic PRNG (mulberry32) */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getAspectRatio(aspect: CardAspect, photo: PhotoItem): number {
  switch (aspect) {
    case '1:1':
      return 1;
    case '4:3':
      return 4 / 3;
    case '3:4':
      return 3 / 4;
    case '3:2':
      return 3 / 2;
    case 'auto':
    default: {
      const r = photo.width > 0 && photo.height > 0 ? photo.width / photo.height : 1;
      return Math.max(0.62, Math.min(1.65, r));
    }
  }
}

export function computeDiscCards(doc: DiscDocument, canvasSize: number): ComputedCard[] {
  const { photos, layout, disc, style } = doc;
  const count = photos.length;
  if (count === 0) return [];

  const R = canvasSize / 2;
  const centerX = R;
  const centerY = R;
  const startRad = (layout.startAngle * Math.PI) / 180;

  const isDouble = layout.preset === 'double' && count >= 6;
  const innerCount = isDouble ? Math.max(3, Math.round(count * 0.42)) : 0;
  const outerCount = isDouble ? count - innerCount : count;

  const band = Math.max(0.18, disc.outerRatio - disc.innerRatio);
  const innerRingR = (disc.innerRatio + band * 0.28) * R;
  const outerRingR = isDouble
    ? (disc.innerRatio + band * 0.72) * R
    : layout.ringRadius * R;

  const cards: ComputedCard[] = [];

  for (let i = 0; i < count; i++) {
    const item = photos[i];
    const rand = seededRandom(layout.seed * 1009 + i * 7919 + 17);
    const rJitterVal = (rand() * 2 - 1) * layout.radialJitter * R;
    const aJitterDeg = (rand() * 2 - 1) * layout.angleJitter;
    const scaleJitter = layout.preset === 'scattered' ? 0.92 + rand() * 0.16 : 1;

    let ring = 0;
    let ringIndex = i;
    let ringCount = count;
    let baseRadius = outerRingR;
    let angleOffset = 0;

    if (isDouble) {
      if (i < outerCount) {
        ring = 0;
        ringIndex = i;
        ringCount = outerCount;
        baseRadius = outerRingR;
      } else {
        ring = 1;
        ringIndex = i - outerCount;
        ringCount = innerCount;
        baseRadius = innerRingR;
        angleOffset = Math.PI / innerCount;
      }
    }

    const polarAngle = startRad + angleOffset + (ringIndex / ringCount) * Math.PI * 2;
    const radius = baseRadius + rJitterVal;

    const cx = centerX + Math.cos(polarAngle) * radius + item.dx * R;
    const cy = centerY + Math.sin(polarAngle) * radius + item.dy * R;

    // Orientation around the circle
    let baseRot = 0;
    switch (layout.orientation) {
      case 'tangent':
        baseRot = polarAngle + Math.PI / 2;
        break;
      case 'radial':
        baseRot = polarAngle;
        break;
      case 'upright':
        baseRot = 0;
        break;
      case 'alternating':
        baseRot = polarAngle + Math.PI / 2 + (i % 2 === 0 ? 0.24 : -0.24);
        break;
    }

    const rotation = baseRot + ((layout.tiltBias + aJitterDeg + item.dRot) * Math.PI) / 180;

    // Dimensions
    const ratio = getAspectRatio(layout.aspect, item);
    const ringScaleFactor = isDouble && ring === 1 ? 0.84 : 1;
    const baseSize = layout.cardScale * R * ringScaleFactor * scaleJitter * item.dScale;

    // Keep area roughly consistent across aspect ratios
    const imgW = baseSize * Math.sqrt(ratio);
    const imgH = baseSize / Math.sqrt(ratio);
    const shortSide = Math.min(imgW, imgH);

    let padTop = 0;
    let padSide = 0;
    let padBottom = 0;
    if (style.frameStyle === 'classic') {
      const p = (style.borderWidth / 100) * shortSide * 1.4;
      padTop = padSide = padBottom = p;
    } else if (style.frameStyle === 'polaroid') {
      const p = (style.borderWidth / 100) * shortSide * 1.35;
      padTop = p;
      padSide = p;
      padBottom = p * 3.1;
    } else if (style.frameStyle === 'hairline') {
      const p = Math.max(1.5, (style.borderWidth / 100) * shortSide * 0.45);
      padTop = padSide = padBottom = p;
    }

    const w = imgW + padSide * 2;
    const h = imgH + padTop + padBottom;
    const imgX = -w / 2 + padSide;
    const imgY = -h / 2 + padTop;
    const cornerRadius = (style.borderRadius / 100) * Math.min(w, h) * 0.55;

    cards.push({
      index: i,
      ring,
      ringIndex,
      ringCount,
      item,
      cx,
      cy,
      polarAngle,
      rotation,
      w,
      h,
      imgX,
      imgY,
      imgW,
      imgH,
      cornerRadius,
    });
  }

  return cards;
}

export function pointInCard(px: number, py: number, card: ComputedCard): boolean {
  const dx = px - card.cx;
  const dy = py - card.cy;
  const cos = Math.cos(-card.rotation);
  const sin = Math.sin(-card.rotation);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return Math.abs(lx) <= card.w / 2 && Math.abs(ly) <= card.h / 2;
}

/**
 * Hit tests cards from topmost to bottommost, accounting for cyclic weave on card 0.
 */
export function hitTestCards(
  px: number,
  py: number,
  cards: ComputedCard[],
  cyclicWeave: boolean,
  canvasSize: number,
): ComputedCard | null {
  if (cards.length === 0) return null;

  // If cyclic weave is enabled, check the woven leading half of card 0 first
  if (cyclicWeave && cards.length >= 3) {
    const first = cards[0];
    if (pointInCard(px, py, first)) {
      const R = canvasSize / 2;
      const ptAngle = Math.atan2(py - R, px - R);
      let diff = ptAngle - first.polarAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (diff <= 0 && diff > -Math.PI * 0.65) {
        return first;
      }
    }
  }

  for (let i = cards.length - 1; i >= 0; i--) {
    if (pointInCard(px, py, cards[i])) return cards[i];
  }
  return null;
}

/** Returns rotation handle position (above the top edge of a card) in canvas pixels */
export function getRotateHandlePos(card: ComputedCard, offsetPx: number): { x: number; y: number } {
  const dist = card.h / 2 + offsetPx;
  return {
    x: card.cx + Math.sin(card.rotation) * dist,
    y: card.cy - Math.cos(card.rotation) * dist,
  };
}
