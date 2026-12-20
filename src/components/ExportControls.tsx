import React, { useImperativeHandle, useRef, useState } from 'react';
import { ChevronDown, Copy, Download } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useFeedback } from '../lib/feedback';
import { useDiscStore } from '../disc/store';
import { copyDiscImageToClipboard, downloadDiscImage } from '../disc/export';
import type { ExportFormat } from '../disc/model';
import { Button, IconButton, PopoverMenu, Segmented, Switch } from './ui';

export interface ExportControlsHandle {
  download: () => void;
  copy: () => void;
}

const SIZES: (1024 | 2048 | 3000 | 4096)[] = [1024, 2048, 3000, 4096];
const FORMATS: ExportFormat[] = ['png', 'webp', 'jpeg'];

export const ExportControls = React.forwardRef<ExportControlsHandle, { compact?: boolean }>(
  function ExportControls({ compact = false }, ref) {
    const { t } = useI18n();
    const { toast } = useFeedback();
    const { doc, imageMap, updateDoc } = useDiscStore();

    const [menuOpen, setMenuOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const settingsBtnRef = useRef<HTMLButtonElement>(null);

    const setExport = (patch: Partial<typeof doc.exportConfig>) => {
      updateDoc((prev) => ({ ...prev, exportConfig: { ...prev.exportConfig, ...patch } }), false);
    };

    const handleDownload = async () => {
      if (doc.photos.length === 0) {
        toast(t('export.empty'), 'error');
        return;
      }
      setBusy(true);
      try {
        // Yield a frame so spinner shows cleanly for 4K renders
        await new Promise((r) => requestAnimationFrame(r));
        const { filename, size } = await downloadDiscImage(doc, imageMap);
        toast(t('export.saved', { name: filename, size }), 'success');
      } catch {
        toast(t('export.copyFailed'), 'error');
      } finally {
        setBusy(false);
      }
    };

    const handleCopy = async () => {
      if (doc.photos.length === 0) {
        toast(t('export.empty'), 'error');
        return;
      }
      setBusy(true);
      try {
        await new Promise((r) => requestAnimationFrame(r));
        await copyDiscImageToClipboard(doc, imageMap);
        toast(t('export.copied'), 'success');
      } catch {
        toast(t('export.copyFailed'), 'error');
      } finally {
        setBusy(false);
      }
    };

    useImperativeHandle(ref, () => ({
      download: handleDownload,
      copy: handleCopy,
    }));

    return (
      <div className="export-bar">
        {!compact && (
          <IconButton
            size="sm"
            label={`${t('export.copy')} (Ctrl+Shift+C)`}
            disabled={doc.photos.length === 0 || busy}
            onClick={handleCopy}
          >
            <Copy size={16} />
          </IconButton>
        )}

        <div className="export-split">
          <Button
            variant="filled"
            size="sm"
            loading={busy}
            disabled={doc.photos.length === 0}
            icon={<Download size={16} />}
            onClick={handleDownload}
          >
            {t('export.download')}
          </Button>
          <IconButton
            ref={settingsBtnRef}
            size="sm"
            variant="tonal"
            label={t('export.settings')}
            selected={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <ChevronDown size={16} />
          </IconButton>
        </div>

        <PopoverMenu
          open={menuOpen}
          anchorRef={settingsBtnRef}
          onClose={() => setMenuOpen(false)}
          width={290}
        >
          <div className="export-popover">
            <div className="field-block">
              <span className="field-label">{t('export.resolution')}</span>
              <Segmented
                label={t('export.resolution')}
                value={doc.exportConfig.size}
                options={SIZES.map((s) => ({ value: s, label: `${s}` }))}
                onChange={(size) => setExport({ size })}
              />
            </div>

            <div className="field-block">
              <span className="field-label">{t('export.format')}</span>
              <Segmented
                label={t('export.format')}
                value={doc.exportConfig.format}
                options={FORMATS.map((f) => ({ value: f, label: f.toUpperCase() }))}
                onChange={(format) => setExport({ format })}
              />
            </div>

            <Switch
              label={t('export.clipMask')}
              checked={doc.exportConfig.clipMask}
              onChange={(clipMask) => setExport({ clipMask })}
            />

            {doc.exportConfig.format !== 'jpeg' && (
              <Switch
                label={t('export.transparentBg')}
                checked={doc.exportConfig.transparentOutside}
                onChange={(transparentOutside) => setExport({ transparentOutside })}
              />
            )}

            <Switch
              label={t('export.applyTone')}
              checked={doc.exportConfig.applyTone}
              onChange={(applyTone) => setExport({ applyTone })}
            />
          </div>
        </PopoverMenu>
      </div>
    );
  },
);
