// src/client/App.tsx

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api } from './lib/api';
import { Layout } from './components/Layout';
import Login from './pages/Login';
import SettingsPage from './pages/Settings';
import type { SessionUser } from './types';

export default function App() {
  const [session, setSession] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    api.get<SessionUser>('/auth/me')
      .then((r) => setSession(r.data))
      .catch(() => setSession(null));
  }, []);

  // Loading — avoid flash of login page
  if (session === undefined) return null;

  if (session === null) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login onLogin={setSession} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <Layout appName="MyApp" username={session.username} role={session.role}>
        <Routes>
          {/* ✏️ Add resource routes here */}
          {/* <Route path="/products" element={<ProductsPage />} /> */}

          {session.role === 'admin' && (
            <Route path="/settings" element={<SettingsPage />} />
          )}

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
