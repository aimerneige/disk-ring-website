import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  GripVertical,
  ImagePlus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { useFeedback } from '../../lib/feedback';
import { useDiscStore } from '../../disc/store';
import { Button, IconButton } from '../ui';

export function PhotosPanel() {
  const { t } = useI18n();
  const { toast } = useFeedback();
  const {
    doc,
    selectedId,
    setSelectedId,
    addFiles,
    loadSamples,
    removePhoto,
    duplicatePhoto,
    movePhoto,
    reorderPhoto,
    resetPhotoTweaks,
  } = useDiscStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  const hasTweaks = doc.photos.some(
    (p) =>
      Math.abs(p.dx) > 0.001 ||
      Math.abs(p.dy) > 0.001 ||
      Math.abs(p.dRot) > 0.1 ||
      Math.abs(p.dScale - 1) > 0.01 ||
      Math.abs(p.cropX) > 0.001 ||
      Math.abs(p.cropY) > 0.001 ||
      Math.abs(p.cropZoom - 1) > 0.01,
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    const added = await addFiles(files);
    if (added > 0) toast(t('photos.added', { count: added }));
  };

  const handleLoadSamples = async () => {
    await loadSamples();
    toast(t('photos.samplesLoaded'));
  };

  return (
    <div className="panel-stack">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={handleFileChange}
      />

      <div className="photo-actions-row">
        <Button
          variant="filled"
          size="sm"
          full
          icon={<ImagePlus size={16} />}
          onClick={() => fileInputRef.current?.click()}
        >
          {t('photos.add')}
        </Button>
        <Button
          variant="tonal"
          size="sm"
          icon={<Sparkles size={15} />}
          onClick={handleLoadSamples}
        >
          {t('photos.samples')}
        </Button>
      </div>

      {doc.photos.length > 0 && (
        <div className="photos-meta-row">
          <span className="t-label-m" style={{ color: 'var(--md-on-surface-variant)' }}>
            {t('photos.count', { count: doc.photos.length })}
          </span>
          {hasTweaks && (
            <Button
              variant="text"
              size="sm"
              icon={<RotateCcw size={13} />}
              onClick={() => resetPhotoTweaks()}
            >
              {t('photos.resetAll')}
            </Button>
          )}
        </div>
      )}

      {doc.photos.length === 0 ? (
        <div className="photos-empty">
          <p className="t-body-s" style={{ margin: 0 }}>
            {t('photos.empty')}
          </p>
        </div>
      ) : (
        <ul className="photo-list" role="list">
          {doc.photos.map((photo, idx) => {
            const selected = photo.id === selectedId;
            const tweaked =
              Math.abs(photo.dx) > 0.001 ||
              Math.abs(photo.dy) > 0.001 ||
              Math.abs(photo.dRot) > 0.1 ||
              Math.abs(photo.cropZoom - 1) > 0.01;
            return (
              <li
                key={photo.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOverIdx(idx);
                }}
                onDragLeave={() => {
                  if (overIdx === idx) setOverIdx(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIdx !== null && dragIdx !== idx) {
                    reorderPhoto(dragIdx, idx);
                  }
                  setDragIdx(null);
                  setOverIdx(null);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setOverIdx(null);
                }}
                className={`photo-row ${selected ? 'selected' : ''} ${overIdx === idx && dragIdx !== idx ? 'drag-over' : ''}`}
                onClick={() => setSelectedId(selected ? null : photo.id)}
              >
                <span className="photo-grip" aria-hidden="true">
                  <GripVertical size={14} />
                </span>
                <div className="photo-thumb-wrap">
                  <img src={photo.url} alt={photo.name} className="photo-thumb" />
                  <span className="photo-idx">{idx + 1}</span>
                </div>
                <div className="photo-info">
                  <span className="photo-name">{photo.name}</span>
                  <span className="photo-dims t-mono">
                    {photo.width}×{photo.height}
                    {tweaked ? ' · •' : ''}
                  </span>
                </div>
                <div className="photo-row-btns" onClick={(e) => e.stopPropagation()}>
                  <IconButton
                    size="sm"
                    label={t('photos.moveUp')}
                    onClick={() => movePhoto(photo.id, -1)}
                  >
                    <ArrowUp size={14} />
                  </IconButton>
                  <IconButton
                    size="sm"
                    label={t('photos.moveDown')}
                    onClick={() => movePhoto(photo.id, 1)}
                  >
                    <ArrowDown size={14} />
                  </IconButton>
                  <IconButton
                    size="sm"
                    label={t('photos.duplicate')}
                    onClick={() => duplicatePhoto(photo.id)}
                  >
                    <Copy size={14} />
                  </IconButton>
                  <IconButton
                    size="sm"
                    label={t('photos.remove')}
                    onClick={() => removePhoto(photo.id)}
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
