import React from 'react';

export function ChupChupIcon({ className = 'w-6 h-6' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-label="Chup-Chup Gourmet"
    >
      {/* Nó / amarração superior do saquinho */}
      <path d="M10.5 3.5C10.5 2.67 11.17 2 12 2C12.83 2 13.5 2.67 13.5 3.5" />
      <path d="M9.5 5.2L12 3.8L14.5 5.2" />
      {/* Corpo alongado do chup-chup / geladinho */}
      <path d="M9.5 5.2C8.6 6.2 8.2 7.5 8.2 9V18.5C8.2 19.88 9.32 21 10.7 21H13.3C14.68 21 15.8 19.88 15.8 18.5V9C15.8 7.5 15.4 6.2 14.5 5.2H9.5Z" />
      {/* Camada de recheio / calda gourmet no meio */}
      <path d="M8.4 11.5C9.8 10.7 11.1 12.3 12.4 11.5C13.6 10.8 14.7 11.4 15.6 11.8" />
      {/* Brilho suave no lado esquerdo */}
      <path d="M10.5 8.5V16.5" opacity="0.65" />
    </svg>
  );
}

export default function CategoryIcon({
  icon,
  className = 'w-6 h-6',
  emojiClassName = 'text-2xl leading-none',
}) {
  if (String(icon || '').trim().toLowerCase() === 'chup-chup') {
    return <ChupChupIcon className={className} />;
  }
  return <span className={emojiClassName}>{icon || '🧁'}</span>;
}
