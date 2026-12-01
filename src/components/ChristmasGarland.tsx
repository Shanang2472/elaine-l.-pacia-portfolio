const LIGHTS = [
  { x: 24, y: 8, color: '#E63946' },
  { x: 78, y: 13, color: '#FFD166' },
  { x: 132, y: 17, color: '#73D2FF' },
  { x: 188, y: 17, color: '#E63946' },
  { x: 242, y: 13, color: '#FFD166' },
  { x: 296, y: 8, color: '#73D2FF' },
];

const NEEDLES = Array.from({ length: 28 }, (_, index) => {
  const progress = (index + 0.5) / 28;
  const x = progress * 320;
  const y = 1 + Math.sin(progress * Math.PI) * 13;
  const direction = index % 2 === 0 ? -1 : 1;
  return `M${x.toFixed(1)} ${y.toFixed(1)}l${(direction * 3.5).toFixed(1)} -3.4m${(-direction * 3.5).toFixed(1)} 3.4l${(direction * 3.5).toFixed(1)} 3.4`;
}).join(' ');

export function ChristmasGarland() {
  if (new Date().getMonth() !== 11) return null;

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute left-4 right-4 top-0 z-10 h-6 w-[calc(100%-2rem)] overflow-visible"
      viewBox="0 0 320 24"
      preserveAspectRatio="none"
    >
      <path
        d="M0 1 C80 18 240 18 320 1"
        fill="none"
        stroke="#174E35"
        strokeLinecap="round"
        strokeWidth="3"
      />
      <path
        d={NEEDLES}
        fill="none"
        stroke="#2E6B45"
        strokeLinecap="round"
        strokeWidth="2.2"
      />
      {LIGHTS.map((light, index) => (
        <g key={`${light.x}-${light.color}`}>
          <path
            d={`M${light.x} ${light.y - 3}v3`}
            stroke="#473A2B"
            strokeWidth="1.5"
          />
          <circle
            className="christmas-garland-light"
            cx={light.x}
            cy={light.y}
            r="3"
            fill={light.color}
            style={{ animationDelay: `${index * 0.17}s`, color: light.color }}
          />
          <circle cx={light.x - 0.8} cy={light.y - 1} r="0.8" fill="#FFF9E8" opacity="0.8" />
        </g>
      ))}
    </svg>
  );
}
