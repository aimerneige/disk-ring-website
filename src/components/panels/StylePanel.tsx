import { useI18n } from '../../lib/i18n';
import { useDiscStore } from '../../disc/store';
import type { BgType, FrameStyle } from '../../disc/model';
import { ColorField, Section, Segmented, Slider, Switch } from '../ui';

const FRAME_COLORS = ['#FFFFFF', '#FAF6EE', '#F1ECE1', '#1E1D24', '#0F172A', '#EADDFF'];
const BG_COLORS = ['#F3EDF7', '#FFFFFF', '#FAF6EE', '#18181F', '#141B2D', '#2D1B4E'];

export function StylePanel() {
  const { t } = useI18n();
  const { doc, updateDoc, commitHistorySnapshot } = useDiscStore();
  const { style } = doc;

  const setStyle = (patch: Partial<typeof style>, record = false) => {
    updateDoc((prev) => ({ ...prev, style: { ...prev.style, ...patch } }), record);
  };

  const frames: { value: FrameStyle; label: string }[] = [
    { value: 'clean', label: t('style.frame.clean') },
    { value: 'classic', label: t('style.frame.classic') },
    { value: 'polaroid', label: t('style.frame.polaroid') },
    { value: 'hairline', label: t('style.frame.hairline') },
  ];

  const bgTypes: { value: BgType; label: string }[] = [
    { value: 'transparent', label: t('style.bgType.transparent') },
    { value: 'solid', label: t('style.bgType.solid') },
    { value: 'radial', label: t('style.bgType.radial') },
  ];

  return (
    <div className="panel-stack">
      <Section title={t('style.frame')}>
        <Segmented
          label={t('style.frame')}
          value={style.frameStyle}
          options={frames}
          onChange={(v) => setStyle({ frameStyle: v }, true)}
        />
        {style.frameStyle !== 'clean' && (
          <>
            <Slider
              label={t('style.borderWidth')}
              value={style.borderWidth}
              min={1}
              max={14}
              step={0.5}
              unit="%"
              onChange={(v) => setStyle({ borderWidth: v })}
              onCommit={commitHistorySnapshot}
            />
            <ColorField
              label={t('style.frameColor')}
              value={style.frameColor}
              presets={FRAME_COLORS}
              onChange={(hex) => setStyle({ frameColor: hex }, true)}
            />
          </>
        )}
        <Slider
          label={t('style.borderRadius')}
          value={style.borderRadius}
          min={0}
          max={18}
          step={0.5}
          unit="%"
          onChange={(v) => setStyle({ borderRadius: v })}
          onCommit={commitHistorySnapshot}
        />
      </Section>

      <Section title={t('style.shadow')}>
        <Slider
          label={t('style.shadowBlur')}
          value={style.shadowBlur}
          min={0}
          max={36}
          step={1}
          unit="px"
          onChange={(v) => setStyle({ shadowBlur: v })}
          onCommit={commitHistorySnapshot}
        />
        <Slider
          label={t('style.shadowOpacity')}
          value={Math.round(style.shadowOpacity * 100)}
          min={0}
          max={65}
          step={1}
          unit="%"
          onChange={(v) => setStyle({ shadowOpacity: v / 100 })}
          onCommit={commitHistorySnapshot}
        />
      </Section>

      <Section title={t('style.background')}>
        <Segmented
          label={t('style.background')}
          value={style.bgType}
          options={bgTypes}
          onChange={(v) => setStyle({ bgType: v }, true)}
        />
        {style.bgType !== 'transparent' && (
          <ColorField
            label={t('style.bgColor')}
            value={style.bgColor}
            presets={BG_COLORS}
            onChange={(hex) => setStyle({ bgColor: hex }, true)}
          />
        )}
        {style.bgType === 'radial' && (
          <ColorField
            label={t('style.bgColor2')}
            value={style.bgColor2}
            presets={BG_COLORS}
            onChange={(hex) => setStyle({ bgColor2: hex }, true)}
          />
        )}
      </Section>

      <Section title={t('style.ringText')}>
        <input
          type="text"
          className="md-text-input"
          value={style.ringText}
          placeholder={t('style.ringTextPlaceholder')}
          maxLength={80}
          onChange={(e) => setStyle({ ringText: e.target.value })}
          onBlur={commitHistorySnapshot}
        />
        {style.ringText.trim().length > 0 && (
          <>
            <Slider
              label={t('style.ringTextSize')}
              value={style.ringTextSize}
              min={10}
              max={28}
              step={1}
              unit="px"
              onChange={(v) => setStyle({ ringTextSize: v })}
              onCommit={commitHistorySnapshot}
            />
            <Switch
              label={t('style.ringTextRepeat')}
              checked={style.ringTextRepeat}
              onChange={(checked) => setStyle({ ringTextRepeat: checked }, true)}
            />
            <ColorField
              label={t('style.ringTextColor')}
              value={style.ringTextColor}
              presets={['#1D1B20', '#49454F', '#FFFFFF', '#6750A4', '#0B6E99', '#B3261E']}
              onChange={(hex) => setStyle({ ringTextColor: hex }, true)}
            />
          </>
        )}
      </Section>
    </div>
  );
}
