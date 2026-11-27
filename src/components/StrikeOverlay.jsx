import { useEffect, useState } from 'react';

/** Big red X's that flash on screen after a wrong answer. */
export default function StrikeOverlay({ fx, count }) {
  const [visible, setVisible] = useState(null);

  useEffect(() => {
    if (fx?.type !== 'strike' && fx?.type !== 'stealFail') return undefined;
    setVisible({ id: fx.id, count });
    const t = setTimeout(() => setVisible(null), 1300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fx?.id]);

  if (!visible) return null;
  return (
    <div className="strike-overlay" key={visible.id}>
      {Array.from({ length: visible.count }, (_, i) => (
        <span key={i} className="strike-x" style={{ animationDelay: `${i * 0.08}s` }}>✕</span>
      ))}
    </div>
  );
}
