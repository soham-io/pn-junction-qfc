import React from 'react';
import { Play, Pause, RotateCcw, ArrowRight, ArrowLeft } from 'lucide-react';
import type { DiodeParameters, DiodeState } from '../physics/diodeModel';

interface VoltageControlPanelProps {
  params: DiodeParameters;
  diodeState: DiodeState;
  isPlaying: boolean;
  onUpdateParams: (patch: Partial<DiodeParameters>) => void;
  onTogglePlay: () => void;
  onReset: () => void;
}

export const VoltageControlPanel: React.FC<VoltageControlPanelProps> = ({
  params,
  diodeState,
  isPlaying,
  onUpdateParams,
  onTogglePlay,
  onReset,
}) => {
  const handleVoltageInput = (raw: string) => {
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(-5, Math.min(5, parsed));
    onUpdateParams({ voltage: clamped });
  };
  return (
    <div className="rounded-xl bg-[#0b1222]/90 border border-slate-800/90 p-5 flex flex-col justify-between gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-white">Applied Bias Voltage Control</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Adjust applied voltage Vd across the P (+) and N (−) terminals from −5.00 V to +5.00 V.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              isPlaying
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/25'
                : 'bg-amber-500/15 border-amber-500/40 text-amber-200 hover:bg-amber-500/25'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Slider + Numeric Input Row */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-2">
            <span>Reverse (−5.0 V)</span>
            <span className="text-white font-semibold text-sm tabular-nums">
              Vd = {params.voltage >= 0 ? '+' : ''}
              {params.voltage.toFixed(2)} V
            </span>
            <span>Forward (+5.0 V)</span>
          </div>
          <input
            type="range"
            aria-label="Applied Voltage Slider"
            min={-5}
            max={5}
            step={0.05}
            value={params.voltage}
            onChange={(e) => onUpdateParams({ voltage: parseFloat(e.target.value) })}
            className="lab-slider w-full"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1.5 px-0.5 tabular-nums">
            <span>-5V</span>
            <span>-2.5V</span>
            <span>0V</span>
            <span className="text-cyan-400/90">+0.7V</span>
            <span>+2.5V</span>
            <span>+5V</span>
          </div>
        </div>

        {/* Precision Numeric Input */}
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="voltage-numeric" className="text-xs font-mono text-slate-400">
            Vd (V):
          </label>
          <input
            id="voltage-numeric"
            type="number"
            min={-5}
            max={5}
            step={0.05}
            value={Number(params.voltage.toFixed(2))}
            onChange={(e) => handleVoltageInput(e.target.value)}
            className="w-24 px-2.5 py-1.5 rounded-lg bg-[#060913] border border-slate-700 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-cyan-400"
          />
        </div>
      </div>

      {/* Forward / Equilibrium / Reverse Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => onUpdateParams({ voltage: 0.75 })}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
            diodeState.regime === 'forward'
              ? 'bg-cyan-500 text-slate-950 border-cyan-400'
              : 'bg-[#060913] text-cyan-300 border-cyan-500/35 hover:bg-cyan-500/15'
          }`}
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>Forward Bias (+0.75 V)</span>
        </button>

        <button
          type="button"
          onClick={() => onUpdateParams({ voltage: 0 })}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
            diodeState.regime === 'equilibrium'
              ? 'bg-slate-200 text-slate-950 border-white'
              : 'bg-[#060913] text-slate-300 border-slate-700 hover:bg-slate-800'
          }`}
        >
          Equilibrium (0.00 V)
        </button>

        <button
          type="button"
          onClick={() => onUpdateParams({ voltage: -3.0 })}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
            diodeState.regime === 'reverse'
              ? 'bg-purple-500 text-white border-purple-400'
              : 'bg-[#060913] text-purple-300 border-purple-500/35 hover:bg-purple-500/15'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Reverse Bias (−3.00 V)</span>
        </button>
      </div>
    </div>
  );
};
