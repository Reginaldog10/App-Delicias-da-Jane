import React from 'react';

export function ChupChupIcon({ className = 'w-8 h-8' }) {
  return (
    <img
      src="/icons/chup-chup.png"
      alt="Chup-Chup Gourmet"
      className={`${className} object-contain select-none pointer-events-none`}
      loading="lazy"
    />
  );
}

export default function CategoryIcon({
  icon,
  className = 'w-8 h-8',
  emojiClassName = 'text-2xl leading-none',
}) {
  if (String(icon || '').trim().toLowerCase() === 'chup-chup') {
    return <ChupChupIcon className={className} />;
  }
  return <span className={emojiClassName}>{icon || '🧁'}</span>;
}
