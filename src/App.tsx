import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useProfile } from './hooks/useProfile';
import { ProfileSetup } from './components/ProfileSetup';
import { HomePage } from './pages/HomePage';
import { SessionPage } from './pages/SessionPage';

function App() {
  const { profile, loading, saveProfile } = useProfile();

  if (loading) {
    return <p className="muted">Loading…</p>;
  }

  if (!profile) {
    return <ProfileSetup onSave={saveProfile} />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage profile={profile} />} />
        <Route path="/session/:sessionId" element={<SessionPage profile={profile} />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
