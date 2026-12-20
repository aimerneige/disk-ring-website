import { computeDiscCards, type ComputedCard } from './layout';
import type { DiscDocument, PreviewMode } from './model';

export interface RenderOptions {
  size: number;
  /** Whether this is an interactive preview (shows disc optics & guides) or clean export */
  mode: 'preview' | 'export';
  showGuides?: boolean;
  /** Pointer sheen angle (radians) for interactive optical iridescence */
  sheenAngle?: number;
  /** Hovered card index for subtle visual lift in preview */
  hoveredIndex?: number | null;
  /** Selected card index */
  selectedIndex?: number | null;
  /** Force apply tone prep (used in export when applyTone is enabled) */
  applyTone?: boolean;
  /** Override clip to annulus */
  clipMask?: boolean;
  /** Override transparent outside disc */
  transparentOutside?: boolean;
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCard(
  ctx: CanvasRenderingContext2D,
  card: ComputedCard,
  img: HTMLImageElement | undefined,
  doc: DiscDocument,
  scaleRatio: number,
  isHovered: boolean,
) {
  const { style } = doc;
  ctx.save();
  ctx.translate(card.cx, card.cy);
  ctx.rotate(card.rotation);
  if (isHovered) {
    ctx.scale(1.028, 1.028);
  }

  // Drop shadow
  if (style.shadowOpacity > 0 && style.shadowBlur > 0) {
    ctx.save();
    ctx.shadowColor = `rgba(12, 10, 20, ${Math.min(0.85, style.shadowOpacity * (isHovered ? 1.25 : 1))})`;
    ctx.shadowBlur = style.shadowBlur * scaleRatio * (isHovered ? 1.25 : 1);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = (isHovered ? 6 : 3.5) * scaleRatio;
    roundedRectPath(ctx, -card.w / 2, -card.h / 2, card.w, card.h, card.cornerRadius);
    ctx.fillStyle = style.frameStyle === 'clean' ? '#000000' : style.frameColor;
    ctx.fill();
    ctx.restore();
  }

  // Card backing / frame
  if (style.frameStyle !== 'clean') {
    roundedRectPath(ctx, -card.w / 2, -card.h / 2, card.w, card.h, card.cornerRadius);
    ctx.fillStyle = style.frameColor;
    ctx.fill();

    // Crisp subtle paper edge for tactile layered look
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.lineWidth = Math.max(1, 0.9 * scaleRatio);
    ctx.stroke();
  }

  // Image clipped inside inner rect
  const innerRadius = Math.max(0, card.cornerRadius - (style.frameStyle === 'clean' ? 0 : 1.5 * scaleRatio));
  ctx.save();
  roundedRectPath(ctx, card.imgX, card.imgY, card.imgW, card.imgH, innerRadius);
  ctx.clip();

  if (img && img.complete && img.naturalWidth > 0) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const coverScale = Math.max(card.imgW / iw, card.imgH / ih) * Math.max(1, card.item.cropZoom);
    const dw = iw * coverScale;
    const dh = ih * coverScale;
    const maxPanX = Math.max(0, (dw - card.imgW) / 2);
    const maxPanY = Math.max(0, (dh - card.imgH) / 2);
    const ox = card.item.cropX * maxPanX;
    const oy = card.item.cropY * maxPanY;
    ctx.drawImage(
      img,
      card.imgX + (card.imgW - dw) / 2 + ox,
      card.imgY + (card.imgH - dh) / 2 + oy,
      dw,
      dh,
    );
  } else {
    ctx.fillStyle = '#ddd6e8';
    ctx.fillRect(card.imgX, card.imgY, card.imgW, card.imgH);
  }
  ctx.restore();

  // Optional subtle inner hairline on polaroid/classic print
  if (style.frameStyle === 'polaroid' || style.frameStyle === 'classic') {
    roundedRectPath(ctx, card.imgX, card.imgY, card.imgW, card.imgH, innerRadius);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.07)';
    ctx.lineWidth = Math.max(0.8, 0.8 * scaleRatio);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCurvedRingText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  radius: number,
  fontSize: number,
  color: string,
  repeat: boolean,
) {
  const clean = text.trim();
  if (!clean) return;

  ctx.save();
  ctx.font = `600 ${fontSize}px 'Roboto Flex', 'Inter', system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const unit = repeat ? `${clean}   ·   ` : clean;
  const chars = [...unit];
  const tracking = fontSize * 0.14;
  const charWidths = chars.map((ch) => ctx.measureText(ch).width + tracking);
  const unitWidth = charWidths.reduce((a, b) => a + b, 0);
  if (unitWidth <= 0) {
    ctx.restore();
    return;
  }

  const circumference = 2 * Math.PI * radius;
  const copies = repeat ? Math.max(1, Math.floor(circumference / unitWidth)) : 1;
  const totalWidth = repeat ? circumference : unitWidth;
  const scaleSpacing = repeat ? circumference / (copies * unitWidth) : 1;

  let currentAngle = -Math.PI / 2 - (repeat ? 0 : totalWidth / radius / 2);

  for (let c = 0; c < copies; c++) {
    for (let i = 0; i < chars.length; i++) {
      const w = charWidths[i] * scaleSpacing;
      const halfAngle = w / 2 / radius;
      currentAngle += halfAngle;
      ctx.save();
      ctx.translate(
        centerX + Math.cos(currentAngle) * radius,
        centerY + Math.sin(currentAngle) * radius,
      );
      ctx.rotate(currentAngle + Math.PI / 2);
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
      currentAngle += halfAngle;
    }
  }

  ctx.restore();
}

function applyToneAndEtchSimulation(
  ctx: CanvasRenderingContext2D,
  size: number,
  doc: DiscDocument,
  mode: 'preview' | 'export',
  previewMode: PreviewMode,
  applyTone: boolean,
  sheenAngle: number,
) {
  const { disc } = doc;
  const R = size / 2;
  const needsPixelPass =
    (applyTone && (disc.grayscale || disc.contrast !== 0 || disc.brightness !== 0 || Math.abs(disc.gamma - 1) > 0.01)) ||
    (mode === 'preview' && previewMode !== 'color');

  if (needsPixelPass) {
    const imgData = ctx.getImageData(0, 0, size, size);
    const data = imgData.data;
    const contrastFactor = Math.pow((100 + disc.contrast) / 100, 1.5);
    const brightnessShift = disc.brightness * 2.2;
    const invGamma = 1 / Math.max(0.2, disc.gamma);
    const doTone = applyTone;
    const doGray = (applyTone && disc.grayscale) || (mode === 'preview' && previewMode !== 'color');

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a === 0) continue;

      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      if (doTone) {
        r = Math.max(0, Math.min(255, (r - 128) * contrastFactor + 128 + brightnessShift));
        g = Math.max(0, Math.min(255, (g - 128) * contrastFactor + 128 + brightnessShift));
        b = Math.max(0, Math.min(255, (b - 128) * contrastFactor + 128 + brightnessShift));
        if (Math.abs(disc.gamma - 1) > 0.01) {
          r = 255 * Math.pow(r / 255, invGamma);
          g = 255 * Math.pow(g / 255, invGamma);
          b = 255 * Math.pow(b / 255, invGamma);
        }
      }

      if (doGray) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (mode === 'preview' && previewMode === 'cd') {
          // Silver-cyan CD-R metallic reflectance
          const t = lum / 255;
          r = 115 + t * 125;
          g = 148 + t * 98;
          b = 165 + t * 85;
        } else if (mode === 'preview' && previewMode === 'dvd') {
          // Deep purple-indigo DVD-R AZO dye reflectance
          const t = lum / 255;
          r = 66 + t * 145;
          g = 52 + t * 130;
          b = 118 + t * 130;
        } else if (mode === 'preview' && previewMode === 'bd') {
          // Cool sapphire Blu-ray optical surface
          const t = lum / 255;
          r = 72 + t * 140;
          g = 96 + t * 135;
          b = 142 + t * 110;
        } else {
          // Monochrome high-contrast or pure grayscale
          r = g = b = lum;
        }
      }

      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  // Iridescent radial diffraction sheen overlay for optical disc simulation
  if (mode === 'preview' && (previewMode === 'cd' || previewMode === 'dvd' || previewMode === 'bd')) {
    ctx.save();
    // Clip to annulus
    ctx.beginPath();
    ctx.arc(R, R, disc.outerRatio * R, 0, Math.PI * 2);
    ctx.arc(R, R, disc.innerRatio * R, 0, Math.PI * 2, true);
    ctx.clip('evenodd');

    // Conic rainbow diffraction sheen
    if (typeof ctx.createConicGradient === 'function') {
      const conic = ctx.createConicGradient(sheenAngle, R, R);
      const strength = previewMode === 'bd' ? 0.24 : 0.17;
      conic.addColorStop(0, `rgba(255, 255, 255, ${strength})`);
      conic.addColorStop(0.12, `rgba(120, 235, 255, ${strength * 0.9})`);
      conic.addColorStop(0.25, `rgba(180, 140, 255, ${strength * 0.85})`);
      conic.addColorStop(0.38, `rgba(255, 165, 210, ${strength * 0.7})`);
      conic.addColorStop(0.5, `rgba(255, 255, 255, ${strength})`);
      conic.addColorStop(0.64, `rgba(110, 240, 210, ${strength * 0.9})`);
      conic.addColorStop(0.78, `rgba(160, 150, 255, ${strength * 0.85})`);
      conic.addColorStop(0.9, `rgba(255, 220, 140, ${strength * 0.7})`);
      conic.addColorStop(1, `rgba(255, 255, 255, ${strength})`);
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = conic;
      ctx.fillRect(0, 0, size, size);
    }

    // Subtle concentric micro-track grooves
    ctx.globalCompositeOperation = 'overlay';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = Math.max(0.5, size / 1100);
    const step = Math.max(4, size / 120);
    for (let rad = disc.innerRatio * R + step; rad < disc.outerRatio * R; rad += step) {
      ctx.beginPath();
      ctx.arc(R, R, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

/**
 * Renders the complete optical disc photo ring collage onto the target Canvas 2D context.
 */
export function renderDiscCollage(
  ctx: CanvasRenderingContext2D,
  doc: DiscDocument,
  imageMap: Map<string, HTMLImageElement>,
  options: RenderOptions,
): ComputedCard[] {
  const { size, mode } = options;
  const R = size / 2;
  const scaleRatio = size / 900;
  const { disc, style, layout } = doc;
  const clipMask = options.clipMask ?? disc.clipToAnnulus;
  const transparentOutside = options.transparentOutside ?? true;
  const applyTone = options.applyTone ?? (mode === 'preview' ? true : doc.exportConfig.applyTone);

  ctx.clearRect(0, 0, size, size);

  // Offscreen artwork layer so clipping/masking and etching simulation stay crisp
  const artCanvas = document.createElement('canvas');
  artCanvas.width = size;
  artCanvas.height = size;
  const actx = artCanvas.getContext('2d');
  if (!actx) return [];

  // 1. Draw disc backdrop inside the annulus (or full square if not transparent outside)
  actx.save();
  if (clipMask || transparentOutside) {
    actx.beginPath();
    actx.arc(R, R, disc.outerRatio * R, 0, Math.PI * 2);
    actx.arc(R, R, disc.innerRatio * R, 0, Math.PI * 2, true);
    actx.clip('evenodd');
  }

  if (style.bgType === 'solid') {
    actx.fillStyle = style.bgColor;
    actx.fillRect(0, 0, size, size);
  } else if (style.bgType === 'radial') {
    const grad = actx.createRadialGradient(R, R, disc.innerRatio * R * 0.9, R, R, disc.outerRatio * R);
    grad.addColorStop(0, style.bgColor);
    grad.addColorStop(1, style.bgColor2);
    actx.fillStyle = grad;
    actx.fillRect(0, 0, size, size);
  }
  actx.restore();

  // 2. Compute and draw photo ring cards
  const cards = computeDiscCards(doc, size);

  actx.save();
  if (clipMask) {
    actx.beginPath();
    actx.arc(R, R, disc.outerRatio * R, 0, Math.PI * 2);
    actx.arc(R, R, disc.innerRatio * R, 0, Math.PI * 2, true);
    actx.clip('evenodd');
  }

  // Group by ring so inner & outer rings weave independently
  const drawRingCards = (ringCards: ComputedCard[]) => {
    for (const card of ringCards) {
      drawCard(
        actx,
        card,
        imageMap.get(card.item.id),
        doc,
        scaleRatio,
        mode === 'preview' && options.hoveredIndex === card.index,
      );
    }

    // Seamless cyclic weave: re-draw leading half of card 0 over card N-1
    if (layout.cyclicWeave && ringCards.length >= 3) {
      const first = ringCards[0];
      actx.save();
      actx.beginPath();
      actx.moveTo(R, R);
      actx.arc(R, R, R * 1.6, first.polarAngle - Math.PI * 0.65, first.polarAngle);
      actx.closePath();
      actx.clip();
      drawCard(
        actx,
        first,
        imageMap.get(first.item.id),
        doc,
        scaleRatio,
        mode === 'preview' && options.hoveredIndex === first.index,
      );
      actx.restore();
    }
  };

  const ring0 = cards.filter((c) => c.ring === 0);
  const ring1 = cards.filter((c) => c.ring === 1);
  if (ring0.length) drawRingCards(ring0);
  if (ring1.length) drawRingCards(ring1);

  // 3. Curved inner hub ring text
  if (style.ringText.trim()) {
    const textFontPx = style.ringTextSize * scaleRatio * 1.15;
    const textRadius = disc.innerRatio * R + textFontPx * 1.05;
    drawCurvedRingText(
      actx,
      style.ringText,
      R,
      R,
      textRadius,
      textFontPx,
      style.ringTextColor,
      style.ringTextRepeat,
    );
  }
  actx.restore();

  // 4. Apply tone prep & optical etching preview simulation
  applyToneAndEtchSimulation(
    actx,
    size,
    doc,
    mode,
    disc.previewMode,
    applyTone,
    options.sheenAngle ?? 0.5,
  );

  // 5. In preview mode, render realistic physical polycarbonate disc rim & inner hub beneath/around artwork
  if (mode === 'preview') {
    ctx.save();
    // Outer polycarbonate edge
    ctx.beginPath();
    ctx.arc(R, R, R * 0.992, 0, Math.PI * 2);
    ctx.arc(R, R, disc.holeRatio * R, 0, Math.PI * 2, true);
    ctx.fillStyle =
      disc.previewMode === 'dvd'
        ? 'rgba(130, 110, 175, 0.16)'
        : disc.previewMode === 'bd'
          ? 'rgba(120, 165, 220, 0.16)'
          : 'rgba(160, 165, 180, 0.14)';
    ctx.fill('evenodd');
    ctx.restore();
  }

  // Composite artwork onto destination canvas
  ctx.drawImage(artCanvas, 0, 0);

  // 6. Preview mode physical disc hub details & optional guide rings
  if (mode === 'preview') {
    ctx.save();
    // Outer physical rim highlight
    ctx.beginPath();
    ctx.arc(R, R, R * 0.992, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(128, 128, 148, 0.42)';
    ctx.lineWidth = Math.max(1.2, 1.4 * scaleRatio);
    ctx.stroke();

    // Inner hub translucent polycarbonate ring
    ctx.beginPath();
    ctx.arc(R, R, disc.innerRatio * R, 0, Math.PI * 2);
    ctx.arc(R, R, disc.holeRatio * R, 0, Math.PI * 2, true);
    const hubGrad = ctx.createRadialGradient(R, R, disc.holeRatio * R, R, R, disc.innerRatio * R);
    hubGrad.addColorStop(0, 'rgba(200, 205, 220, 0.34)');
    hubGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.12)');
    hubGrad.addColorStop(0.88, 'rgba(140, 145, 165, 0.22)');
    hubGrad.addColorStop(1, 'rgba(255, 255, 255, 0.32)');
    ctx.fillStyle = hubGrad;
    ctx.fill('evenodd');

    // Clamping ring ridge
    const clampR = (disc.holeRatio + (disc.innerRatio - disc.holeRatio) * 0.48) * R;
    ctx.beginPath();
    ctx.arc(R, R, clampR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(130, 130, 150, 0.35)';
    ctx.lineWidth = Math.max(1, 1.2 * scaleRatio);
    ctx.stroke();

    // Center spindle hole crisp rim
    ctx.beginPath();
    ctx.arc(R, R, disc.holeRatio * R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(120, 120, 140, 0.55)';
    ctx.lineWidth = Math.max(1.2, 1.5 * scaleRatio);
    ctx.stroke();

    // Recording zone boundary guides
    if (options.showGuides) {
      ctx.setLineDash([6 * scaleRatio, 5 * scaleRatio]);
      ctx.strokeStyle = 'rgba(103, 80, 164, 0.72)';
      ctx.lineWidth = Math.max(1.2, 1.4 * scaleRatio);

      // Inner recording boundary
      ctx.beginPath();
      ctx.arc(R, R, disc.innerRatio * R, 0, Math.PI * 2);
      ctx.stroke();

      // Outer recording boundary
      ctx.beginPath();
      ctx.arc(R, R, disc.outerRatio * R, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  return cards;
}
