import { useState, useCallback } from 'react';

interface Props {
  rankedCount: number;
  hasVoted: boolean;
  sessionStatus: 'voting' | 'completed';
  onSubmitVote: () => void;
  submitting: boolean;
  onAddPlace: () => void;
  onShowQr: () => void;
  onShowRankings: () => void;
  onShowBill: () => void;
}

interface BarSlot {
  id: string;
  icon: string;
  label: string;
  onClick: () => void;
}

const SLOTS: BarSlot[] = [
  { id: 'rankings', icon: '≡',  label: 'Rankings',   onClick: () => {} },
  { id: 'add',      icon: '+',  label: 'Add place',  onClick: () => {} },
  { id: 'qr',       icon: 'QR', label: 'Share link', onClick: () => {} },
  { id: 'bill',     icon: '₹',  label: 'Split bill', onClick: () => {} },
];

export function FloatingBar({
  rankedCount,
  hasVoted,
  sessionStatus,
  onSubmitVote,
  submitting,
  onAddPlace,
  onShowQr,
  onShowRankings,
  onShowBill,
}: Props) {
  const [tappedId, setTappedId] = useState<string | null>(null);

  const actions: Record<string, () => void> = {
    rankings: onShowRankings,
    add: onAddPlace,
    qr: onShowQr,
    bill: onShowBill,
  };

  const handleTap = useCallback((id: string) => {
    setTappedId(id);
    setTimeout(() => {
      actions[id]?.();
      setTappedId(null);
    }, 240);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onShowRankings, onAddPlace, onShowQr, onShowBill]);

  const isCompleted = sessionStatus === 'completed';
  const submitLabel = isCompleted
    ? 'View results'
    : submitting
    ? 'Submitting…'
    : rankedCount === 0
    ? 'Rank first'
    : hasVoted
    ? `Update · ${rankedCount}`
    : `Vote · ${rankedCount} →`;

  const pillDisabled = !isCompleted && (submitting || rankedCount === 0);

  const leftSlots = SLOTS.slice(0, 2);
  const rightSlots = SLOTS.slice(2);

  const renderSlot = (slot: BarSlot) => (
    <div key={slot.id} className="bar-icon-wrap">
      {tappedId === slot.id && (
        <div className="bar-icon-morph-label">{slot.label}</div>
      )}
      <button
        type="button"
        className={`bar-icon-btn ${tappedId === slot.id ? 'bar-icon-btn-tapped' : ''}`}
        onClick={() => handleTap(slot.id)}
        title={slot.label}
      >
        {slot.icon}
      </button>
    </div>
  );

  return (
    <div className="floating-bar">
      {leftSlots.map(renderSlot)}

      <button
        type="button"
        className="bar-center-pill"
        onClick={isCompleted ? onShowBill : onSubmitVote}
        disabled={pillDisabled}
      >
        {submitLabel}
      </button>

      {rightSlots.map(renderSlot)}
    </div>
  );
}
