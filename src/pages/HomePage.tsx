import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentPosition } from '../services/geo';
import { createSession, parseSessionInput, sessionExists } from '../services/sessionService';
import { QrScanner } from '../components/QrScanner';
import { GROUP_NAME_KEY } from '../hooks/useProfile';
import type { OrderMode, Profile } from '../types';

interface Props {
  profile: Profile;
}

const RADIUS_OPTIONS = [
  { label: '500m', value: 500 },
  { label: '1km', value: 1000 },
  { label: '2km', value: 2000 },
];

const MODE_OPTIONS: { label: string; value: OrderMode }[] = [
  { label: 'Dine-in', value: 'dine-in' },
  { label: 'Order', value: 'order' },
];

export function HomePage({ profile }: Props) {
  const navigate = useNavigate();
  const [groupName, setGroupName] = useState(() => localStorage.getItem(GROUP_NAME_KEY) ?? '');
  const [radius, setRadius] = useState(1000);
  const [foodType, setFoodType] = useState('');
  const [mode, setMode] = useState<OrderMode>('dine-in');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [joinInput, setJoinInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!groupName.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      const position = await getCurrentPosition();
      const sessionId = await createSession(
        groupName.trim(),
        radius,
        profile.uid,
        profile.name,
        profile.phone,
        position.coords.latitude,
        position.coords.longitude,
        foodType.trim() || undefined,
        mode,
      );
      localStorage.setItem(GROUP_NAME_KEY, groupName.trim());
      navigate(`/session/${sessionId}`);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Could not create session');
    } finally {
      setCreating(false);
    }
  }

  async function goToSession(sessionId: string) {
    setJoining(true);
    setJoinError(null);
    try {
      const exists = await sessionExists(sessionId);
      if (!exists) {
        setJoinError('No session found for that link or code');
        return;
      }
      navigate(`/session/${sessionId}`);
    } catch {
      setJoinError('Could not find that session');
    } finally {
      setJoining(false);
    }
  }

  async function handleJoin(e: FormEvent) {
    e.preventDefault();
    const sessionId = parseSessionInput(joinInput);
    if (!sessionId) return;
    await goToSession(sessionId);
  }

  function handleScan(decodedText: string) {
    setShowScanner(false);
    void goToSession(parseSessionInput(decodedText));
  }

  return (
    <div>
      <div className="home-hero">
        <h1>Kya Khayein? 🍛</h1>
        <p>Stop arguing. Start eating.</p>
      </div>

      <form onSubmit={handleCreate}>
        <label htmlFor="groupName">Group name</label>
        <input
          id="groupName"
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          placeholder="e.g. Masai Chennai Team"
          required
        />

        <label>Dine-in or order in?</label>
        <div className="radius-options">
          {MODE_OPTIONS.map((opt) => (
            <button
              type="button"
              key={opt.value}
              className={mode === opt.value ? 'selected' : ''}
              onClick={() => setMode(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <label htmlFor="foodType">What are you in the mood for? <span style={{ fontWeight: 400 }}>(optional)</span></label>
        <input
          id="foodType"
          value={foodType}
          onChange={(e) => setFoodType(e.target.value)}
          placeholder="e.g. Biryani, Pizza, South Indian, Chinese…"
        />

        <label>Search radius</label>
        <div className="radius-options">
          {RADIUS_OPTIONS.map((opt) => (
            <button
              type="button"
              key={opt.value}
              className={radius === opt.value ? 'selected' : ''}
              onClick={() => setRadius(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {createError && <p className="error">{createError}</p>}

        <button type="submit" disabled={creating}>
          {creating ? 'Finding options…' : 'Start Today’s Lunch'}
        </button>
      </form>

      <div className="divider">or</div>

      {showScanner ? (
        <QrScanner onScan={handleScan} onClose={() => setShowScanner(false)} />
      ) : (
        <form onSubmit={handleJoin}>
          <label htmlFor="joinInput">Join a session</label>
          <input
            id="joinInput"
            value={joinInput}
            onChange={(e) => setJoinInput(e.target.value)}
            placeholder="Paste session link or code"
          />
          {joinError && <p className="error">{joinError}</p>}
          <div className="actions">
            <button type="submit" className="secondary" disabled={joining || !joinInput.trim()}>
              {joining ? 'Joining…' : 'Join'}
            </button>
            <button type="button" className="secondary" onClick={() => setShowScanner(true)}>
              Scan QR code
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
