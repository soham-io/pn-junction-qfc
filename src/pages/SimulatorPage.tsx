import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ArrowLeft, Minus, Zap, Layers, ShieldAlert } from 'lucide-react';
import { DiodeScene3D } from '../components/DiodeScene3D';
import { IVCurveChart } from '../components/IVCurveChart';
import { VoltageControlPanel } from '../components/VoltageControlPanel';
import { formatCurrentSI, type DiodeParameters, type DiodeState } from '../physics/diodeModel';

interface SimulatorPageProps {
  params: DiodeParameters;
  diodeState: DiodeState;
  isPlaying: boolean;
  onUpdateParams: (patch: Partial<DiodeParameters>) => void;
  onTogglePlay: () => void;
  onReset: () => void;
}

export const SimulatorPage: React.FC<SimulatorPageProps> = ({
  params,
  diodeState,
  isPlaying,
  onUpdateParams,
  onTogglePlay,
  onReset,
}) => {
  const regimeStyles =
    diodeState.regime === 'forward'
      ? {
          text: 'text-cyan-300',
          border: 'border-cyan-500/40',
          bg: 'bg-cyan-950/50',
          icon: <ArrowRight className="w-4 h-4 text-cyan-300" />,
        }
      : diodeState.regime === 'reverse'
        ? {
            text: 'text-purple-300',
            border: 'border-purple-500/40',
            bg: 'bg-purple-950/50',
            icon: <ArrowLeft className="w-4 h-4 text-purple-300" />,
          }
        : {
            text: 'text-amber-300',
            border: 'border-amber-500/35',
            bg: 'bg-amber-950/35',
            icon: <Minus className="w-4 h-4 text-amber-300" />,
          };

  // Depletion width percentage for subtle visual bar (0.15 um to 2.0 um)
  const depletionBarPct = Math.min(100, Math.max(8, (diodeState.depletionWidthUm / 1.9) * 100));
  const barrierBarPct = Math.min(100, Math.max(4, (diodeState.barrierPotentialV / 5.7) * 100));

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5"
    >
      {/* Compact Header & Live Telemetry Strip */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-4">
          <img
            src="/assets/aistudio/PN_Junction_Simulator_Emblem_f87ef047.png"
            alt="Walchand College of Engineering Sangli — PN Junction Simulator Emblem"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
          />
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              3D PN Junction Diode Simulator with Real-Time I-V Characteristics
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Interactive 3D semiconductor lattice, carrier drift-diffusion dynamics, and Shockley I-V curve workbench.
            </p>
          </div>
        </div>

        {/* Live Telemetry Readout Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 shrink-0">
          <div className={`px-3 py-2 rounded-lg border ${regimeStyles.border} ${regimeStyles.bg}`}>
            <div className="text-[11px] text-slate-400">Operating Mode</div>
            <div className={`flex items-center gap-1.5 text-xs font-semibold mt-0.5 whitespace-nowrap ${regimeStyles.text}`}>
              {regimeStyles.icon}
              <span>
                {diodeState.regime === 'forward'
                  ? 'Forward Bias'
                  : diodeState.regime === 'reverse'
                    ? 'Reverse Bias'
                    : 'Zero Bias'}
              </span>
            </div>
          </div>

          <div className="px-3 py-2 rounded-lg bg-[#0b1222] border border-slate-800">
            <div className="text-[11px] text-slate-400">Voltage (Vd)</div>
            <div className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
              {diodeState.voltageV >= 0 ? '+' : ''}
              {diodeState.voltageV.toFixed(2)} V
            </div>
          </div>

          <div className="px-3 py-2 rounded-lg bg-[#0b1222] border border-slate-800">
            <div className="text-[11px] text-slate-400">Current (Id)</div>
            <div className="font-mono text-sm font-semibold text-cyan-300 tabular-nums mt-0.5">
              {formatCurrentSI(diodeState.currentA)}
            </div>
          </div>

          <div className="px-3 py-2 rounded-lg bg-[#0b1222] border border-slate-800">
            <div className="text-[11px] text-slate-400">Depletion Width</div>
            <div className="font-mono text-sm font-semibold text-amber-300 tabular-nums mt-0.5">
              {diodeState.depletionWidthUm.toFixed(2)} µm
            </div>
          </div>

          <div className="px-3 py-2 rounded-lg bg-[#0b1222] border border-slate-800 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-slate-400">Barrier Potential</div>
            <div className="font-mono text-sm font-semibold text-purple-300 tabular-nums mt-0.5">
              {diodeState.barrierPotentialV.toFixed(2)} V
            </div>
          </div>
        </div>
      </div>

      {/* Primary Two-Zone Workbench: 3D Stage (Left) + Real-Time I-V Graph (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <DiodeScene3D diodeState={diodeState} isPlaying={isPlaying} />
        </div>
        <div className="lg:col-span-5 flex flex-col">
          <IVCurveChart params={params} diodeState={diodeState} />
        </div>
      </div>

      {/* Synchronized Voltage & Shockley Parameter Control Deck */}
      <VoltageControlPanel
        params={params}
        diodeState={diodeState}
        isPlaying={isPlaying}
        onUpdateParams={onUpdateParams}
        onTogglePlay={onTogglePlay}
        onReset={onReset}
      />

      {/* Physical Indicators & Live Semiconductor Behavior Explanation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Depletion Width & Barrier Indicators */}
        <div className="lg:col-span-4 rounded-xl bg-[#0b1222]/90 border border-slate-800/90 p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">Junction Physical Indicators</h2>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                Depletion Layer Width (W)
              </span>
              <span className="font-mono text-amber-300 tabular-nums">
                {diodeState.depletionWidthUm.toFixed(3)} µm
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-200"
                style={{ width: `${depletionBarPct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              Equilibrium W₀ = 0.65 µm ·{' '}
              {diodeState.regime === 'forward'
                ? 'Narrowed under forward bias'
                : diodeState.regime === 'reverse'
                  ? 'Widened under reverse bias'
                  : 'At thermal equilibrium'}
            </p>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <ShieldAlert className="w-3.5 h-3.5 text-purple-400" />
                Effective Barrier Potential (Vb)
              </span>
              <span className="font-mono text-purple-300 tabular-nums">
                {diodeState.barrierPotentialV.toFixed(3)} V
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
              <div
                className="h-full bg-purple-400 transition-all duration-200"
                style={{ width: `${barrierBarPct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              Built-in Vbi = {diodeState.builtInPotentialV.toFixed(2)} V · Formula: max(0.04, Vbi − Vd)
            </p>
          </div>
        </div>

        {/* Live Behavior Information Panel */}
        <div className="lg:col-span-8 rounded-xl bg-[#0b1222]/90 border border-slate-800/90 p-5 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" />
              <h2 className="font-display text-base font-semibold text-white">{diodeState.explanationTitle}</h2>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {diodeState.regimeLabel} · T = {params.temperatureK} K
            </span>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">{diodeState.explanationSummary}</p>

          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {diodeState.physicsBullets.map((bullet, idx) => (
              <li
                key={idx}
                className="p-3 rounded-lg bg-[#060913]/80 border border-slate-800/80 text-xs text-slate-300 leading-relaxed"
              >
                {bullet}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </motion.div>
  );
};
