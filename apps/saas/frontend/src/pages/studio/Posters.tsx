// Small, decorative illustrations for the three editable story starters.
const skies = [
  ['#151340', '#6657ac', '#ffc68e', '#201c45', '#100f25'],
  ['#431842', '#d25963', '#ffd6a3', '#772f4d', '#24132d'],
  ['#091737', '#235c82', '#8ee5e6', '#113453', '#081932'],
];
export function Poster({ index: i }: { index: number }) {
  const [top, mid, end, hill, front] = skies[i];
  const sky = 'dusk' + i;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 126"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={sky} x2="0" y2="1">
          <stop stopColor={top} />
          <stop offset=".64" stopColor={mid} />
          <stop offset="1" stopColor={end} />
        </linearGradient>
      </defs>
      <path fill={'url(#' + sky + ')'} d="M0 0H320V126H0Z" />
      {Array.from({ length: 52 }, (_, k) => (
        <circle
          key={k}
          cx={(k * 173) % 320}
          cy={(k * k * 11) % 85}
          r={k % 6 === 0 ? 0.85 : 0.45}
          opacity=".58"
          fill="white"
        />
      ))}
      <circle
        cx={i === 0 ? 195 : 159}
        cy={i === 0 ? 45 : 64}
        r={[23, 34, 40][i]}
        fill={['#fff6db', '#ffdc96', '#b7f7ff'][i]}
      />
      {i === 0 ? (
        <>
          <path
            d="M0 80L68 46L104 63L125 55L159 80L215 64L224 70L282 37L320 73V126H0"
            fill={hill}
            opacity=".62"
          />
          <path d="M0 43L77 82L163 105L273 64L320 35V126H0" fill={hill} />
          {Array.from({ length: 40 }, (_, k) => (
            <path
              key={k}
              transform={
                'translate(' +
                k * 8 +
                ' 120) scale(' +
                (Math.abs(k - 20) * 0.032 + (k % 4) * 0.09) +
                ')'
              }
              fill={front}
              d="M0 -110L-13 -60L-7 -64L-18 -29L-10 -35L-22 0H22L10 -35L18 -29L7 -64L13 -60Z"
            />
          ))}
          <path
            fill={front}
            d="M0 96L118 110L165 104L320 114V126H0M148 110L151 87Q155 80 159 87L164 110Z"
          />
          <circle cx="155" cy="82" r="4" fill={front} />
          <circle cx="166" cy="94" r="12" fill="#ffb742" opacity=".2" />
          <path stroke={front} strokeWidth="3" d="M154 88l12 3" />
          <path fill="#ffdb72" d="M164 92h4v6h-4z" />
        </>
      ) : i === 1 ? (
        <>
          {[...Array(32)].map((_, k) => (
            <path
              key={k}
              d={'M' + k * 10 + ' 120v-' + (21 + ((k * 17) % 34)) + 'h11V120Z'}
              fill={hill}
              opacity=".65"
            />
          ))}
          <path fill={front} d="M0 53H40V74H79V106H244V61H278V33H320V126H0Z" />
          <path
            stroke="#ffe3b0"
            d="M8 67h20M8 72h20M255 70h10M289 49h15M290 58h14"
          />
          <g fill={front}>
            <circle cx="149" cy="76" r="5" />
            <circle cx="166" cy="74" r="5" />
            <path d="M139 109l6 -26q5 -6 9 0l4 24M158 110l2 -27q5 -9 12 -1l3 28" />
          </g>
          <path
            stroke={front}
            strokeWidth="2"
            fill="none"
            d="M0 18Q149 70 320 11M0 20Q90 70 196 40"
          />
          {Array.from({ length: 14 }, (_, k) => (
            <circle
              key={k}
              cx={k * 22 + 10}
              cy={23 + 76 * (k / 14) * (1 - k / 14) - k * 0.55}
              r="2"
              fill="#ffe4ad"
            />
          ))}
        </>
      ) : (
        <>
          <path
            fill={hill}
            d="M0 74L58 45L113 87L139 81L173 92L232 60L320 30V126H0"
          />
          <path fill={front} d="M0 90H320V126H0Z" />
          <path
            fill="#87d0dc"
            opacity=".6"
            d="M118 91h90l-59 3 37 2-50 3 36 1-48 5 52 -2 -18 4 36 -7 -18 -3 22 -2Z"
          />
          <path
            d="M0 40L65 84L138 120L205 92L320 52V126H0M206 97l5 -52h11l6 52M208 46l8 -9 9 9Z"
            fill={front}
          />
          <path fill="#fffcc3" d="M212 47h9v7h-9Z" />
          <path fill="#fffcc3" opacity=".26" d="M212 47L24 25L14 78L212 54Z" />
        </>
      )}
    </svg>
  );
}
