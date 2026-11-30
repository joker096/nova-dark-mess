import React, { useEffect, useRef } from 'react';

type OccasionEffect = 'confetti' | 'hearts' | 'snow' | 'sparkles' | 'explode';

interface OccasionEffectProps {
  occasion: OccasionEffect;
  onFinish?: () => void;
  className?: string;
}

const OCCASION_COLORS: Record<OccasionEffect, string[]> = {
  confetti: ['#ff4e18', '#00d2ff', '#7b2cbf', '#ffd700', '#2ecc71', '#e91e63'],
  hearts: ['#ff4e18', '#ff6b6b', '#ff8c42', '#ffb3a7', '#ffd700'],
  snow: ['#ffffff', '#e8f4fd', '#a8d0e6', '#ffffff', '#ffffff'],
  sparkles: ['#ffd700', '#fff8dc', '#ffeb3b', '#ffffff', '#ffe082'],
  explode: ['#ff4e18', '#ff8c42', '#ffd700', '#ff6b6b', '#e91e63'],
};

const OCCASION_SHAPES: Record<OccasionEffect, string> = {
  confetti: '●',
  hearts: '❤️',
  snow: '❄️',
  sparkles: '✨',
  explode: '★',
};

export const OccasionEffect: React.FC<OccasionEffectProps> = ({
  occasion,
  onFinish,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf: number;
    const el = containerRef.current;
    if (!el) return;

    const count = occasion === 'snow' ? 60 : occasion === 'explode' ? 40 : 30;
    const isLarge = occasion === 'hearts' || occasion === 'snow';
    const colors = OCCASION_COLORS[occasion];
    const shape = OCCASION_SHAPES[occasion];

    const pieces: Array<HTMLElement> = [];
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('div');
      piece.innerHTML = shape;
      piece.style.position = 'absolute';
      piece.style.left = '50%';
      piece.style.top = '50%';
      piece.style.width = isLarge ? '1.5rem' : '0.5rem';
      piece.style.height = isLarge ? '1.5rem' : '0.5rem';
      piece.style.color = colors[i % colors.length];
      piece.style.fontSize = isLarge ? '1.5rem' : '0.5rem';
      piece.style.lineHeight = '1';
      piece.style.pointerEvents = 'none';
      piece.style.userSelect = 'none';
      piece.style.transform = 'translate(-50%, -50%) scale(0)';
      piece.style.transition = 'transform 0.9s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.9s ease';
      piece.style.opacity = '0';
      piece.style.willChange = 'transform, opacity';
      el.appendChild(piece);
      pieces.push(piece);
    }

    requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        pieces.forEach((piece, i) => {
          const angle = (i / count) * Math.PI * 2;
          const distance = occasion === 'snow' ? 100 + Math.random() * 100 : 70 + Math.random() * 140;
          const dx = Math.cos(angle) * distance;
          const dy = Math.sin(angle) * distance - (occasion === 'snow' ? 20 : 50);
          const scale = isLarge ? 1.3 : 1.1;
          piece.style.transform = `translate(${dx}px, ${dy}px) translate(-50%, -50%) scale(${scale})`;
          piece.style.opacity = '1';
        });

        setTimeout(() => {
          pieces.forEach((piece) => {
            piece.style.opacity = '0';
            piece.style.transform = 'translate(-50%, -50%) scale(0)';
          });
          setTimeout(() => {
            pieces.forEach((piece) => piece.remove());
            onFinish?.();
          }, 900);
        }, occasion === 'snow' ? 2000 : 1200);
      });
    });

    return () => {
      cancelAnimationFrame(raf);
      pieces.forEach((piece) => piece.remove());
    };
  }, [occasion, onFinish]);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none ${className ?? ''}`}
      style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 'inherit' }}
    />
  );
};

export function getOccasionEffect(occasion: string): OccasionEffect {
  switch (occasion) {
    case 'birthday': return 'confetti';
    case 'holiday': return 'snow';
    case 'anniversary': return 'hearts';
    case 'congrats': return 'explode';
    case 'just-because':
    default: return 'sparkles';
  }
}