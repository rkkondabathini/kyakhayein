import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { toSession } from '../services/sessionService';
import type { Member, Restaurant, Session, Vote } from '../types';

export function useSession(sessionId: string | undefined) {
  const [session, setSession] = useState<Session | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    setLoading(true);

    const sessionDoc = doc(db, 'sessions', sessionId);
    const unsubs = [
      onSnapshot(sessionDoc, (snap) => {
        setSession(snap.exists() ? toSession(snap.id, snap.data()) : null);
        setLoading(false);
      }),
      onSnapshot(collection(sessionDoc, 'restaurants'), (snap) => {
        setRestaurants(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Restaurant),
        );
      }),
      onSnapshot(collection(sessionDoc, 'members'), (snap) => {
        setMembers(
          snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as Member),
        );
      }),
      onSnapshot(collection(sessionDoc, 'votes'), (snap) => {
        setVotes(
          snap.docs.map((d) => ({ voterUID: d.id, ...d.data() }) as Vote),
        );
      }),
    ];

    return () => unsubs.forEach((unsub) => unsub());
  }, [sessionId]);

  return { session, restaurants, members, votes, loading };
}
