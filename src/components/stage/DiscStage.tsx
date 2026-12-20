import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Crop,
  ImagePlus,
  Move,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { useFeedback } from '../../lib/feedback';
import { useDiscStore } from '../../disc/store';
import {
  computeDiscCards,
  getRotateHandlePos,
  hitTestCards,
  type ComputedCard,
} from '../../disc/layout';
import { renderDiscCollage } from '../../disc/render';
import { Button, IconButton } from '../ui';

const LOGICAL_SIZE = 900;
const ROTATE_HANDLE_OFFSET = 32;

type DragMode =
  | { kind: 'move'; id: string; startX: number; startY: number; origDx: number; origDy: number }
  | { kind: 'crop'; id: string; startX: number; startY: number; origCropX: number; origCropY: number; cardW: number; cardH: number; rotation: number }
  | { kind: 'rotate'; id: string; cardCx: number; cardCy: number; startAngle: number; origDRot: number };

export function DiscStage() {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const {
    doc,
    imageMap,
    imagesVersion,
    selectedId,
    setSelectedId,
    cardEditMode,
    setCardEditMode,
    showGuides,
    spinning,
    addFiles,
    loadSamples,
    updatePhoto,
    commitHistorySnapshot,
    movePhoto,
    resetPhotoTweaks,
    removePhoto,
  } = useDiscStore();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const discWrapRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<DragMode | null>(null);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [sheenAngle, setSheenAngle] = useState(0.5);
  const [spinDeg, setSpinDeg] = useState(0);

  // Smooth turntable spin animation
  useEffect(() => {
    if (!spinning) {
      setSpinDeg(0);
      return;
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setSpinDeg((d) => (d + dt * 28) % 360);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [spinning]);

  const cards = useMemo(() => computeDiscCards(doc, LOGICAL_SIZE), [doc]);

  const selectedIndex = useMemo(
    () => (selectedId ? doc.photos.findIndex((p) => p.id === selectedId) : -1),
    [doc.photos, selectedId],
  );
  const selectedCard: ComputedCard | null = selectedIndex >= 0 ? cards[selectedIndex] ?? null : null;

  // Render canvas whenever doc, images, guides, hover, or sheen changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(LOGICAL_SIZE * dpr);
    if (canvas.width !== px || canvas.height !== px) {
      canvas.width = px;
      canvas.height = px;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderDiscCollage(ctx, doc, imageMap, {
      size: px,
      mode: 'preview',
      showGuides,
      sheenAngle,
      hoveredIndex: spinning ? null : hoveredIdx,
      selectedIndex: selectedIndex >= 0 ? selectedIndex : null,
    });
  }, [doc, imageMap, imagesVersion, showGuides, sheenAngle, hoveredIdx, selectedIndex, spinning]);

  const clientToLogical = (clientX: number, clientY: number) => {
    const el = discWrapRef.current;
    if (!el) return { x: 0, y: 0, scale: 1 };
    const r = el.getBoundingClientRect();
    const scale = LOGICAL_SIZE / Math.max(1, r.width);
    return {
      x: (clientX - r.left) * scale,
      y: (clientY - r.top) * scale,
      scale,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || spinning || doc.photos.length === 0) return;
    const { x, y } = clientToLogical(e.clientX, e.clientY);

    // Check rotation handle of currently selected card first
    if (selectedCard) {
      const handle = getRotateHandlePos(selectedCard, ROTATE_HANDLE_OFFSET);
      if (Math.hypot(x - handle.x, y - handle.y) <= 22) {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = {
          kind: 'rotate',
          id: selectedCard.item.id,
          cardCx: selectedCard.cx,
          cardCy: selectedCard.cy,
          startAngle: Math.atan2(y - selectedCard.cy, x - selectedCard.cx),
          origDRot: selectedCard.item.dRot,
        };
        return;
      }
    }

    const hit = hitTestCards(x, y, cards, doc.layout.cyclicWeave, LOGICAL_SIZE);
    if (!hit) {
      setSelectedId(null);
      setCardEditMode('move');
      return;
    }

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const isSame = hit.item.id === selectedId;
    setSelectedId(hit.item.id);
    if (!isSame) setCardEditMode('move');

    const effectiveMode = e.altKey ? 'crop' : isSame ? cardEditMode : 'move';
    if (effectiveMode === 'crop') {
      dragRef.current = {
        kind: 'crop',
        id: hit.item.id,
        startX: x,
        startY: y,
        origCropX: hit.item.cropX,
        origCropY: hit.item.cropY,
        cardW: hit.imgW,
        cardH: hit.imgH,
        rotation: hit.rotation,
      };
    } else {
      dragRef.current = {
        kind: 'move',
        id: hit.item.id,
        startX: x,
        startY: y,
        origDx: hit.item.dx,
        origDy: hit.item.dy,
      };
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const { x, y } = clientToLogical(e.clientX, e.clientY);

    // Optical diffraction sheen follows pointer smoothly when in etch preview modes
    if (doc.disc.previewMode !== 'color' && doc.disc.previewMode !== 'mono') {
      const R = LOGICAL_SIZE / 2;
      setSheenAngle(Math.atan2(y - R, x - R));
    }

    const drag = dragRef.current;
    if (!drag) {
      if (!spinning && doc.photos.length > 0) {
        const hit = hitTestCards(x, y, cards, doc.layout.cyclicWeave, LOGICAL_SIZE);
        setHoveredIdx(hit ? hit.index : null);
      } else {
        setHoveredIdx(null);
      }
      return;
    }

    const R = LOGICAL_SIZE / 2;
    if (drag.kind === 'move') {
      const dx = drag.origDx + (x - drag.startX) / R;
      const dy = drag.origDy + (y - drag.startY) / R;
      updatePhoto(drag.id, { dx, dy }, false);
    } else if (drag.kind === 'rotate') {
      const curAngle = Math.atan2(y - drag.cardCy, x - drag.cardCx);
      let deltaDeg = ((curAngle - drag.startAngle) * 180) / Math.PI;
      if (e.shiftKey) deltaDeg = Math.round(deltaDeg / 5) * 5;
      updatePhoto(drag.id, { dRot: Number((drag.origDRot + deltaDeg).toFixed(1)) }, false);
    } else if (drag.kind === 'crop') {
      const dx = x - drag.startX;
      const dy = y - drag.startY;
      const cos = Math.cos(-drag.rotation);
      const sin = Math.sin(-drag.rotation);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      const cropX = Math.max(-1, Math.min(1, drag.origCropX + lx / Math.max(40, drag.cardW * 0.45)));
      const cropY = Math.max(-1, Math.min(1, drag.origCropY + ly / Math.max(40, drag.cardH * 0.45)));
      updatePhoto(drag.id, { cropX, cropY }, false);
    }
  };

  const onPointerUp = () => {
    if (dragRef.current) {
      dragRef.current = null;
      commitHistorySnapshot();
    }
  };

  const onDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (spinning || doc.photos.length === 0) return;
    const { x, y } = clientToLogical(e.clientX, e.clientY);
    const hit = hitTestCards(x, y, cards, doc.layout.cyclicWeave, LOGICAL_SIZE);
    if (!hit) return;
    setSelectedId(hit.item.id);
    setCardEditMode(cardEditMode === 'crop' ? 'move' : 'crop');
  };

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!selectedCard || spinning) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.08 : 1 / 1.08;
    const nextZoom = Math.max(1, Math.min(5, Number((selectedCard.item.cropZoom * factor).toFixed(2))));
    updatePhoto(selectedCard.item.id, { cropZoom: nextZoom }, false);
  };

  const handleEmptyUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    const count = await addFiles(files);
    if (count > 0) toast(t('photos.added', { count }));
  };

  const handleLoadSamples = async () => {
    await loadSamples();
    toast(t('photos.samplesLoaded'));
  };

  const diameterMm = doc.disc.preset === 'mini' ? 80 : 120;
  const rMm = diameterMm / 2;
  const innerMm = (doc.disc.innerRatio * rMm).toFixed(1);
  const outerMm = (doc.disc.outerRatio * rMm).toFixed(1);

  const rotateHandle = selectedCard ? getRotateHandlePos(selectedCard, ROTATE_HANDLE_OFFSET) : null;

  return (
    <div className="stage-surface">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={handleEmptyUpload}
      />

      {/* Geometry badge (hidden while context pill is active to keep top edge uncluttered) */}
      {(!selectedCard || spinning) && (
        <div className="disc-spec-pill t-mono" aria-hidden="true">
          <span className="spec-dot" />
          <span>
            {doc.disc.preset.toUpperCase()} · Ø{diameterMm}mm · R {innerMm}–{outerMm}mm ·{' '}
            {doc.exportConfig.size}px
          </span>
        </div>
      )}

      {/* Floating context bar when a card is selected */}
      {selectedCard && !spinning && (
        <div className="context-pill" role="toolbar" aria-label={t('card.selected', { index: selectedIndex + 1 })}>
          <span className="context-badge t-label-m">
            {t('card.selected', { index: selectedIndex + 1 })}
          </span>
          <div className="context-sep" />
          <IconButton
            size="sm"
            selected={cardEditMode === 'move'}
            label={t('card.modeMove')}
            onClick={() => setCardEditMode('move')}
          >
            <Move size={15} />
          </IconButton>
          <IconButton
            size="sm"
            selected={cardEditMode === 'crop'}
            label={t('card.modeCrop')}
            onClick={() => setCardEditMode('crop')}
          >
            <Crop size={15} />
          </IconButton>
          <div className="context-sep" />
          <IconButton
            size="sm"
            label={t('card.rotateLeft')}
            onClick={() => updatePhoto(selectedCard.item.id, { dRot: selectedCard.item.dRot - 5 }, true)}
          >
            <RotateCcw size={15} />
          </IconButton>
          <IconButton
            size="sm"
            label={t('card.rotateRight')}
            onClick={() => updatePhoto(selectedCard.item.id, { dRot: selectedCard.item.dRot + 5 }, true)}
          >
            <RotateCw size={15} />
          </IconButton>
          <IconButton
            size="sm"
            label={t('card.zoomOut')}
            onClick={() =>
              updatePhoto(
                selectedCard.item.id,
                { cropZoom: Math.max(1, Number((selectedCard.item.cropZoom / 1.15).toFixed(2))) },
                true,
              )
            }
          >
            <ZoomOut size={15} />
          </IconButton>
          <IconButton
            size="sm"
            label={t('card.zoomIn')}
            onClick={() =>
              updatePhoto(
                selectedCard.item.id,
                { cropZoom: Math.min(5, Number((selectedCard.item.cropZoom * 1.15).toFixed(2))) },
                true,
              )
            }
          >
            <ZoomIn size={15} />
          </IconButton>
          <div className="context-sep" />
          <IconButton
            size="sm"
            label={t('card.sendBack')}
            onClick={() => movePhoto(selectedCard.item.id, -1)}
          >
            <ArrowDown size={15} />
          </IconButton>
          <IconButton
            size="sm"
            label={t('card.bringFront')}
            onClick={() => movePhoto(selectedCard.item.id, 1)}
          >
            <ArrowUp size={15} />
          </IconButton>
          <IconButton
            size="sm"
            label={t('card.reset')}
            onClick={() => resetPhotoTweaks(selectedCard.item.id)}
          >
            <RotateCcw size={14} />
          </IconButton>
          <IconButton
            size="sm"
            label={t('card.delete')}
            onClick={() => removePhoto(selectedCard.item.id)}
          >
            <Trash2 size={15} />
          </IconButton>
        </div>
      )}

      {/* Centered Disc Viewport */}
      <div className="disc-viewport">
        <div
          ref={discWrapRef}
          className={`disc-wrap ${hoveredIdx !== null && !spinning ? 'hover-card' : ''} ${cardEditMode === 'crop' && selectedCard ? 'crop-cursor' : ''}`}
          style={{
            transform: spinning ? `rotate(${spinDeg}deg)` : 'rotate(0deg)',
            transition: spinning ? 'none' : 'transform 420ms var(--ease-emph-decel)',
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={() => setHoveredIdx(null)}
          onDoubleClick={onDoubleClick}
          onWheel={onWheel}
        >
          <canvas ref={canvasRef} className="disc-canvas" />

          {/* Interactive Selection & Rotate Handle SVG Overlay */}
          {selectedCard && !spinning && (
            <svg
              className="disc-overlay"
              viewBox={`0 0 ${LOGICAL_SIZE} ${LOGICAL_SIZE}`}
              aria-hidden="true"
            >
              <g
                transform={`translate(${selectedCard.cx}, ${selectedCard.cy}) rotate(${(selectedCard.rotation * 180) / Math.PI})`}
              >
                <rect
                  x={-selectedCard.w / 2}
                  y={-selectedCard.h / 2}
                  width={selectedCard.w}
                  height={selectedCard.h}
                  rx={selectedCard.cornerRadius}
                  fill="none"
                  stroke="var(--md-primary)"
                  strokeWidth="3.5"
                  strokeDasharray={cardEditMode === 'crop' ? '8 5' : undefined}
                />
                {/* Stem to rotation handle */}
                <line
                  x1={0}
                  y1={-selectedCard.h / 2}
                  x2={0}
                  y2={-selectedCard.h / 2 - ROTATE_HANDLE_OFFSET}
                  stroke="var(--md-primary)"
                  strokeWidth="2.5"
                />
              </g>
              {rotateHandle && (
                <g className="rotate-handle">
                  <circle
                    cx={rotateHandle.x}
                    cy={rotateHandle.y}
                    r={13}
                    fill="var(--md-primary)"
                    stroke="var(--md-surface)"
                    strokeWidth="3"
                  />
                  <circle cx={rotateHandle.x} cy={rotateHandle.y} r={3.5} fill="var(--md-on-primary)" />
                </g>
              )}
            </svg>
          )}
        </div>

        {/* Empty State Overlay */}
        {doc.photos.length === 0 && (
          <div className="empty-card">
            <div className="empty-icon-ring" aria-hidden="true">
              <ImagePlus size={28} />
            </div>
            <h2 className="t-title-l" style={{ margin: 0 }}>
              {t('empty.title')}
            </h2>
            <p className="t-body-s empty-sub">{t('empty.subtitle')}</p>
            <div className="empty-actions">
              <Button
                variant="filled"
                icon={<ImagePlus size={17} />}
                onClick={() => fileInputRef.current?.click()}
              >
                {t('empty.upload')}
              </Button>
              <Button
                variant="tonal"
                icon={<Sparkles size={17} />}
                onClick={handleLoadSamples}
              >
                {t('empty.trySamples')}
              </Button>
            </div>
            <span className="t-label-s empty-hint">{t('empty.dropHint')}</span>
          </div>
        )}
      </div>
    </div>
  );
}
