import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSession } from '../hooks/useSession';
import {
  addCustomRestaurant,
  closeVote,
  joinSession,
  removeRestaurant,
  submitVote,
} from '../services/sessionService';
import { scoreVotes } from '../services/scoring';
import { applyFilters, EMPTY_FILTERS } from '../services/restaurantFilters';
import type { RestaurantFilters } from '../services/restaurantFilters';
import { resolveAddedByName } from '../services/members';
import { RestaurantCard } from '../components/RestaurantCard';
import { PlacesSearch } from '../components/PlacesSearch';
import { AddOptionSheet } from '../components/AddOptionSheet';
import { Podium } from '../components/Podium';
import { Modal } from '../components/Modal';
import { QrCodeDisplay } from '../components/QrCodeDisplay';
import { FloatingBar } from '../components/FloatingBar';
import { RankingsModal } from '../components/RankingsModal';
import { BillSplitModal } from '../components/BillSplitModal';
import type { Profile } from '../types';

interface Props { profile: Profile; }

export function SessionPage({ profile }: Props) {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { session, restaurants, members, votes, loading } = useSession(sessionId);

  const [rankings, setRankings] = useState<string[]>([]);
  const [showAddPlace, setShowAddPlace] = useState(false);
  const [showCustomAdd, setShowCustomAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [showRankings, setShowRankings] = useState(false);
  const [showBill, setShowBill] = useState(false);
  const [filters, setFilters] = useState<RestaurantFilters>(EMPTY_FILTERS);
  const [activeCuisine, setActiveCuisine] = useState<string | null>(null);

  const isMember = members.some((m) => m.uid === profile.uid);
  const myVote = votes.find((v) => v.voterUID === profile.uid);

  useEffect(() => {
    if (sessionId && !loading && !isMember) {
      joinSession(sessionId, profile.uid, profile.name, profile.phone)
        .catch(() => setError('Could not join this session'));
    }
  }, [sessionId, loading, isMember, profile]);

  useEffect(() => {
    if (myVote) setRankings(myVote.rankings);
  }, [myVote]);

  function handleRank(restaurantId: string) {
    setRankings((prev) =>
      prev.includes(restaurantId)
        ? prev.filter((id) => id !== restaurantId)
        : [...prev, restaurantId],
    );
  }

  async function handleSubmitVote() {
    if (!sessionId || rankings.length === 0) return;
    setSubmitting(true);
    setError(null);
    try { await submitVote(sessionId, profile.uid, rankings); }
    catch { setError('Could not submit your vote'); }
    finally { setSubmitting(false); }
  }

  async function handleAddCustom(name: string) {
    if (!sessionId) return;
    try {
      await addCustomRestaurant(sessionId, name, profile.uid);
      setShowCustomAdd(false);
    } catch { setError('Could not add that option'); }
  }

  async function handleCloseVote() {
    if (!sessionId) return;
    setClosing(true);
    try { await closeVote(sessionId, restaurants); }
    catch { setError('Could not close the vote'); }
    finally { setClosing(false); }
  }

  async function handleRemove(restaurantId: string) {
    if (!sessionId) return;
    try { await removeRestaurant(sessionId, restaurantId); }
    catch { setError('Could not remove that option'); }
  }

  const ranked = useMemo(() => scoreVotes(restaurants, votes), [restaurants, votes]);
  const cuisineOptions = useMemo(
    () => Array.from(new Set(restaurants.map((r) => r.cuisine).filter((c): c is string => !!c))),
    [restaurants],
  );
  const existingPlaceIds = useMemo(
    () => new Set(restaurants.map((r) => r.placeId).filter((id): id is string => !!id)),
    [restaurants],
  );
  const effectiveFilters = useMemo<RestaurantFilters>(() => ({
    ...filters,
    cuisines: activeCuisine ? [activeCuisine] : filters.cuisines,
  }), [filters, activeCuisine]);
  const visibleRestaurants = useMemo(
    () => applyFilters(restaurants, effectiveFilters),
    [restaurants, effectiveFilters],
  );

  if (loading) return <p className="muted" style={{ textAlign: 'center', marginTop: 60 }}>Loading…</p>;

  if (!session) {
    return (
      <div style={{ textAlign: 'center', marginTop: 60 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🍽️</div>
        <h1 style={{ fontSize: 22, marginBottom: 8 }}>Session not found</h1>
        <p className="muted">This link no longer points to an active session.</p>
        <button onClick={() => (window.location.href = '/')} style={{ marginTop: 24, maxWidth: 200 }}>
          Go home
        </button>
      </div>
    );
  }

  const isHost = profile.uid === session.hostUID;
  const sessionLink = `${window.location.origin}/session/${session.id}`;

  if (session.status === 'completed') {
    const winner = ranked[0];
    const shareText = `Today's lunch — ${winner?.restaurant.name ?? 'TBD'} 🏆 — chosen by ${session.groupName}`;
    return (
      <div>
        <div className="trophy">🏆</div>
        <div className="winner-name">{winner?.restaurant.name ?? 'No votes cast'}</div>
        {winner && (
          <p className="muted" style={{ textAlign: 'center', marginBottom: 16 }}>
            Ranked #1 by {winner.firstPlaceVotes} of {members.length} people
          </p>
        )}
        <Podium ranked={ranked} />
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button onClick={() => setShowBill(true)}>₹ Split the bill</button>
          {winner?.restaurant.placeId && (
            <button className="secondary" onClick={() =>
              window.open(`https://www.google.com/maps/place/?q=place_id:${winner.restaurant.placeId}`, '_blank')
            }>View on Maps</button>
          )}
          <button className="secondary" onClick={() => {
            if (navigator.share) navigator.share({ text: shareText, url: sessionLink });
            else window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank');
          }}>Share result</button>
        </div>

        {showBill && (
          <BillSplitModal
            session={session}
            members={members}
            currentUid={profile.uid}
            isHost={isHost}
            onClose={() => setShowBill(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div>
      {/* ── Compact header ── */}
      <div className="session-info-strip">
        <span className="session-name">{session.groupName}</span>
        <span className="session-vote-badge">
          <span className="pulse-dot" />
          {votes.length}/{members.length} voted
        </span>
        <span className="muted" style={{ fontSize: 12 }}>
          {session.mode === 'order' ? 'Order in' : 'Dine-in'}
        </span>
      </div>

      {/* ── Sticky: cuisine tabs + search ── */}
      <div className="sticky-search-header">
        <div className="cuisine-tabs">
          <button
            type="button"
            className={`tab-chip ${activeCuisine === null ? 'selected' : ''}`}
            onClick={() => setActiveCuisine(null)}
          >
            All
          </button>
          {cuisineOptions.map((c) => (
            <button
              key={c}
              type="button"
              className={`tab-chip ${activeCuisine === c ? 'selected' : ''}`}
              onClick={() => setActiveCuisine((prev) => (prev === c ? null : c))}
            >
              {c}
            </button>
          ))}
        </div>

        <PlacesSearch
          sessionId={session.id}
          lat={session.lat}
          lng={session.lng}
          existingPlaceIds={existingPlaceIds}
          filters={filters}
          onFiltersChange={setFilters}
          visibleCount={visibleRestaurants.length}
          cuisineOptions={cuisineOptions}
        />
      </div>

      {error && <p className="error">{error}</p>}

      {visibleRestaurants.length === 0 && restaurants.length > 0 && (
        <p className="muted" style={{ textAlign: 'center', margin: '40px 0' }}>
          No open places match · all closed or filtered out
        </p>
      )}

      {visibleRestaurants.map((r) => (
        <RestaurantCard
          key={r.id}
          restaurant={r}
          rank={rankings.includes(r.id) ? rankings.indexOf(r.id) + 1 : null}
          onRank={() => handleRank(r.id)}
          onRemove={isHost || r.addedBy === profile.uid ? () => handleRemove(r.id) : undefined}
          addedByName={resolveAddedByName(r, members)}
        />
      ))}

      {/* ── Modals ── */}
      {showAddPlace && (
        <Modal title="Add a place" onClose={() => { setShowAddPlace(false); setShowCustomAdd(false); }}>
          <p className="muted" style={{ marginBottom: 14 }}>Search to find real places with ratings & Maps link</p>
          <PlacesSearch
            sessionId={session.id}
            lat={session.lat}
            lng={session.lng}
            existingPlaceIds={existingPlaceIds}
            filters={EMPTY_FILTERS}
            onFiltersChange={() => {}}
            visibleCount={0}
            cuisineOptions={[]}
          />
          <div style={{ borderTop: '1px solid var(--border)', margin: '16px 0 12px' }} />
          {showCustomAdd ? (
            <AddOptionSheet
              onAdd={handleAddCustom}
              onClose={() => setShowCustomAdd(false)}
            />
          ) : (
            <button
              type="button"
              className="ghost"
              style={{ fontSize: 13 }}
              onClick={() => setShowCustomAdd(true)}
            >
              ✏️ &nbsp;Can't find it? Add as text (Home food, Skip today…)
            </button>
          )}
        </Modal>
      )}

      {showQr && (
        <Modal title="Scan to join" onClose={() => setShowQr(false)}>
          <QrCodeDisplay value={sessionLink} />
          <p className="muted" style={{ textAlign: 'center', fontSize: 11, marginTop: 8 }}>{sessionLink}</p>
        </Modal>
      )}

      {showRankings && (
        <RankingsModal
          restaurants={restaurants}
          votes={votes}
          members={members}
          isHost={isHost}
          onCloseVote={handleCloseVote}
          closing={closing}
          onClose={() => setShowRankings(false)}
        />
      )}

      {showBill && (
        <BillSplitModal
          session={session}
          members={members}
          currentUid={profile.uid}
          isHost={isHost}
          onClose={() => setShowBill(false)}
        />
      )}

      {/* ── 5-slot floating bar ── */}
      <FloatingBar
        rankedCount={rankings.length}
        hasVoted={!!myVote}
        sessionStatus={session.status}
        onSubmitVote={handleSubmitVote}
        submitting={submitting}
        onAddPlace={() => setShowAddPlace(true)}
        onShowQr={() => setShowQr(true)}
        onShowRankings={() => setShowRankings(true)}
        onShowBill={() => setShowBill(true)}
      />
    </div>
  );
}
