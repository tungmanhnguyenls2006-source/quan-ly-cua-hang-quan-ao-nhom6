import { kindOf } from '../lib/constants';

// Ảnh minh họa dạng vector (không cần ảnh ngoài) - đổi màu theo biến thể được chọn
function shade(hex, amt) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v * amt : (255 - v) * amt))));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}
const luma = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

const TOP = 'M105 60 Q150 85 195 60 L240 80 L275 250 L240 258 L215 150 L212 340 L88 340 L85 150 L60 258 L25 250 L60 80 Z';
const ONESIE = 'M105 55 Q150 80 195 55 L235 78 L262 200 L235 208 L212 130 L215 360 L160 360 L150 240 L140 360 L85 360 L88 130 L65 208 L38 200 L65 78 Z';

export default function Garment({ category, kind, color = '#B91C1C', name = '', className = '' }) {
  const k = kind || kindOf(category);
  const stroke = shade(color, -0.28);
  const dark = shade(color, -0.12);
  const deco = luma(color) > 0.7 ? '#B91C1C' : '#FFFFFF';
  const festive = /giáng sinh|noel|tuyết|tuần lộc/i.test(`${name} ${category}`);
  const common = { fill: color, stroke, strokeWidth: 2.5, strokeLinejoin: 'round' };
  const tree = (
    <g fill={deco} opacity=".92">
      <path d="M150 150 L128 196 L141 196 L122 238 L178 238 L159 196 L172 196 Z" />
      <rect x="146" y="238" width="8" height="12" />
    </g>
  );
  const dots = (
    <g fill={deco} opacity=".85">
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={104 + i * 23} cy={i % 2 ? 190 : 176} r="3.5" />)}
      {[0, 1, 2, 3, 4].map((i) => <circle key={'b' + i} cx={96 + i * 27} cy={i % 2 ? 228 : 214} r="3.5" />)}
    </g>
  );
  let body = null;
  switch (k) {
    case 'down':
      body = (
        <g>
          <path d={TOP} {...common} />
          {[125, 165, 205, 245, 285].map((y) => <path key={y} d={`M${88 + (y - 125) * 0.02} ${y} Q150 ${y + 8} ${212 - (y - 125) * 0.02} ${y}`} fill="none" stroke={stroke} strokeWidth="2" />)}
          {[130, 170, 210].map((y) => <path key={'l' + y} d={`M${50 - (y - 130) * 0.12} ${y} L${78 - (y - 130) * 0.12} ${y + 6}`} stroke={stroke} strokeWidth="2" />)}
          <path d="M112 52 L150 74 L188 52 L192 72 L150 96 L108 72 Z" fill={dark} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M150 90 L150 340" stroke={stroke} strokeWidth="3" />
        </g>
      );
      break;
    case 'jacket':
      body = (
        <g>
          <path d={TOP} {...common} />
          <path d="M112 52 L150 74 L188 52 L192 72 L150 96 L108 72 Z" fill={dark} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M150 90 L150 340" stroke={stroke} strokeWidth="3" />
          <rect x="104" y="240" width="30" height="5" rx="2" fill={stroke} />
          <rect x="166" y="240" width="30" height="5" rx="2" fill={stroke} />
          <path d="M25 250 L60 258 L55 275 L22 267 Z" fill={dark} stroke={stroke} strokeWidth="2" />
          <path d="M275 250 L240 258 L245 275 L278 267 Z" fill={dark} stroke={stroke} strokeWidth="2" />
        </g>
      );
      break;
    case 'hoodie':
      body = (
        <g>
          <path d="M100 66 Q150 -4 200 66 Q150 105 100 66 Z" fill={dark} stroke={stroke} strokeWidth="2.5" />
          <path d={TOP} {...common} />
          <path d="M105 60 Q150 85 195 60 Q150 20 105 60 Z" fill={dark} stroke={stroke} strokeWidth="2.5" />
          <path d="M138 80 L136 140 M162 80 L164 140" stroke={deco} strokeWidth="3" strokeLinecap="round" opacity=".8" />
          <path d="M108 262 L192 262 L202 322 L98 322 Z" fill="none" stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="88" y="322" width="124" height="18" fill={stroke} opacity=".25" />
        </g>
      );
      break;
    case 'shirt':
      body = (
        <g>
          <path d={TOP} {...common} />
          <path d="M150 74 L150 340" stroke={stroke} strokeWidth="2.5" />
          {[110, 150, 190, 230, 270, 310].map((y) => <circle key={y} cx="155" cy={y} r="3.2" fill={stroke} />)}
          <path d="M105 60 L150 100 L128 56 Z M195 60 L150 100 L172 56 Z" fill={dark} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M60 80 L88 82 M240 80 L212 82" stroke={stroke} strokeWidth="2" />
          {[130, 200, 270].map((y) => <path key={y} d={`M86 ${y} L214 ${y}`} stroke={stroke} strokeWidth="1.2" opacity=".5" />)}
          {[100, 125, 175, 200].map((x) => <path key={x} d={`M${x} 90 L${x} 335`} stroke={stroke} strokeWidth="1.2" opacity=".35" />)}
        </g>
      );
      break;
    case 'sweater':
    case 'tee':
    case 'xmastee':
      body = (
        <g>
          <path d={TOP} {...common} />
          <path d="M105 60 Q150 85 195 60" fill="none" stroke={stroke} strokeWidth="6" strokeLinecap="round" />
          <rect x="88" y="322" width="124" height="18" fill={stroke} opacity=".22" />
          <path d="M25 250 L60 258 M275 250 L240 258" stroke={stroke} strokeWidth="9" opacity=".35" />
          {(festive || k === 'xmastee') && (k === 'xmastee' ? tree : dots)}
        </g>
      );
      break;
    case 'pants':
    case 'legging': {
      const p = k === 'pants'
        ? 'M95 40 L205 40 L224 360 L160 360 L150 135 L140 360 L76 360 Z'
        : 'M106 40 L194 40 L206 360 L158 360 L150 125 L142 360 L94 360 Z';
      body = (
        <g>
          <path d={p} {...common} />
          <rect x="95" y="40" width="110" height="22" fill={stroke} opacity=".25" />
          <path d="M150 62 L150 135" stroke={stroke} strokeWidth="2" />
          {k === 'pants' && <path d="M104 70 Q125 78 128 100 M196 70 Q175 78 172 100" fill="none" stroke={stroke} strokeWidth="2" />}
          {[112, 140, 168, 196].map((x) => <rect key={x} x={x - 2} y="40" width="5" height="22" fill={stroke} opacity=".4" />)}
        </g>
      );
      break;
    }
    case 'dress':
      body = (
        <g>
          <path d="M110 55 Q150 80 190 55 L235 80 L268 240 L238 248 L212 140 L250 350 L50 350 L88 140 L62 248 L32 240 L65 80 Z" {...common} />
          <path d="M105 56 Q150 82 195 56" fill="none" stroke={stroke} strokeWidth="6" strokeLinecap="round" />
          <path d="M88 160 Q150 175 212 160" fill="none" stroke={stroke} strokeWidth="5" opacity=".5" />
          <rect x="52" y="334" width="196" height="16" fill={stroke} opacity=".22" />
          {festive && dots}
        </g>
      );
      break;
    case 'onesie':
      body = (
        <g>
          <path d={ONESIE} {...common} />
          <path d="M105 55 Q150 80 195 55" fill="none" stroke={stroke} strokeWidth="6" strokeLinecap="round" />
          <path d="M150 80 L150 240" stroke={stroke} strokeWidth="2" strokeDasharray="4 4" />
          {tree}
        </g>
      );
      break;
    case 'scarf':
      body = (
        <g>
          <path d="M82 70 Q150 30 218 70 L226 130 Q150 168 74 130 Z" {...common} />
          <path d="M120 140 L176 150 L196 350 L132 356 Z" {...common} />
          {[175, 215, 255, 295].map((y) => <path key={y} d={`M${122 + (y - 140) * 0.1} ${y} L${178 + (y - 140) * 0.12} ${y + 8}`} stroke={deco} strokeWidth="6" opacity=".8" />)}
          {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${135 + i * 11} 354 L${137 + i * 11} 376`} stroke={stroke} strokeWidth="3" strokeLinecap="round" />)}
          <path d="M82 70 Q150 30 218 70" fill="none" stroke={deco} strokeWidth="5" opacity=".6" strokeDasharray="16 10" />
        </g>
      );
      break;
    case 'beanie':
      body = (
        <g>
          <path d="M72 235 Q70 90 150 88 Q230 90 228 235 Z" {...common} />
          <rect x="62" y="228" width="176" height="64" rx="12" fill={dark} stroke={stroke} strokeWidth="2.5" />
          {Array.from({ length: 14 }).map((_, i) => <path key={i} d={`M${76 + i * 12.5} 234 L${76 + i * 12.5} 288`} stroke={stroke} strokeWidth="1.6" opacity=".5" />)}
          <circle cx="150" cy="74" r="30" fill={shade(color, 0.35)} stroke={stroke} strokeWidth="2.5" />
        </g>
      );
      break;
    case 'gloves':
      body = (
        <g>
          <rect x="105" y="170" width="100" height="125" rx="32" {...common} />
          {[[105, 78, 23, 125], [131, 56, 23, 145], [157, 62, 23, 139], [183, 90, 22, 111]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="11.5" {...common} />)}
          <rect x="28" y="196" width="26" height="86" rx="13" transform="rotate(-38 155 150) translate(152 -12)" {...common} />
          <rect x="98" y="290" width="114" height="56" rx="8" fill={dark} stroke={stroke} strokeWidth="2.5" />
          {[110, 126, 142, 158, 174, 190].map((x) => <path key={x} d={`M${x} 294 L${x} 342`} stroke={stroke} strokeWidth="1.6" opacity=".5" />)}
        </g>
      );
      break;
    case 'socks':
      body = (
        <g>
          <path d="M110 44 L192 44 L192 238 L262 282 Q296 306 274 342 Q250 366 220 350 L126 296 Q108 284 108 262 Z" {...common} />
          <rect x="108" y="44" width="84" height="38" fill={dark} stroke={stroke} strokeWidth="2.5" />
          {[110, 140].map((y) => <path key={y} d={`M110 ${y} L192 ${y}`} stroke={deco} strokeWidth="6" opacity=".8" />)}
          <path d="M232 300 Q262 312 266 336" fill="none" stroke={deco} strokeWidth="5" opacity=".7" />
        </g>
      );
      break;
    default:
      body = <path d={TOP} {...common} />;
  }
  return (
    <svg viewBox="0 0 300 400" className={className} role="img" aria-label={name || category} preserveAspectRatio="xMidYMid meet">
      <ellipse cx="150" cy="384" rx="95" ry="8" fill="#000" opacity=".07" />
      {body}
    </svg>
  );
}

export function ProductImage({ product, color, className = '' }) {
  if (product.imageUrl) return <img src={product.imageUrl} alt={product.name} className={`h-full w-full object-cover ${className}`} loading="lazy" />;
  return <Garment category={product.category} name={product.name} color={color} className={`h-full w-full p-[12%] ${className}`} />;
}
