import { Atom, FlaskConical, Leaf, Monitor } from 'lucide-react';

export function SubjectIcon({ name, size = 20, ...props }) {
  const common = { size, strokeWidth: 1.85, ...props };
  if (name === 'leaf') return <Leaf {...common} />;
  if (name === 'atom') return <Atom {...common} />;
  if (name === 'monitor') return <Monitor {...common} />;
  return <FlaskConical {...common} />;
}
