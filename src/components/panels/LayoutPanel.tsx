import { Dices } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { useDiscStore } from '../../disc/store';
import type { CardAspect, CardOrientation, LayoutPresetId } from '../../disc/model';
import { Button, Section, Segmented, Slider, Switch } from '../ui';

const PRESETS: LayoutPresetId[] = ['stacked', 'polaroid', 'fan', 'double', 'scattered'];

function PresetThumb({ id }: { id: LayoutPresetId }) {
  const dots = id === 'double' ? 10 : 7;
  return (
    <svg viewBox="0 0 60 60" width="46" height="46" aria-hidden="true">
      <circle cx="30" cy="30" r="27" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.2" />
      <circle cx="30" cy="30" r="9.5" fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
      {Array.from({ length: dots }).map((_, i) => {
        const isInner = id === 'double' && i >= 6;
        const count = id === 'double' ? (isInner ? 4 : 6) : dots;
        const idx = id === 'double' && isInner ? i - 6 : i;
        const angle = (idx / count) * Math.PI * 2 - Math.PI / 2 + (isInner ? Math.PI / 4 : 0);
        const r =
          id === 'double'
            ? isInner
              ? 14
              : 21.5
            : id === 'scattered'
              ? 18.5 + ((i % 3) - 1) * 2.6
              : 18.5;
        const cx = 30 + Math.cos(angle) * r;
        const cy = 30 + Math.sin(angle) * r;
        const baseDeg =
          id === 'fan'
            ? (angle * 180) / Math.PI
            : (angle * 180) / Math.PI + 90 + (id === 'scattered' ? (i % 2 ? 14 : -14) : id === 'polaroid' ? (i % 2 ? 7 : -5) : -5);
        const rw = id === 'double' ? 8.5 : 10.5;
        const rh = id === 'polaroid' ? 12.2 : id === 'fan' ? 8 : 9.5;
        return (
          <rect
            key={i}
            x={cx - rw / 2}
            y={cy - rh / 2}
            width={rw}
            height={rh}
            rx="1.5"
            fill="var(--md-surface-container-lowest)"
            stroke="currentColor"
            strokeWidth="1.35"
            transform={`rotate(${baseDeg} ${cx} ${cy})`}
          />
        );
      })}
    </svg>
  );
}

export function LayoutPanel() {
  const { t } = useI18n();
  const { doc, updateDoc, commitHistorySnapshot, selectLayoutPreset, reScatter } = useDiscStore();
  const { layout } = doc;

  const setLayout = (patch: Partial<typeof layout>, record = false) => {
    updateDoc((prev) => ({ ...prev, layout: { ...prev.layout, ...patch } }), record);
  };

  const aspects: { value: CardAspect; label: string }[] = [
    { value: 'auto', label: t('layout.aspect.auto') },
    { value: '1:1', label: t('layout.aspect.1:1') },
    { value: '4:3', label: t('layout.aspect.4:3') },
    { value: '3:4', label: t('layout.aspect.3:4') },
    { value: '3:2', label: t('layout.aspect.3:2') },
  ];

  const orientations: { value: CardOrientation; label: string }[] = [
    { value: 'tangent', label: t('layout.orient.tangent') },
    { value: 'radial', label: t('layout.orient.radial') },
    { value: 'upright', label: t('layout.orient.upright') },
    { value: 'alternating', label: t('layout.orient.alternating') },
  ];

  return (
    <div className="panel-stack">
      <Section title={t('layout.presets')}>
        <div className="preset-grid">
          {PRESETS.map((id) => {
            const active = layout.preset === id;
            return (
              <button
                key={id}
                type="button"
                className={`preset-card rpl-host ${active ? 'active' : ''}`}
                aria-pressed={active}
                onClick={() => selectLayoutPreset(id)}
              >
                <PresetThumb id={id} />
                <span className="preset-name">{t(`layout.preset.${id}`)}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title={t('layout.geometry')}>
        <Slider
          label={t('layout.cardScale')}
          value={Math.round(layout.cardScale * 100)}
          min={16}
          max={58}
          step={1}
          unit="%"
          onChange={(v) => setLayout({ cardScale: v / 100 })}
          onCommit={commitHistorySnapshot}
        />
        <Slider
          label={t('layout.ringRadius')}
          value={Math.round(layout.ringRadius * 100)}
          min={45}
          max={88}
          step={1}
          unit="%"
          onChange={(v) => setLayout({ ringRadius: v / 100 })}
          onCommit={commitHistorySnapshot}
        />
        <Slider
          label={t('layout.startAngle')}
          value={layout.startAngle}
          min={-180}
          max={180}
          step={1}
          unit="°"
          onChange={(v) => setLayout({ startAngle: v })}
          onCommit={commitHistorySnapshot}
        />
        <div className="field-block">
          <span className="field-label">{t('layout.cardAspect')}</span>
          <Segmented
            label={t('layout.cardAspect')}
            value={layout.aspect}
            options={aspects}
            onChange={(v) => setLayout({ aspect: v }, true)}
          />
        </div>
        <div className="field-block">
          <span className="field-label">{t('layout.orientation')}</span>
          <Segmented
            label={t('layout.orientation')}
            value={layout.orientation}
            options={orientations}
            onChange={(v) => setLayout({ orientation: v }, true)}
          />
        </div>
      </Section>

      <Section
        title={t('layout.dynamics')}
        action={
          <Button
            variant="text"
            size="sm"
            icon={<Dices size={15} />}
            onClick={reScatter}
          >
            {t('toolbar.scatter')}
          </Button>
        }
      >
        <Slider
          label={t('layout.angleJitter')}
          value={layout.angleJitter}
          min={0}
          max={30}
          step={1}
          unit="°"
          onChange={(v) => setLayout({ angleJitter: v })}
          onCommit={commitHistorySnapshot}
        />
        <Slider
          label={t('layout.radialJitter')}
          value={Math.round(layout.radialJitter * 100)}
          min={0}
          max={14}
          step={0.5}
          unit="%"
          onChange={(v) => setLayout({ radialJitter: v / 100 })}
          onCommit={commitHistorySnapshot}
        />
        <Slider
          label={t('layout.tiltBias')}
          value={layout.tiltBias}
          min={-45}
          max={45}
          step={1}
          unit="°"
          onChange={(v) => setLayout({ tiltBias: v })}
          onCommit={commitHistorySnapshot}
        />
        <Switch
          label={t('layout.cyclicWeave')}
          hint={t('layout.cyclicWeaveHint')}
          checked={layout.cyclicWeave}
          onChange={(checked) => setLayout({ cyclicWeave: checked }, true)}
        />
      </Section>
    </div>
  );
}
