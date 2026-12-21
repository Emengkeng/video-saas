import { colors, clothes, skin, type Look } from './looks';
import { UserRound, UsersRound } from 'lucide-react';

export function Portrait({
  look,
  group = false,
}: {
  look?: Look;
  group?: boolean;
}) {
  if (!look)
    return (
      <span className="silhouette" aria-hidden>
        {group ? <UsersRound /> : <UserRound />}
      </span>
    );
  const { hair, age, glasses } = look;
  const face = skin[look.skin],
    shirt = clothes[look.outfit],
    ink = colors[look.color];
  const young = age === 'child',
    senior = age === 'senior';
  const round = hair === 'curls' || hair === 'coils';
  return (
    <svg className="portrait" viewBox="0 0 100 108" aria-hidden="true">
      <path d="M0 0h100v108H0Z" fill={shirt} />
      <path d="M0 0h100v108H0Z" fill="#161029" opacity=".55" />
      <circle cx="63" cy="39" r="48" fill="#fff" opacity=".11" />
      <g
        transform={
          young
            ? 'translate(5 15) scale(.9)'
            : age === 'teen'
              ? 'translate(2 6) scale(.96)'
              : undefined
        }
      >
        {hair === 'bun' && <circle cx="60" cy="17" r="16" fill={ink} />}
        {hair === 'waves' && (
          <path
            fill={ink}
            d="M22 51Q14 12 49 12Q83 12 80 48C78 73 99 73 86 92H13Q26 70 22 51"
          />
        )}
        {hair === 'bob' && (
          <path
            fill={ink}
            d="M19 80L20 42Q20 11 50 11Q80 11 80 43L82 80Q50 92 19 80"
          />
        )}
        {round &&
          Array.from({ length: 12 }, (_, i) => (
            <circle
              key={i}
              cx={50 + Math.cos(i * 0.35 - 3.55) * 27}
              cy={43 + Math.sin(i * 0.35 - 3.55) * 24}
              r={hair === 'coils' ? 15 : 10}
              fill={ink}
            />
          ))}
        <path d="M6 116Q5 90 32 86L40 83H60L68 86Q95 90 94 116Z" fill={shirt} />
        <path d="M39 66H61V84L69 87Q50 109 31 87L39 84Z" fill={face} />
        <path d="M39 68H61V79Q52 86 39 85" fill="#391222" opacity=".25" />
        <path
          d="M32 86L49 97L37 104L24 88ZM68 86L51 97L63 104L76 88"
          fill="#fff"
          opacity=".32"
        />
        <g fill={face}>
          <ellipse cx="26" cy="55" rx="6" ry="9" />
          <ellipse cx="74" cy="55" rx="6" ry="9" />
          <path
            d={
              young
                ? 'M25 51Q23 19 50 19Q77 19 75 51V62Q74 80 50 80Q26 80 25 62Z'
                : 'M25 45Q25 17 50 17Q75 17 75 45L73 61Q71 74 54 81H46Q29 74 27 61Z'
            }
          />
        </g>
        <path
          d="M50 18Q78 16 74 56L72 66Q66 77 54 81H46Q39 78 34 73Q65 80 66 47Q64 21 50 18"
          fill="#431731"
          opacity=".12"
        />
        {hair !== 'shaved' && (
          <path
            fill={ink}
            d={
              hair === 'fringe' || hair === 'bob'
                ? 'M23 55Q14 12 51 12Q86 11 76 56L70 39L55 37L52 29L50 38L30 39Z'
                : hair === 'cropped'
                  ? 'M25 55Q13 16 49 13Q85 13 75 55L70 35Q51 26 30 35Z'
                  : 'M24 56Q12 13 50 14Q86 11 76 55L70 40Q55 39 47 25Q40 39 29 41Z'
            }
          />
        )}
        {round &&
          Array.from({ length: 6 }, (_, i) => (
            <circle
              key={i}
              cx={28 + i * 9}
              cy={27 + Math.sin(i * 3) * 3}
              r="9"
              fill={ink}
            />
          ))}
        <g fill="none" strokeLinecap="round" stroke="#2b1721" strokeWidth="2.4">
          <path d="M33 46Q38 43 44 46M56 46Q62 43 67 46" />
          <path d="M50 54L48 61L52 62" opacity=".35" strokeWidth="1.6" />
          <path d="M43 68Q50 73 57 68" strokeWidth="1.8" />
          {senior && (
            <path
              d="M33 58l7 2M67 58l-7 2M41 64l-3 6M59 64l3 6"
              opacity=".36"
              strokeWidth="1.2"
            />
          )}
        </g>
        {[39, 61].map((x) => (
          <g key={x}>
            <ellipse
              cx={x}
              cy="53"
              rx={young ? 3.4 : 2.6}
              ry={young ? 4 : 3.3}
              fill="#22141e"
            />
            <circle cx={x - 1} cy="52" r=".95" fill="white" />
          </g>
        ))}
        {glasses && (
          <g stroke="#231b2c" strokeWidth="2" fill="#ffffff19">
            <circle cx="38" cy="53" r="9" />
            <circle cx="62" cy="53" r="9" />
            <path d="M47 52h6M29 51l-4 -2M71 51l4 -2" />
          </g>
        )}
      </g>
    </svg>
  );
}
