import { memo } from 'react';

/** Particle offsets (px) shaped like a small spark cone above the pill. */
const PARTICLES = [
  { x: -22, y: -14 },
  { x: -14, y: -26 },
  { x: -4, y: -32 },
  { x: 7, y: -30 },
  { x: 16, y: -23 },
  { x: 23, y: -11 },
  { x: -18, y: -4 },
  { x: 19, y: -3 },
];

/**
 * Decorative burst shown once, when the current user adds their first
 * reaction. Remounted with a new `key` for every burst so the CSS animation
 * restarts; screen readers skip it entirely.
 */
export const ReactionBurst = memo(function ReactionBurst() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
      {PARTICLES.map((particle, index) => (
        <span
          key={index}
          className="nova-reaction-burst-particle absolute left-1/2 top-1/2 h-1 w-1 rounded-full bg-[var(--nova-accent-color)] shadow-[0_0_4px_var(--nova-accent-color)]"
          style={{
            ['--nova-burst-x' as string]: `${particle.x}px`,
            ['--nova-burst-y' as string]: `${particle.y}px`,
            animationDelay: `${index * 12}ms`,
          }}
        />
      ))}
    </span>
  );
});

ReactionBurst.displayName = 'ReactionBurst';
export default ReactionBurst;
