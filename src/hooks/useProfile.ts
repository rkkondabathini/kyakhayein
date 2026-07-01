import { useEffect, useState } from 'react';
import { ensureSignedIn } from '../firebase';
import type { Profile } from '../types';

const PROFILE_KEY = 'kyakhayein_profile';
export const GROUP_NAME_KEY = 'kyakhayein_last_group_name';

export function useProfile() {
  const [uid, setUid] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ensureSignedIn().then((signedInUid) => {
      setUid(signedInUid);
      const raw = localStorage.getItem(PROFILE_KEY);
      if (raw) {
        const stored = JSON.parse(raw) as Profile;
        // Reuse name/phone regardless of which anonymous UID was stored — the name/phone
        // belong to the device/person, not the Firestore auth identity. Re-save under the
        // current uid so membership writes use the right identity going forward.
        const adopted: Profile = { uid: signedInUid, name: stored.name, phone: stored.phone };
        if (stored.uid !== signedInUid) {
          localStorage.setItem(PROFILE_KEY, JSON.stringify(adopted));
        }
        setProfile(adopted);
      }
      setLoading(false);
    });
  }, []);

  function saveProfile(name: string, phone: string) {
    if (!uid) return;
    const next: Profile = { uid, name, phone };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    setProfile(next);
  }

  return { uid, profile, loading, saveProfile };
}
