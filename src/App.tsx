import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  CircleDot,
  Dices,
  Disc3,
  ExternalLink,
  Images,
  Keyboard,
  Languages,
  Layers,
  Monitor,
  Moon,
  Palette,
  Pause,
  Play,
  Redo2,
  Shuffle,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { I18nProvider, locales, useI18n, type MessageKey } from './lib/i18n';
import { SEEDS, ThemeProvider, useTheme, type ThemeMode } from './lib/theme';
import { FeedbackProvider, useFeedback } from './lib/feedback';
import { DiscStoreProvider, useDiscStore } from './disc/store';
import {
  Button,
  Dialog,
  FeedbackHost,
  IconButton,
  Logo,
  MenuItem,
  PopoverMenu,
  Tabs,
} from './components/ui';
import { LayoutPanel } from './components/panels/LayoutPanel';
import { PhotosPanel } from './components/panels/PhotosPanel';
import { DiscPanel } from './components/panels/DiscPanel';
import { StylePanel } from './components/panels/StylePanel';
import { DiscStage } from './components/stage/DiscStage';
import { ExportControls, type ExportControlsHandle } from './components/ExportControls';

type PanelId = 'layout' | 'photos' | 'disc' | 'style';

const DIS_REPO = 'https://github.com/JiaFeiMiao-K-Cat/DiscImageStudio';

function StudioApp() {
  const { t, locale, setLocale } = useI18n();
  const { mode: themeMode, seed, setTheme } = useTheme();
  const { toast, confirm } = useFeedback();
  const {
    doc,
    selectedId,
    setSelectedId,
    cardEditMode,
    showGuides,
    setShowGuides,
    spinning,
    setSpinning,
    canUndo,
    canRedo,
    undo,
    redo,
    addFiles,
    loadSamples,
    shufflePhotos,
    reScatter,
    clearAllPhotos,
    updatePhoto,
    removePhoto,
  } = useDiscStore();

  const [winWidth, setWinWidth] = useState(() => window.innerWidth);
  const [leftTab, setLeftTab] = useState<PanelId>('layout');
  const [rightTab, setRightTab] = useState<PanelId>('disc');
  const [mediumTab, setMediumTab] = useState<PanelId>('layout');
  const [mobileSheet, setMobileSheet] = useState<PanelId | null>(null);

  const [langOpen, setLangOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [dragDepth, setDragDepth] = useState(0);

  const langBtnRef = useRef<HTMLButtonElement>(null);
  const themeBtnRef = useRef<HTMLButtonElement>(null);
  const exportRef = useRef<ExportControlsHandle>(null);

  useEffect(() => {
    const onResize = () => setWinWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const layoutMode = winWidth >= 1240 ? 'wide' : winWidth >= 840 ? 'medium' : 'compact';

  const getThemeOrigin = (e: React.MouseEvent) => {
    const r = themeBtnRef.current?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: e.clientX, y: e.clientY };
  };

  // Global keyboard shortcuts & clipboard paste
  useEffect(() => {
    const isTyping = (target: EventTarget | null) =>
      target instanceof HTMLElement && target.closest('input, textarea, [contenteditable=true]') !== null;

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target) || document.querySelector('[aria-modal="true"]')) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && key === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if (mod && key === 's') {
        e.preventDefault();
        exportRef.current?.download();
        return;
      }
      if (mod && e.shiftKey && key === 'c') {
        e.preventDefault();
        exportRef.current?.copy();
        return;
      }
      if (mod || e.altKey) return;

      if (e.key === '?') {
        setShortcutsOpen(true);
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        setSpinning((s) => !s);
        return;
      }
      if (e.key === 'Escape') {
        setSelectedId(null);
        return;
      }

      if (!selectedId) return;
      const photo = doc.photos.find((p) => p.id === selectedId);
      if (!photo) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        removePhoto(selectedId);
        return;
      }
      if (e.key === '[' || e.key === ']') {
        e.preventDefault();
        const delta = (e.key === ']' ? 1 : -1) * (e.shiftKey ? 10 : 3);
        updatePhoto(selectedId, { dRot: photo.dRot + delta }, true);
        return;
      }
      if (e.key === '+' || e.key === '=' || e.key === '-') {
        e.preventDefault();
        const factor = e.key === '-' ? 1 / 1.12 : 1.12;
        updatePhoto(
          selectedId,
          { cropZoom: Math.max(1, Math.min(5, Number((photo.cropZoom * factor).toFixed(2)))) },
          true,
        );
        return;
      }

      const arrows: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      if (arrows[e.key]) {
        e.preventDefault();
        const [ax, ay] = arrows[e.key];
        const step = e.shiftKey ? 0.04 : 0.01;
        updatePhoto(selectedId, { dx: photo.dx + ax * step, dy: photo.dy + ay * step }, true);
      }
    };

    const onPaste = async (e: ClipboardEvent) => {
      if (isTyping(e.target)) return;
      const items = Array.from(e.clipboardData?.items ?? []);
      const files = items
        .filter((it) => it.kind === 'file' && it.type.startsWith('image/'))
        .map((it) => it.getAsFile())
        .filter((f): f is File => Boolean(f));
      if (files.length === 0) return;
      e.preventDefault();
      const count = await addFiles(files);
      if (count > 0) toast(t('photos.added', { count }));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  }, [
    doc.photos,
    selectedId,
    undo,
    redo,
    setSpinning,
    setSelectedId,
    updatePhoto,
    removePhoto,
    addFiles,
    toast,
    t,
  ]);

  // Global file drag & drop
  useEffect(() => {
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
    const onDragEnter = (e: DragEvent) => {
      if (hasFiles(e)) setDragDepth((d) => d + 1);
    };
    const onDragLeave = (e: DragEvent) => {
      if (hasFiles(e)) setDragDepth((d) => Math.max(0, d - 1));
    };
    const onDragOver = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault();
    };
    const onDrop = async (e: DragEvent) => {
      setDragDepth(0);
      if (!hasFiles(e)) return;
      e.preventDefault();
      const files = Array.from(e.dataTransfer?.files ?? []);
      const count = await addFiles(files);
      if (count > 0) toast(t('photos.added', { count }));
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [addFiles, toast, t]);

  const handleClear = async () => {
    const ok = await confirm({
      title: t('clear.title'),
      message: t('clear.message'),
      confirmLabel: t('clear.confirm'),
      cancelLabel: t('common.cancel'),
      danger: true,
    });
    if (ok) clearAllPhotos();
  };

  const handleLoadSamples = async () => {
    await loadSamples();
    toast(t('photos.samplesLoaded'));
  };

  const renderPanel = (p: PanelId) => {
    switch (p) {
      case 'layout':
        return <LayoutPanel />;
      case 'photos':
        return <PhotosPanel />;
      case 'disc':
        return <DiscPanel />;
      case 'style':
        return <StylePanel />;
    }
  };

  const allTabs: { value: PanelId; label: string; icon: React.ReactNode }[] = [
    { value: 'layout', label: t('panel.layout'), icon: <Layers size={16} /> },
    {
      value: 'photos',
      label: doc.photos.length > 0 ? `${t('panel.photos')} (${doc.photos.length})` : t('panel.photos'),
      icon: <Images size={16} />,
    },
    { value: 'disc', label: t('panel.disc'), icon: <Disc3 size={16} /> },
    { value: 'style', label: t('panel.style'), icon: <Palette size={16} /> },
  ];

  const themeModes: { value: ThemeMode; icon: React.ReactNode }[] = [
    { value: 'light', icon: <Sun size={16} /> },
    { value: 'dark', icon: <Moon size={16} /> },
    { value: 'system', icon: <Monitor size={16} /> },
  ];

  const themeIcon =
    themeMode === 'system' ? (
      <Monitor size={19} />
    ) : themeMode === 'dark' ? (
      <Moon size={19} />
    ) : (
      <Sun size={19} />
    );

  const stageHint =
    doc.photos.length === 0
      ? t('hint.empty')
      : selectedId
        ? cardEditMode === 'crop'
          ? t('hint.selectedCrop')
          : t('hint.selectedMove')
        : t('hint.idle');

  const shortcutRows: [string[], MessageKey][] = [
    [['Ctrl', 'Z'], 'toolbar.undo'],
    [['Ctrl', 'Shift', 'Z'], 'toolbar.redo'],
    [['Ctrl', 'V'], 'shortcuts.paste'],
    [['Ctrl', 'S'], 'export.download'],
    [['Ctrl', 'Shift', 'C'], 'export.copy'],
    [['Space'], 'shortcuts.spin'],
    [['←', '↑', '→', '↓'], 'shortcuts.nudge'],
    [['[', ']'], 'shortcuts.rotate'],
    [['+', '−'], 'shortcuts.zoom'],
    [['Del'], 'shortcuts.delete'],
    [['Esc'], 'shortcuts.escape'],
    [['?'], 'shortcuts.title'],
  ];

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="topbar">
        <div className="brand">
          <Logo size={30} spinning={spinning} />
          <span className="brand-name">{t('app.name')}</span>
          {winWidth >= 720 && <span className="brand-tag t-body-s">{t('app.tagline')}</span>}
        </div>

        <span className="spacer" />

        {winWidth >= 640 && (
          <span className="privacy-pill t-label-m">
            <CheckCircle2 size={15} />
            {t('app.privacy')}
          </span>
        )}

        <IconButton
          ref={langBtnRef}
          label={t('nav.language')}
          selected={langOpen}
          onClick={() => {
            setThemeOpen(false);
            setLangOpen((v) => !v);
          }}
        >
          <Languages size={19} />
        </IconButton>

        <IconButton
          ref={themeBtnRef}
          label={t('nav.theme')}
          selected={themeOpen}
          onClick={() => {
            setLangOpen(false);
            setThemeOpen((v) => !v);
          }}
        >
          {themeIcon}
        </IconButton>

        <IconButton label={t('nav.discImageStudio')} href={DIS_REPO}>
          <ExternalLink size={18} />
        </IconButton>
      </header>

      {/* Language Menu */}
      <PopoverMenu open={langOpen} anchorRef={langBtnRef} onClose={() => setLangOpen(false)} width={190}>
        {locales.map((l) => (
          <MenuItem
            key={l.meta.code}
            label={l.meta.name}
            trailing={l.meta.code}
            checked={locale === l.meta.code}
            onClick={() => {
              setLocale(l.meta.code);
              setLangOpen(false);
            }}
          />
        ))}
      </PopoverMenu>

      {/* Theme + Accent Menu */}
      <PopoverMenu open={themeOpen} anchorRef={themeBtnRef} onClose={() => setThemeOpen(false)} width={246}>
        {themeModes.map((m) => (
          <MenuItem
            key={m.value}
            icon={m.icon}
            label={t(`theme.${m.value}`)}
            checked={themeMode === m.value}
            onClick={(e) => {
              setTheme({ mode: m.value }, getThemeOrigin(e));
              setThemeOpen(false);
            }}
          />
        ))}
        <div className="seed-head t-label-m">{t('theme.accent')}</div>
        <div className="seeds-row">
          {SEEDS.map((s) => {
            const on = seed === s;
            return (
              <button
                key={s}
                type="button"
                className={`seed-dot ${on ? 'on' : ''}`}
                style={{ background: s }}
                aria-label={`${t('theme.accent')} ${s}`}
                aria-pressed={on}
                onClick={(e) => setTheme({ seed: s }, getThemeOrigin(e))}
              >
                {on && <Check size={15} />}
              </button>
            );
          })}
        </div>
      </PopoverMenu>

      {/* Main Studio Body */}
      <div className="studio-body">
        {/* Left Pane (Wide Desktop) */}
        {layoutMode === 'wide' && (
          <aside className="side-pane left" aria-label={t('panel.label')}>
            <Tabs
              label={t('panel.label')}
              value={leftTab}
              tabs={allTabs.filter((x) => x.value === 'layout' || x.value === 'photos')}
              onChange={setLeftTab}
            />
            <div className="pane-scroll">{renderPanel(leftTab)}</div>
          </aside>
        )}

        {/* Center Work Column */}
        <main className="work-col">
          <div className="canvas-toolbar" role="toolbar" aria-label={t('toolbar.label')}>
            <div className="tool-group">
              <IconButton
                size="sm"
                label={`${t('toolbar.undo')} (Ctrl+Z)`}
                disabled={!canUndo}
                onClick={undo}
              >
                <Undo2 size={16} />
              </IconButton>
              <IconButton
                size="sm"
                label={`${t('toolbar.redo')} (Ctrl+Shift+Z)`}
                disabled={!canRedo}
                onClick={redo}
              >
                <Redo2 size={16} />
              </IconButton>
            </div>

            <div className="tool-pill">
              <IconButton
                size="sm"
                label={t('toolbar.shuffle')}
                disabled={doc.photos.length < 2}
                onClick={shufflePhotos}
              >
                <Shuffle size={16} />
              </IconButton>
              <IconButton
                size="sm"
                label={t('toolbar.scatter')}
                disabled={doc.photos.length === 0}
                onClick={reScatter}
              >
                <Dices size={16} />
              </IconButton>
              <IconButton
                size="sm"
                label={spinning ? t('toolbar.spinStop') : `${t('toolbar.spin')} (Space)`}
                selected={spinning}
                disabled={doc.photos.length === 0}
                onClick={() => setSpinning((s) => !s)}
              >
                {spinning ? <Pause size={16} /> : <Play size={16} />}
              </IconButton>
              <IconButton
                size="sm"
                label={t('toolbar.guides')}
                selected={showGuides}
                onClick={() => setShowGuides((g) => !g)}
              >
                <CircleDot size={16} />
              </IconButton>
            </div>

            <div className="tool-group">
              <IconButton size="sm" label={t('toolbar.samples')} onClick={handleLoadSamples}>
                <Sparkles size={16} />
              </IconButton>
              <IconButton
                size="sm"
                label={t('toolbar.clear')}
                disabled={doc.photos.length === 0}
                onClick={handleClear}
              >
                <Trash2 size={16} />
              </IconButton>
              {layoutMode !== 'compact' && (
                <IconButton
                  size="sm"
                  label={`${t('toolbar.shortcuts')} (?)`}
                  onClick={() => setShortcutsOpen(true)}
                >
                  <Keyboard size={16} />
                </IconButton>
              )}
            </div>

            <span className="spacer" />

            <ExportControls ref={exportRef} compact={layoutMode === 'compact'} />
          </div>

          {/* Interactive Disc Stage */}
          <div className="stage-container">
            <DiscStage />
            {dragDepth > 0 && (
              <div className="drop-overlay" aria-hidden="true">
                <Upload size={34} />
                <span className="t-title-m">{t('drop.title')}</span>
                <span className="t-body-s">{t('drop.hint')}</span>
              </div>
            )}
            <p className="stage-hint" aria-live="polite">
              {stageHint}
            </p>
          </div>

          {/* Compact Mobile Bottom Sheet + Nav */}
          {layoutMode === 'compact' && (
            <>
              {mobileSheet && (
                <div className="mobile-sheet" role="region" aria-label={t(`panel.${mobileSheet}`)}>
                  <div className="mobile-sheet-head">
                    <span className="t-title-m">{t(`panel.${mobileSheet}`)}</span>
                    <IconButton
                      size="sm"
                      label={t('common.close')}
                      onClick={() => setMobileSheet(null)}
                    >
                      <X size={17} />
                    </IconButton>
                  </div>
                  <div className="mobile-sheet-body">{renderPanel(mobileSheet)}</div>
                </div>
              )}
              <nav className="mobile-nav" aria-label={t('panel.label')}>
                {allTabs.map((tab) => {
                  const on = mobileSheet === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      className={`mobile-nav-btn ${on ? 'on' : ''}`}
                      onClick={() => setMobileSheet(on ? null : tab.value)}
                    >
                      <span className="mobile-nav-ind">{tab.icon}</span>
                      <span>{t(`panel.${tab.value}`)}</span>
                    </button>
                  );
                })}
              </nav>
            </>
          )}
        </main>

        {/* Right Pane (Wide or Medium Desktop) */}
        {layoutMode === 'wide' && (
          <aside className="side-pane right" aria-label={t('panel.label')}>
            <Tabs
              label={t('panel.label')}
              value={rightTab}
              tabs={allTabs.filter((x) => x.value === 'disc' || x.value === 'style')}
              onChange={setRightTab}
            />
            <div className="pane-scroll">{renderPanel(rightTab)}</div>
          </aside>
        )}

        {layoutMode === 'medium' && (
          <aside className="side-pane right" aria-label={t('panel.label')}>
            <Tabs
              label={t('panel.label')}
              value={mediumTab}
              tabs={allTabs}
              onChange={setMediumTab}
            />
            <div className="pane-scroll">{renderPanel(mediumTab)}</div>
          </aside>
        )}
      </div>

      {/* Shortcuts Dialog */}
      <Dialog
        open={shortcutsOpen}
        title={t('shortcuts.title')}
        icon={<Keyboard size={20} />}
        onClose={() => setShortcutsOpen(false)}
        actions={
          <Button variant="text" onClick={() => setShortcutsOpen(false)}>
            {t('common.close')}
          </Button>
        }
      >
        <dl className="shortcut-grid">
          {shortcutRows.map(([keys, labelKey]) => (
            <React.Fragment key={labelKey}>
              <dt>
                {keys.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
              </dt>
              <dd>{t(labelKey)}</dd>
            </React.Fragment>
          ))}
        </dl>
        <p className="t-body-s" style={{ marginTop: 16, marginBottom: 0 }}>
          {t('shortcuts.mouse')}
        </p>
      </Dialog>

      <FeedbackHost />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <FeedbackProvider>
          <DiscStoreProvider>
            <StudioApp />
          </DiscStoreProvider>
        </FeedbackProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
