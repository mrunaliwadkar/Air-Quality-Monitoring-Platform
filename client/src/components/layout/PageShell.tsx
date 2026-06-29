import React from 'react';
import Sidebar from './Sidebar';
import Header from './Header';

interface PageShellProps {
  children: React.ReactNode;
}

const PageShell: React.FC<PageShellProps> = ({ children }) => {
  return (
    <div className="flex bg-background min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        <Header />
        <main className="p-8 flex-1 bg-background text-foreground overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default PageShell;
