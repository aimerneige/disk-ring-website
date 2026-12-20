import type React from 'react';

/**
 * Triggers a Material 3 radial ripple wave inside any `.rpl-host` element.
 */
export function triggerRipple(e: React.PointerEvent<HTMLElement>) {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  const host = e.currentTarget;
  if (host.hasAttribute('disabled') || host.getAttribute('aria-disabled') === 'true') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const rect = host.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y)) * 1.15;

  const wave = document.createElement('span');
  wave.className = 'rpl-wave';
  wave.style.width = `${radius * 2}px`;
  wave.style.height = `${radius * 2}px`;
  wave.style.left = `${x - radius}px`;
  wave.style.top = `${y - radius}px`;
  host.appendChild(wave);

  const fadeOut = () => {
    wave.classList.add('rpl-out');
    window.setTimeout(() => wave.remove(), 400);
  };

  window.addEventListener('pointerup', fadeOut, { once: true });
  window.addEventListener('pointercancel', fadeOut, { once: true });
  window.setTimeout(fadeOut, 520);
}
