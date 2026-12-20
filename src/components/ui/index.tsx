import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { triggerRipple } from '../../lib/ripple';
import { useFeedback } from '../../lib/feedback';

/* ───────── Logo ───────── */
export function Logo({ size = 30, spinning = false }: { size?: number; spinning?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      style={{
        flex: 'none',
        animation: spinning ? 'spin-slow 8s linear infinite' : undefined,
      }}
    >
      <circle cx="32" cy="32" r="29" fill="var(--md-primary-container)" stroke="var(--md-primary)" strokeWidth="2.5" />
      <g fill="var(--md-primary)" fillOpacity="0.88" stroke="var(--md-surface)" strokeWidth="1.5">
        <rect x="25" y="7" width="14" height="11" rx="2.2" transform="rotate(-8 32 12.5)" />
        <rect x="44" y="18" width="14" height="11" rx="2.2" transform="rotate(52 51 23.5)" />
        <rect x="41" y="39" width="14" height="11" rx="2.2" transform="rotate(112 48 44.5)" />
        <rect x="20" y="45" width="14" height="11" rx="2.2" transform="rotate(172 27 50.5)" />
        <rect x="7" y="31" width="14" height="11" rx="2.2" transform="rotate(232 14 36.5)" />
        <rect x="10" y="13" width="14" height="11" rx="2.2" transform="rotate(292 17 18.5)" />
      </g>
      <circle cx="32" cy="32" r="10.5" fill="var(--md-surface)" />
      <circle cx="32" cy="32" r="5.5" fill="none" stroke="var(--md-primary)" strokeWidth="2" strokeOpacity="0.55" />
    </svg>
  );
}

/* ───────── Button ───────── */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'filled' | 'tonal' | 'outlined' | 'text' | 'elevated' | 'danger';
  size?: 'sm' | 'md';
  full?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
}

export function Button({
  variant = 'filled',
  size = 'md',
  full = false,
  loading = false,
  icon,
  trailingIcon,
  className = '',
  disabled,
  children,
  onPointerDown,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`md-btn rpl-host ${variant} ${size} ${full ? 'full' : ''} ${className}`}
      disabled={disabled || loading}
      onPointerDown={(e) => {
        triggerRipple(e);
        onPointerDown?.(e);
      }}
      {...rest}
    >
      {loading ? <span className="md-spinner" aria-hidden="true" /> : icon}
      {children && <span>{children}</span>}
      {trailingIcon}
    </button>
  );
}

/* ───────── IconButton ───────── */
export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  size?: 'sm' | 'md';
  variant?: 'standard' | 'tonal';
  selected?: boolean;
  href?: string;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    label,
    size = 'md',
    variant = 'standard',
    selected = false,
    href,
    className = '',
    children,
    onPointerDown,
    type = 'button',
    ...rest
  },
  ref,
) {
  const cls = `md-icon-btn rpl-host ${size} ${variant === 'tonal' ? 'tonal' : ''} ${selected ? 'selected' : ''} ${className}`;
  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cls}
        aria-label={label}
        title={label}
        onPointerDown={triggerRipple}
      >
        {children}
      </a>
    );
  }
  return (
    <button
      ref={ref}
      type={type}
      className={cls}
      aria-label={label}
      title={label}
      onPointerDown={(e) => {
        triggerRipple(e);
        onPointerDown?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
});

/* ───────── Slider ───────── */
export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  format?: (v: number) => string;
  onChange: (v: number) => void;
  onCommit?: (v: number) => void;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  disabled = false,
  format = (v) => String(Math.round(v * 100) / 100),
  onChange,
  onCommit,
}: SliderProps) {
  const id = useId();
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const latestRef = useRef(value);
  latestRef.current = value;

  const pct = max === min ? 0 : ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100;

  const snap = (v: number) => {
    const snapped = Math.round((v - min) / step) * step + min;
    const dec = (String(step).split('.')[1] ?? '').length;
    return Math.min(max, Math.max(min, Number(snapped.toFixed(dec))));
  };

  const fromPointer = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return value;
    const r = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    const next = snap(min + ratio * (max - min));
    latestRef.current = next;
    onChange(next);
    return next;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    fromPointer(e.clientX);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    fromPointer(e.clientX);
  };

  const onPointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    onCommit?.(latestRef.current);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const big = (max - min) / 10;
    const deltaMap: Record<string, number> = {
      ArrowRight: step,
      ArrowUp: step,
      ArrowLeft: -step,
      ArrowDown: -step,
      PageUp: big,
      PageDown: -big,
    };
    let next: number | null = null;
    if (e.key in deltaMap) next = snap(value + deltaMap[e.key] * (e.shiftKey ? 5 : 1));
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    if (next === null) return;
    e.preventDefault();
    onChange(next);
    onCommit?.(next);
  };

  const finishEdit = (apply: boolean) => {
    if (apply) {
      const parsed = parseFloat(draft.replace(',', '.'));
      if (!Number.isNaN(parsed)) {
        const next = snap(parsed);
        onChange(next);
        onCommit?.(next);
      }
    }
    setEditing(false);
  };

  return (
    <div className={`md-slider ${disabled ? 'disabled' : ''} ${dragging ? 'dragging' : ''}`}>
      <div className="md-slider-head">
        <label htmlFor={id} className="md-slider-label">
          {label}
        </label>
        {editing ? (
          <input
            className="md-slider-chip edit"
            value={draft}
            inputMode="decimal"
            autoFocus
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => finishEdit(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') finishEdit(true);
              if (e.key === 'Escape') finishEdit(false);
            }}
          />
        ) : (
          <button
            type="button"
            className="md-slider-chip"
            disabled={disabled}
            onClick={() => {
              setDraft(format(value));
              setEditing(true);
            }}
          >
            {format(value)}
            {unit && <span className="md-slider-unit">{unit}</span>}
          </button>
        )}
      </div>
      <div
        ref={trackRef}
        className="md-slider-track"
        style={{ '--p': `${pct}%` } as React.CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="md-slider-active" />
        <div className="md-slider-inactive" />
        <div
          id={id}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-label={label}
          className="md-slider-handle"
          onKeyDown={onKeyDown}
        >
          <span className="md-slider-bubble">
            {format(value)}
            {unit}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ───────── Segmented ───────── */
export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

export function Segmented<T extends string | number>({
  options,
  value,
  label,
  onChange,
}: {
  options: SegmentedOption<T>[];
  value: T;
  label: string;
  onChange: (v: T) => void;
}) {
  return (
    <div className="md-seg" role="radiogroup" aria-label={label}>
      {options.map((opt) => {
        const on = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="radio"
            aria-checked={on}
            className={`md-seg-btn rpl-host ${on ? 'on' : ''}`}
            onPointerDown={triggerRipple}
            onClick={() => onChange(opt.value)}
          >
            {opt.icon}
            <span className="md-seg-lbl">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ───────── Switch ───────── */
export function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="md-switch-row">
      <span className="md-switch-text">
        <span className="t-body-m" style={{ fontSize: 13 }}>
          {label}
        </span>
        {hint && <span className="md-switch-hint">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={`md-switch ${checked ? 'on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span className="md-switch-thumb" />
      </button>
    </label>
  );
}

/* ───────── Tabs ───────── */
export function Tabs<T extends string>({
  tabs,
  value,
  label,
  onChange,
}: {
  tabs: { value: T; label: string; icon?: React.ReactNode }[];
  value: T;
  label: string;
  onChange: (v: T) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState({ x: 0, w: 0 });

  useLayoutEffect(() => {
    const update = () => {
      const list = listRef.current;
      const active = list?.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!list || !active) return;
      const lr = list.getBoundingClientRect();
      const ar = active.getBoundingClientRect();
      setInd({ x: ar.left - lr.left + list.scrollLeft + 10, w: Math.max(16, ar.width - 20) });
    };
    update();
    const ro = new ResizeObserver(update);
    if (listRef.current) ro.observe(listRef.current);
    return () => ro.disconnect();
  }, [value, tabs]);

  return (
    <div ref={listRef} className="md-tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={tab.value === value}
          className="md-tab rpl-host"
          onPointerDown={triggerRipple}
          onClick={() => onChange(tab.value)}
        >
          {tab.icon}
          <span>{tab.label}</span>
        </button>
      ))}
      <span
        className="md-tabs-ind"
        style={{ transform: `translateX(${ind.x}px)`, width: `${ind.w}px` }}
      />
    </div>
  );
}

/* ───────── Popover Menu ───────── */
export function PopoverMenu({
  open,
  anchorRef,
  onClose,
  width,
  children,
}: {
  open: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  width?: number;
  children: React.ReactNode;
}) {
  const [pos, setPos] = useState({ top: 0, right: 0 });

  useLayoutEffect(() => {
    if (!open || !anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    setPos({
      top: rect.bottom + 6,
      right: Math.max(8, window.innerWidth - rect.right),
    });
  }, [open, anchorRef]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className="md-menu-backdrop" onClick={onClose} />
      <div
        className="md-menu"
        role="menu"
        style={{ top: pos.top, right: pos.right, width: width ? `${width}px` : undefined }}
      >
        {children}
      </div>
    </>
  );
}

export function MenuItem({
  icon,
  label,
  trailing,
  checked,
  onClick,
}: {
  icon?: React.ReactNode;
  label: string;
  trailing?: string;
  checked?: boolean;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      className={`md-menu-item rpl-host ${checked ? 'checked' : ''}`}
      onPointerDown={triggerRipple}
      onClick={onClick}
    >
      {icon}
      <span>{label}</span>
      {trailing && <span className="md-menu-trailing">{trailing}</span>}
      {checked && !trailing && <Check size={15} style={{ marginLeft: 'auto' }} />}
    </button>
  );
}

/* ───────── ColorField ───────── */
const COLOR_PRESETS = ['#FFFFFF', '#FAF6EE', '#18181B', '#0E172A', '#EADDFF', '#DCEEFF', '#FCE7F3'];

export function ColorField({
  label,
  value,
  onChange,
  presets = COLOR_PRESETS,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  presets?: string[];
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);

  const commit = (raw: string) => {
    const clean = raw.trim().replace(/^#?/, '#');
    if (/^#[0-9a-fA-F]{6}$/.test(clean)) {
      onChange(clean.toUpperCase());
    } else {
      setDraft(value);
    }
  };

  return (
    <div>
      <div className="md-color-row">
        <span style={{ fontSize: 13 }}>{label}</span>
        <div className="md-color-controls">
          <div className="md-color-swatch" style={{ background: value }}>
            <input
              type="color"
              aria-label={label}
              value={value}
              onChange={(e) => onChange(e.target.value.toUpperCase())}
            />
          </div>
          <input
            type="text"
            className="md-color-hex"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => commit(draft)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit(draft);
            }}
          />
        </div>
      </div>
      {presets.length > 0 && (
        <div className="md-color-presets">
          {presets.map((hex) => (
            <button
              key={hex}
              type="button"
              className={`md-swatch-dot ${value.toUpperCase() === hex.toUpperCase() ? 'on' : ''}`}
              style={{ background: hex }}
              aria-label={hex}
              onClick={() => onChange(hex)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ───────── Section ───────── */
export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="md-section">
      <div className="md-section-head">
        <span>{title}</span>
        {action}
      </div>
      {children}
    </section>
  );
}

/* ───────── Dialog ───────── */
export function Dialog({
  open,
  title,
  icon,
  onClose,
  actions,
  children,
}: {
  open: boolean;
  title: string;
  icon?: React.ReactNode;
  onClose: () => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="md-dialog-scrim" role="presentation" onClick={onClose}>
      <div
        className="md-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md-dialog-head">
          {icon}
          <h2 className="t-title-l" style={{ margin: 0 }}>
            {title}
          </h2>
        </div>
        <div className="md-dialog-body">{children}</div>
        {actions && <div className="md-dialog-actions">{actions}</div>}
      </div>
    </div>
  );
}

/* ───────── FeedbackHost ───────── */
export function FeedbackHost() {
  const { toasts, pendingConfirm, resolveConfirm } = useFeedback();

  return (
    <>
      <div className="md-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`md-toast ${t.tone ?? 'neutral'}`}>
            {t.message}
          </div>
        ))}
      </div>
      <Dialog
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.title ?? ''}
        onClose={() => resolveConfirm(false)}
        actions={
          pendingConfirm && (
            <>
              <Button variant="text" onClick={() => resolveConfirm(false)}>
                {pendingConfirm.cancelLabel}
              </Button>
              <Button
                variant={pendingConfirm.danger ? 'danger' : 'filled'}
                onClick={() => resolveConfirm(true)}
              >
                {pendingConfirm.confirmLabel}
              </Button>
            </>
          )
        }
      >
        <p style={{ margin: 0 }}>{pendingConfirm?.message}</p>
      </Dialog>
    </>
  );
}
