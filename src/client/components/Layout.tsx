// src/client/components/Layout.tsx

import { Sidebar } from './Sidebar';

interface Props {
  appName: string;
  username: string;
  role: 'admin' | 'user';
  children: React.ReactNode;
}

export function Layout({ appName, username, role, children }: Props) {
  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar appName={appName} username={username} role={role} />
      <main className="flex-1 ml-0 md:ml-60 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
