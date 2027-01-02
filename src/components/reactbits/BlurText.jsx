import { motion } from 'motion/react';

/**
 * React Bits-inspired BlurText (sharp-safe).
 * Animates editorial headline words smoothly with subtle rise & opacity,
 * and clears GPU filter/transform after settle so Vietnamese diacritics stay crisp.
 */
export function BlurText({ text = '', className = '', delay = 0.04, stagger = 0.045 }) {
  const words = text.split(' ').filter(Boolean);
  return (
    <span className={`rb-blur-text ${className}`.trim()}>
      {words.map((word, index) => (
        <motion.span
          key={`${word}-${index}`}
          className="rb-blur-word"
          initial={{ opacity: 0.01, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.48,
            delay: delay + index * stagger,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}
