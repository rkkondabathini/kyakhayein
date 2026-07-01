import { Modal } from './Modal';
import { scoreVotes } from '../services/scoring';
import type { Restaurant, Vote, Member } from '../types';

interface Props {
  restaurants: Restaurant[];
  votes: Vote[];
  members: Member[];
  isHost: boolean;
  onCloseVote: () => void;
  closing: boolean;
  onClose: () => void;
}

export function RankingsModal({ restaurants, votes, members, isHost, onCloseVote, closing, onClose }: Props) {
  const ranked = scoreVotes(restaurants, votes);
  const totalVoters = members.length;
  const votedCount = votes.length;

  return (
    <Modal title="Live Rankings" onClose={onClose}>
      <p className="muted" style={{ marginBottom: 20, marginTop: -8 }}>
        {votedCount} of {totalVoters} voted · updates live
      </p>

      {ranked.length === 0 && (
        <p className="muted" style={{ textAlign: 'center', padding: '24px 0' }}>
          No options yet
        </p>
      )}

      {ranked.map((entry, i) => {
        const maxScore = ranked[0]?.score ?? 1;
        const pct = maxScore > 0 ? (entry.score / maxScore) * 100 : 0;
        const medals = ['🥇', '🥈', '🥉'];

        return (
          <div key={entry.restaurant.id} style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <span style={{ fontSize: 20, width: 28, textAlign: 'center', flexShrink: 0 }}>
                {medals[i] ?? `${i + 1}`}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontWeight: 700,
                  fontSize: 14,
                  color: 'var(--text)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>
                  {entry.restaurant.name}
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 1 }}>
                  {entry.firstPlaceVotes} first-choice · {entry.score} pts
                </div>
              </div>
              <div style={{
                fontSize: 13,
                fontWeight: 800,
                color: i === 0 ? 'var(--accent)' : 'var(--muted)',
                flexShrink: 0,
              }}>
                {Math.round(pct)}%
              </div>
            </div>
            <div style={{ height: 6, background: 'var(--border)', borderRadius: 100, overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${pct}%`,
                background: i === 0 ? 'var(--accent)' : 'var(--border-light)',
                borderRadius: 100,
                transition: 'width 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
              }} />
            </div>
          </div>
        );
      })}

      {votedCount === 0 && restaurants.length > 0 && (
        <p className="muted" style={{ textAlign: 'center', marginTop: 12, fontSize: 13 }}>
          Rankings will appear once votes are submitted
        </p>
      )}

      {isHost && (
        <div style={{ marginTop: 24, borderTop: '1px solid var(--border)', paddingTop: 20 }}>
          <p className="muted" style={{ fontSize: 13, marginBottom: 12 }}>
            {votedCount < members.length
              ? `Waiting for ${members.length - votedCount} more vote${members.length - votedCount > 1 ? 's' : ''}…`
              : 'Everyone has voted — ready to close!'}
          </p>
          <button
            onClick={() => { onClose(); onCloseVote(); }}
            disabled={closing}
            style={{ background: votedCount === members.length ? 'var(--accent)' : undefined }}
          >
            {closing ? 'Announcing winner…' : '🏆 Close vote & announce winner'}
          </button>
        </div>
      )}
    </Modal>
  );
}
