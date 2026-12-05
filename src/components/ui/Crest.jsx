export function Crest({ size = 40, className = '' }) {
  return (
    <svg className={className} width={size} height={size * 1.12} viewBox="0 0 64 72" aria-hidden="true">
      <path
        d="M4 6 L32 2 L60 6 L60 40 Q60 58 32 70 Q4 58 4 40 Z"
        fill="#A22D35"
        stroke="currentColor"
        strokeOpacity=".35"
        strokeWidth="2.5"
      />
      <g stroke="#fff" strokeWidth="2" strokeLinecap="round">
        <path d="M32 29 V13" />
        <path d="M27 30 L21 16.5" />
        <path d="M37 30 L43 16.5" />
        <path d="M23 32 L13 23" />
        <path d="M41 32 L51 23" />
        <path d="M21 35.5 H10" />
        <path d="M43 35.5 H54" />
      </g>
      <path
        d="M20 33.5 Q26 32 31 34.5 V40 Q26 37.5 20 39 Z M44 33.5 Q38 32 33 34.5 V40 Q38 37.5 44 39 Z"
        fill="#fff"
      />
      <path d="M32 40 V66" stroke="#fff" strokeWidth="1.6" />
    </svg>
  );
}
