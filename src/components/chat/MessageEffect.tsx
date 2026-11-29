import React, { useEffect, useRef } from 'react';

interface MessageEffectProps {
  effect: 'confetti' | 'hearts' | 'explode' | 'love';
  onFinish?: () => void;
  className?: string;
}

/**
 * Full-screen-ish animated effect drawn over a sent/received message bubble.
 * Runs once when the message appears, then calls onFinish so the UI can drop
 * the overlay. All animation is CSS-driven; no canvas or external deps.
 */
export const MessageEffect: React.FC<MessageEffectProps> = ({
  effect,
  onFinish,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf: number;
    const el = containerRef.current;
    if (!el) return;

    const count = effect === 'confetti' ? 50 : effect === 'hearts' ? 24 : 30;
    const isHeart = effect === 'hearts' || effect === 'love';
    const colorMap: Record<string, string[]> = {
      love: ['#ff4e18', '#ff8c42', '#ffb3a7', '#ff6b6b', '#ffd700'],
      hearts: ['#ff4e18', '#ff6b6b', '#ff8c42', '#ffb3a7', '#ffd700'],
      confetti: ['#ff4e18', '#00d2ff', '#7b2cbf', '#ffd700', '#2ecc71', '#e91e63'],
    };
    const colors = (colorMap[effect] ?? ['#ff4e18', '#ff8c42', '#ffd700', '#fff']) as string[];

    const pieces: Array<HTMLElement> = [];
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('div');
      piece.innerHTML = isHeart ? '❤️' : '•';
      piece.style.position = 'absolute';
      piece.style.left = '50%';
      piece.style.top = '50%';
      piece.style.width = isHeart ? '1.5rem' : '0.5rem';
      piece.style.height = isHeart ? '1.5rem' : '0.5rem';
      piece.style.color = colors![i % colors.length];
      piece.style.fontSize = isHeart ? '1.5rem' : '0.5rem';
      piece.style.lineHeight = '1';
      piece.style.pointerEvents = 'none';
      piece.style.userSelect = 'none';
      piece.style.transform = 'translate(-50%, -50%) scale(0)';
      piece.style.transition = 'transform 0.7s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.7s ease';
      piece.style.opacity = '0';
      piece.style.willChange = 'transform, opacity';
      el.appendChild(piece);
      pieces.push(piece);
    }

    // Stagger launch: random angle + distance, then fade out.
    requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        pieces.forEach((piece, i) => {
          const angle = (i / count) * Math.PI * 2;
          const distance = 70 + Math.random() * 140;
          const dx = Math.cos(angle) * distance;
          const dy = Math.sin(angle) * distance - 50;
          const scale = isHeart ? 1.3 : 1.1;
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
          }, 700);
        }, 1100);
      });
    });

    return () => {
      cancelAnimationFrame(raf);
      pieces.forEach((piece) => piece.remove());
    };
  }, [effect, onFinish]);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none ${className ?? ''}`}
      style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 'inherit' }}
    />
  );
};
