import { useState } from 'react';
import type { FormEvent } from 'react';

interface Props {
  onSave: (name: string, phone: string) => void;
}

export function ProfileSetup({ onSave }: Props) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    onSave(name.trim(), phone.trim());
  }

  return (
    <div>
      <div className="profile-hero">
        <div style={{ fontSize: 48, marginBottom: 12 }}>🍽️</div>
        <h1>Kya Khayein?</h1>
        <p>Stop arguing. Start eating.</p>
      </div>
      <form onSubmit={handleSubmit}>
        <label htmlFor="name">Your name</label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahul" required />
        <label htmlFor="phone">Phone number</label>
        <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 9876543210" required />
        <button type="submit" style={{ marginTop: 8 }}>Let's go →</button>
      </form>
    </div>
  );
}
