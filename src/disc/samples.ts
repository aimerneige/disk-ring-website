import type { PhotoItem } from './model';

interface SampleSpec {
  title: string;
  palette: [string, string, string];
  motif: 'sun' | 'waves' | 'peaks' | 'grid' | 'moon' | 'petals' | 'prism' | 'arch' | 'stars' | 'horizon';
}

const SAMPLE_SPECS: SampleSpec[] = [
  { title: 'Sunset Coast', palette: ['#FF7E5F', '#FEB47B', '#2B1B3D'], motif: 'sun' },
  { title: 'Kyoto Mist', palette: ['#2E5266', '#6E8898', '#D3D0CB'], motif: 'peaks' },
  { title: 'Indigo Tide', palette: ['#1B263B', '#415A77', '#E0E1DD'], motif: 'waves' },
  { title: 'Sakura Light', palette: ['#F8BBD0', '#F48FB1', '#4A154B'], motif: 'petals' },
  { title: 'Alpine Dawn', palette: ['#4A5568', '#90CDF4', '#F7FAFC'], motif: 'horizon' },
  { title: 'Golden Hour', palette: ['#D97706', '#FCD34D', '#451A03'], motif: 'arch' },
  { title: 'Midnight Moon', palette: ['#0F172A', '#334155', '#F8FAFC'], motif: 'moon' },
  { title: 'Prism Studio', palette: ['#6D28D9', '#38BDF8', '#F472B6'], motif: 'prism' },
  { title: 'Botanical', palette: ['#14532D', '#4ADE80', '#ECFDF5'], motif: 'grid' },
  { title: 'Starfield', palette: ['#1E1B4B', '#6366F1', '#E0E7FF'], motif: 'stars' },
];

function createSampleDataUrl(spec: SampleSpec, index: number): string {
  const size = 480;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const [c1, c2, c3] = spec.palette;
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.65, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  switch (spec.motif) {
    case 'sun': {
      ctx.fillStyle = 'rgba(255, 248, 225, 0.92)';
      ctx.beginPath();
      ctx.arc(size * 0.52, size * 0.42, size * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c3;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.68);
      ctx.quadraticCurveTo(size * 0.35, size * 0.56, size * 0.68, size * 0.68);
      ctx.quadraticCurveTo(size * 0.85, size * 0.74, size, size * 0.65);
      ctx.lineTo(size, size);
      ctx.lineTo(0, size);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'peaks': {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(0, size * 0.75);
      ctx.lineTo(size * 0.32, size * 0.36);
      ctx.lineTo(size * 0.62, size * 0.72);
      ctx.lineTo(size * 0.82, size * 0.44);
      ctx.lineTo(size, size * 0.7);
      ctx.lineTo(size, size);
      ctx.lineTo(0, size);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(20, 34, 46, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, size * 0.85);
      ctx.lineTo(size * 0.45, size * 0.48);
      ctx.lineTo(size * 0.78, size * 0.82);
      ctx.lineTo(size, size * 0.64);
      ctx.lineTo(size, size);
      ctx.lineTo(0, size);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'waves': {
      for (let w = 0; w < 5; w++) {
        ctx.fillStyle = `rgba(255,255,255,${0.12 + w * 0.08})`;
        ctx.beginPath();
        const y0 = size * (0.36 + w * 0.12);
        ctx.moveTo(0, y0);
        for (let x = 0; x <= size; x += 24) {
          ctx.lineTo(x, y0 + Math.sin(x * 0.018 + w * 1.2) * 18);
        }
        ctx.lineTo(size, size);
        ctx.lineTo(0, size);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'petals': {
      ctx.translate(size / 2, size / 2);
      for (let p = 0; p < 7; p++) {
        ctx.rotate((Math.PI * 2) / 7);
        ctx.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.72)' : 'rgba(255,235,242,0.5)';
        ctx.beginPath();
        ctx.ellipse(0, -size * 0.16, size * 0.09, size * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = c3;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.06, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'moon': {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(size * 0.56, size * 0.36, size * 0.17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(size * 0.63, size * 0.32, size * 0.15, 0, Math.PI * 2);
      ctx.fill();
      for (let s = 0; s < 18; s++) {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(((s * 97 + 40) % (size - 40)) + 20, ((s * 61 + 30) % (size - 80)) + 20, (s % 3) + 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'prism': {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * 0.16);
      ctx.lineTo(size * 0.82, size * 0.78);
      ctx.lineTo(size * 0.18, size * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 4;
      ctx.stroke();
      break;
    }
    case 'arch': {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(size / 2, size * 0.56, size * 0.28, Math.PI, 0);
      ctx.lineTo(size * 0.78, size);
      ctx.lineTo(size * 0.22, size);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,250,235,0.88)';
      ctx.beginPath();
      ctx.arc(size / 2, size * 0.54, size * 0.11, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'grid': {
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 3;
      for (let r = 1; r <= 4; r++) {
        ctx.beginPath();
        ctx.arc(size * 0.5, size * 0.5, r * 48, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.beginPath();
      ctx.ellipse(size * 0.5, size * 0.5, 42, 95, Math.PI / 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'stars': {
      for (let s = 0; s < 32; s++) {
        const x = ((s * 131 + 37) % (size - 32)) + 16;
        const y = ((s * 83 + 29) % (size - 32)) + 16;
        const r = (s % 4) * 1.4 + 1.5;
        ctx.fillStyle = `rgba(255,255,255,${0.4 + (s % 5) * 0.12})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(size * 0.5, size * 0.5, size * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'horizon': {
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.beginPath();
      ctx.arc(size * 0.35, size * 0.38, size * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(0, size * 0.55, size, size * 0.45);
      for (let l = 0; l < 6; l++) {
        ctx.fillStyle = `rgba(255,255,255,${0.45 - l * 0.06})`;
        ctx.fillRect(size * (0.2 + l * 0.04), size * (0.6 + l * 0.055), size * (0.6 - l * 0.08), 5);
      }
      break;
    }
  }
  ctx.restore();

  // Subtle film grain & frame number mark
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.font = '600 18px ui-monospace, monospace';
  ctx.fillText(`0${index + 1}`.slice(-2), 26, size - 26);

  return canvas.toDataURL('image/png');
}

export function generateSamplePhotos(): PhotoItem[] {
  return SAMPLE_SPECS.map((spec, idx) => ({
    id: `sample-${idx}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: spec.title,
    url: createSampleDataUrl(spec, idx),
    width: 480,
    height: 480,
    dx: 0,
    dy: 0,
    dRot: 0,
    dScale: 1,
    cropX: 0,
    cropY: 0,
    cropZoom: 1,
  }));
}
