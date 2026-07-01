import { useState } from 'react';
import type { FormEvent } from 'react';

interface Props {
  onAdd: (name: string) => void;
  onClose: () => void;
}

export function AddOptionSheet({ onAdd, onClose }: Props) {
  const [name, setName] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim());
    setName('');
    onClose();
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. 'Home food', 'Skip today', 'Swiggy order'…"
      />
      <button type="submit">Add option</button>
    </form>
  );
}
