type IconeProps = {
  tamanho?: number;
};

/** Folha — alimentos saudáveis / nutrição. */
export function IconeFolha({ tamanho = 30 }: IconeProps) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 20A7 7 0 0 1 4 13c0-4 3-8 9-9 3-.5 6-.5 7-.5 0 1 0 4-.5 7C18.5 16.5 15 20 11 20Z" />
      <path d="M4 21c1-4 4-8 8-11" />
    </svg>
  );
}

/** Cápsula — suplementação. */
export function IconeCapsula({ tamanho = 30 }: IconeProps) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)" />
      <path d="m8.5 8.5 7 7" />
    </svg>
  );
}

/** Frasco de laboratório — análise laboratorial. */
export function IconeFrasco({ tamanho = 30 }: IconeProps) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 3h4" />
      <path d="M10 3v5.2L5.4 17a2.4 2.4 0 0 0 2.1 3.6h9A2.4 2.4 0 0 0 18.6 17L14 8.2V3" />
      <path d="M7.5 14h9" />
    </svg>
  );
}
