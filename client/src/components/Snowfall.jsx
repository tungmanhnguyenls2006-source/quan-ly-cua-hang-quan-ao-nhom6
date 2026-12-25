import { useEffect, useRef } from 'react';
import { Snowflake } from 'lucide-react';
import { useShop } from '../context/ShopContext';

export function SnowToggle() {
  const { snow, setSnow } = useShop();
  return (
    <button
      onClick={() => setSnow(!snow)}
      aria-pressed={snow}
      aria-label={snow ? 'Tắt tuyết rơi' : 'Bật tuyết rơi'}
      title={snow ? 'Tắt tuyết rơi' : 'Bật tuyết rơi'}
      className={`fixed bottom-5 left-5 z-40 flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold shadow-lg transition hover:scale-105 ${snow ? 'bg-noel text-white' : 'bg-white text-ink ring-1 ring-black/10'}`}
    >
      <Snowflake size={16} className={snow ? 'animate-spin [animation-duration:6s]' : ''} />
      Tuyết {snow ? 'BẬT' : 'TẮT'}
    </button>
  );
}

export default function Snowfall() {
  const { snow } = useShop();
  const ref = useRef(null);
  useEffect(() => {
    if (!snow) return undefined;
    const cv = ref.current;
    const ctx = cv.getContext('2d');
    let w, h, raf;
    const resize = () => { w = cv.width = window.innerWidth; h = cv.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const flakes = Array.from({ length: 70 }, () => ({
      x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
      r: 1 + Math.random() * 2.6, s: 0.4 + Math.random() * 1, d: Math.random() * Math.PI * 2,
    }));
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.shadowColor = 'rgba(0,0,0,.25)';
      ctx.shadowBlur = 3;
      for (const f of flakes) {
        f.y += f.s; f.d += 0.015; f.x += Math.sin(f.d) * 0.5;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [snow]);
  if (!snow) return null;
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[35]" />;
}
