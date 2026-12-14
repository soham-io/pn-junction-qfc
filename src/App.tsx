import React, { useMemo, useState } from 'react';
import { Menu, X } from 'lucide-react';
import {
  DEFAULT_PARAMETERS,
  computeDiodeState,
  type DiodeParameters,
} from './physics/diodeModel';
import { SimulatorPage } from './pages/SimulatorPage';
import { AboutPage } from './pages/AboutPage';
import { HistoryPage } from './pages/HistoryPage';
import { TeamPage } from './pages/TeamPage';

type PageId = 'simulator' | 'about' | 'history' | 'team';

const NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: 'simulator', label: 'Home / Simulator' },
  { id: 'about', label: 'About PN Junction' },
  { id: 'history', label: 'History & Discovery' },
  { id: 'team', label: 'Our Team' },
];

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('simulator');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [params, setParams] = useState<DiodeParameters>(DEFAULT_PARAMETERS);
  const [isPlaying, setIsPlaying] = useState(true);

  const diodeState = useMemo(() => computeDiodeState(params), [params]);

  const handleUpdateParams = (patch: Partial<DiodeParameters>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const handleReset = () => {
    setParams(DEFAULT_PARAMETERS);
    setIsPlaying(true);
  };

  const navigateTo = (page: PageId) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#060913] text-slate-100">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-40 bg-[#060913]/95 border-b border-slate-800/80">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Mark + Wordmark (Single line) */}
          <button
            type="button"
            onClick={() => navigateTo('simulator')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group focus:outline-none"
          >
            <img
              src="/assets/aistudio/walchand_college_logo_white.png"
              alt="Walchand College of Engineering logo"
              className="h-10 w-auto object-contain shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-white group-hover:text-cyan-300 transition-colors">
              PN Junction Lab
            </span>
          </button>

          {/* Zone 2: Clean Typography Nav Links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Main Navigation">
            {NAV_ITEMS.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-cyan-300' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-cyan-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            {activePage === 'simulator' ? (
              <button
                type="button"
                onClick={handleReset}
                className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
              >
                Reset Lab
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateTo('simulator')}
                className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
              >
                Open Simulator
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 bg-[#080d1b] px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active ? 'bg-cyan-500/15 text-cyan-300' : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activePage === 'simulator' && (
          <SimulatorPage
            params={params}
            diodeState={diodeState}
            isPlaying={isPlaying}
            onUpdateParams={handleUpdateParams}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onReset={handleReset}
          />
        )}
        {activePage === 'about' && <AboutPage onOpenSimulator={() => navigateTo('simulator')} />}
        {activePage === 'history' && <HistoryPage />}
        {activePage === 'team' && <TeamPage />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/90 bg-[#050811] mt-12">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="font-display text-sm font-semibold text-white">
              3D PN Junction Diode Simulator with Real-Time I-V Characteristics
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
              <span>Department of Computer Science and Engineering ( CSE - A5 )</span>
              <span aria-hidden="true">·</span>
              <span>Walchand College of Engineering, Sangli</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-300">Academic Year 2026 - 2027</span>
            </div>
          </div>

          <div className="text-xs text-slate-500">
            © 2026 PN Junction Lab. Educational Semiconductor Simulation Platform.
          </div>
        </div>
      </footer>
    </div>
  );
}
