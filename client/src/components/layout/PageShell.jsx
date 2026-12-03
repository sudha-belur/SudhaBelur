import { useEffect } from 'react';
import { Navbar } from './Navbar.jsx';
import { Footer } from './Footer.jsx';
import { cn } from '../../lib/utils.js';

export function PageShell({
  title,
  children,
  fullBleedHero = false,
  mainClassName,
}) {
  useEffect(() => {
    document.title = title ? `${title} | SudhaBelur` : 'SudhaBelur — Bespoke Tailoring & Boutique';
  }, [title]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className={cn(
          'flex-1 focus:outline-none',
          fullBleedHero ? 'pt-16 md:pt-20' : 'pt-24 pb-16 px-4 sm:px-6 lg:px-8',
          mainClassName
        )}
      >
        {children}
      </main>
      <Footer />
    </div>
  );
}
