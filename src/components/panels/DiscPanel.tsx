import { RotateCcw } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { useDiscStore } from '../../disc/store';
import { DISC_PRESETS, type DiscPresetId, type PreviewMode } from '../../disc/model';
import { Button, Section, Slider, Switch } from '../ui';

const DISC_IDS: DiscPresetId[] = ['cd', 'dvd', 'bd', 'mini', 'printable', 'custom'];

const PREVIEW_MODES: { id: PreviewMode; swatch: string }[] = [
  { id: 'color', swatch: 'conic-gradient(#ff7e5f, #ffd86f, #4ade80, #38bdf8, #a78bfa, #ff7e5f)' },
  { id: 'cd', swatch: 'linear-gradient(135deg, #b8e3ea, #e9f7fa, #7db8cc)' },
  { id: 'dvd', swatch: 'linear-gradient(135deg, #4b388c, #9a82db, #38256e)' },
  { id: 'bd', swatch: 'linear-gradient(135deg, #2b4e8f, #67b2f8, #3d52a0)' },
  { id: 'mono', swatch: 'linear-gradient(135deg, #1f1f24, #d4d4dc)' },
];

export function DiscPanel() {
  const { t } = useI18n();
  const { doc, updateDoc, commitHistorySnapshot, selectDiscPreset } = useDiscStore();
  const { disc } = doc;

  const diameterMm = disc.preset === 'mini' ? 80 : 120;
  const radiusMm = diameterMm / 2;

  const setDisc = (patch: Partial<typeof disc>, record = false) => {
    updateDoc((prev) => ({ ...prev, disc: { ...prev.disc, ...patch } }), record);
  };

  const hasToneChanges =
    disc.grayscale || disc.contrast !== 0 || disc.brightness !== 0 || Math.abs(disc.gamma - 1) > 0.01;

  return (
    <div className="panel-stack">
      <Section title={t('disc.preset')}>
        <div className="disc-preset-list">
          {DISC_IDS.map((id) => {
            const active = disc.preset === id;
            const spec = id === 'custom' ? null : DISC_PRESETS[id];
            return (
              <button
                key={id}
                type="button"
                className={`disc-chip rpl-host ${active ? 'active' : ''}`}
                aria-pressed={active}
                onClick={() => selectDiscPreset(id)}
              >
                <span className="disc-chip-title">{t(`disc.preset.${id}`)}</span>
                {spec && (
                  <span className="disc-chip-spec t-mono">
                    Ø{spec.diameterMm} · R {spec.innerMm}–{spec.outerMm} mm
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title={t('disc.geometry')}>
        <Slider
          label={t('disc.innerRatio')}
          value={Number((disc.innerRatio * radiusMm).toFixed(1))}
          min={Math.round(radiusMm * 0.2)}
          max={Math.round(radiusMm * 0.68)}
          step={0.5}
          unit=" mm"
          onChange={(mm) =>
            setDisc({
              preset: 'custom',
              innerRatio: Math.min(disc.outerRatio - 0.14, mm / radiusMm),
            })
          }
          onCommit={commitHistorySnapshot}
        />
        <Slider
          label={t('disc.outerRatio')}
          value={Number((disc.outerRatio * radiusMm).toFixed(1))}
          min={Math.round(radiusMm * 0.78)}
          max={radiusMm}
          step={0.5}
          unit=" mm"
          onChange={(mm) =>
            setDisc({
              preset: 'custom',
              outerRatio: Math.max(disc.innerRatio + 0.14, mm / radiusMm),
            })
          }
          onCommit={commitHistorySnapshot}
        />
        <Switch
          label={t('disc.clipToAnnulus')}
          hint={t('disc.clipHint')}
          checked={disc.clipToAnnulus}
          onChange={(checked) => setDisc({ clipToAnnulus: checked }, true)}
        />
      </Section>

      <Section title={t('disc.preview')}>
        <div className="preview-mode-grid">
          {PREVIEW_MODES.map((m) => {
            const active = disc.previewMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                className={`preview-pill rpl-host ${active ? 'active' : ''}`}
                aria-pressed={active}
                onClick={() => setDisc({ previewMode: m.id }, true)}
              >
                <span className="preview-dot" style={{ background: m.swatch }} />
                <span>{t(`disc.preview.${m.id}`)}</span>
              </button>
            );
          })}
        </div>
        <p className="t-body-s" style={{ margin: 0, color: 'var(--md-on-surface-variant)' }}>
          {t('disc.previewNote')}
        </p>
      </Section>

      <Section
        title={t('disc.tone')}
        action={
          hasToneChanges && (
            <Button
              variant="text"
              size="sm"
              icon={<RotateCcw size={13} />}
              onClick={() =>
                setDisc({ grayscale: false, contrast: 0, brightness: 0, gamma: 1.0 }, true)
              }
            >
              {t('common.reset')}
            </Button>
          )
        }
      >
        <Switch
          label={t('disc.grayscale')}
          checked={disc.grayscale}
          onChange={(checked) => setDisc({ grayscale: checked }, true)}
        />
        <Slider
          label={t('disc.contrast')}
          value={disc.contrast}
          min={-50}
          max={80}
          step={1}
          onChange={(v) => setDisc({ contrast: v })}
          onCommit={commitHistorySnapshot}
        />
        <Slider
          label={t('disc.brightness')}
          value={disc.brightness}
          min={-40}
          max={40}
          step={1}
          onChange={(v) => setDisc({ brightness: v })}
          onCommit={commitHistorySnapshot}
        />
        <Slider
          label={t('disc.gamma')}
          value={disc.gamma}
          min={0.5}
          max={2.0}
          step={0.05}
          onChange={(v) => setDisc({ gamma: v })}
          onCommit={commitHistorySnapshot}
        />
      </Section>
    </div>
  );
}
