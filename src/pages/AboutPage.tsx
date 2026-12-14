import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, Cpu, Layers, Zap } from 'lucide-react';

interface AboutPageProps {
  onOpenSimulator: () => void;
}

type InteractiveBiasView = 'equilibrium' | 'forward' | 'reverse';

export const AboutPage: React.FC<AboutPageProps> = ({ onOpenSimulator }) => {
  const [diagramBias, setDiagramBias] = useState<InteractiveBiasView>('equilibrium');
  const [latticeImgError, setLatticeImgError] = useState(false);

  const diagramMetrics = {
    equilibrium: {
      title: 'Zero Bias (Thermal Equilibrium)',
      depletionWidthPx: 92,
      barrierHeight: '0.70 V',
      fieldLabel: 'Built-in E-field balances diffusion',
      carrierFlow: 'Zero net carrier transport',
    },
    forward: {
      title: 'Forward Bias (+ to P, − to N)',
      depletionWidthPx: 38,
      barrierHeight: 'Reduced (~0.15 V)',
      fieldLabel: 'Applied voltage opposes built-in field',
      carrierFlow: 'Strong majority diffusion across junction',
    },
    reverse: {
      title: 'Reverse Bias (− to P, + to N)',
      depletionWidthPx: 158,
      barrierHeight: 'Increased (> 2.0 V)',
      fieldLabel: 'Applied voltage reinforces built-in field',
      carrierFlow: 'Majority carriers blocked; tiny Is leakage',
    },
  }[diagramBias];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12"
    >
      {/* Page Hero */}
      <header className="space-y-4 pb-8 border-b border-slate-800/80">
        <p className="text-xs font-mono text-cyan-400">Semiconductor Physics Reference · Silicon Diode Theory</p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
              Understanding the PN Junction Diode
            </h1>
            <p className="text-base text-slate-300 leading-relaxed">
              A step-by-step engineering guide to semiconductor doping, space-charge formation, drift-diffusion
              equilibrium, and the exponential current-voltage law that underpins modern electronics.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSimulator}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-500 text-slate-950 text-sm font-semibold hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>Test in 3D Simulator</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 01. What is a PN Junction Diode? */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-2xl font-semibold text-white">01. What is a PN Junction Diode?</h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            A <strong className="text-white font-medium">PN junction diode</strong> is a two-terminal semiconductor
            device formed by joining a <span className="text-purple-300 font-medium">P-type</span> semiconductor
            (rich in positively charged holes) with an <span className="text-sky-300 font-medium">N-type</span>{' '}
            semiconductor (rich in negatively charged electrons) within a single continuous crystal lattice.
          </p>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Its defining property is <strong className="text-white font-medium">asymmetric conduction</strong>{' '}
            (rectification): it conducts current easily when forward-biased from Anode (P) to Cathode (N), while
            blocking current when reverse-biased.
          </p>
        </div>

        {/* Clean Circuit Symbol + Physical Orientation Diagram */}
        <div className="lg:col-span-5 rounded-xl bg-[#0b1222] border border-slate-800 p-6">
          <div className="text-xs font-mono text-slate-400 mb-4">Diode Schematic Symbol &amp; Physical Layers</div>
          <svg viewBox="0 0 360 150" className="w-full h-auto" role="img" aria-label="PN Junction Diode Symbol and Layers">
            {/* Physical Bar */}
            <line x1="24" y1="42" x2="75" y2="42" stroke="#f97316" strokeWidth="3" />
            <rect x="75" y="20" width="105" height="44" rx="4" fill="#581c87" fillOpacity="0.55" stroke="#c084fc" strokeWidth="1.5" />
            <rect x="180" y="20" width="105" height="44" rx="4" fill="#1e3a8a" fillOpacity="0.55" stroke="#38bdf8" strokeWidth="1.5" />
            <rect x="166" y="21" width="28" height="42" fill="#f59e0b" fillOpacity="0.22" />
            <line x1="180" y1="16" x2="180" y2="68" stroke="#67e8f9" strokeWidth="1.5" strokeDasharray="3 3" />
            <line x1="285" y1="42" x2="336" y2="42" stroke="#22d3ee" strokeWidth="3" />

            <text x="127" y="46" textAnchor="middle" fill="#e9d5ff" fontSize="12" fontWeight="600">
              P-Type (Anode)
            </text>
            <text x="233" y="46" textAnchor="middle" fill="#bae6fd" fontSize="12" fontWeight="600">
              N-Type (Cathode)
            </text>

            {/* Circuit Symbol */}
            <line x1="55" y1="114" x2="152" y2="114" stroke="#94a3b8" strokeWidth="2.5" />
            <polygon points="152,92 152,136 202,114" fill="#22d3ee" fillOpacity="0.25" stroke="#22d3ee" strokeWidth="2.5" />
            <line x1="204" y1="90" x2="204" y2="138" stroke="#f8fafc" strokeWidth="3" />
            <line x1="204" y1="114" x2="305" y2="114" stroke="#94a3b8" strokeWidth="2.5" />

            <text x="64" y="103" fill="#fb923c" fontSize="11" fontFamily="monospace">
              Anode (+)
            </text>
            <text x="244" y="103" fill="#38bdf8" fontSize="11" fontFamily="monospace">
              Cathode (−)
            </text>
          </svg>
        </div>
      </section>

      {/* 02. P-Type and N-Type Semiconductors */}
      <section className="space-y-5">
        <h2 className="font-display text-2xl font-semibold text-white">02. P-Type and N-Type Semiconductors</h2>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
          Pure (intrinsic) silicon has 4 valence electrons forming covalent bonds. By introducing tiny controlled
          quantities of impurity atoms—a process called <strong className="text-white font-medium">doping</strong>—engineers
          create extrinsic semiconductors dominated by either positive holes or negative electrons.
        </p>

        {/* Generated Scientific Crystal Lattice Visual */}
        <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#0b1222]">
          {!latticeImgError ? (
            <div className="relative aspect-[16/7] w-full overflow-hidden bg-[#060a16]">
              <img
                src="/src/assets/images/about_silicon_lattice_1797249261318.jpg"
                alt="Isometric scientific diagram of P-type Boron doped and N-type Phosphorus doped silicon crystal lattice"
                referrerPolicy="no-referrer"
                onError={() => setLatticeImgError(true)}
                className="w-full h-full object-cover object-[50%_38%]"
              />
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-slate-400">
              Silicon Crystal Lattice: P-Type Boron Acceptor (left) and N-Type Phosphorus Donor (right)
            </div>
          )}
          <div className="px-5 py-3 border-t border-slate-800 text-xs text-slate-400 flex flex-wrap justify-between gap-2">
            <span>Figure 2.1 — Substitutional doping of crystalline silicon (Si) with Boron (Group III) and Phosphorus (Group V).</span>
            <span className="font-mono text-slate-500">Lattice spacing: 0.543 nm</span>
          </div>
        </div>

        {/* Comparison Table: P-Type vs N-Type */}
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0b1222]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-mono text-slate-400">
                <th className="py-3 px-4">Property</th>
                <th className="py-3 px-4 text-purple-300">P-Type Semiconductor</th>
                <th className="py-3 px-4 text-sky-300">N-Type Semiconductor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              <tr>
                <td className="py-3 px-4 font-medium text-white">Dopant Element</td>
                <td className="py-3 px-4">Trivalent (Group III): Boron (B), Gallium (Ga), Indium (In)</td>
                <td className="py-3 px-4">Pentavalent (Group V): Phosphorus (P), Arsenic (As), Antimony (Sb)</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-white">Ion Role in Lattice</td>
                <td className="py-3 px-4">Acceptor atom — creates a vacant bond (hole) and fixed negative ion (B⁻)</td>
                <td className="py-3 px-4">Donor atom — contributes a free electron and fixed positive ion (P⁺)</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-white">Majority Charge Carriers</td>
                <td className="py-3 px-4 text-orange-300">Holes (h⁺)</td>
                <td className="py-3 px-4 text-cyan-300">Electrons (e⁻)</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-white">Minority Charge Carriers</td>
                <td className="py-3 px-4">Thermally generated electrons (e⁻)</td>
                <td className="py-3 px-4">Thermally generated holes (h⁺)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 03 & 04. Formation of PN Junction & Depletion Region (Interactive Diagram) */}
      <section className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl bg-[#0b1222] border border-slate-800 p-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">03. Formation of a PN Junction</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              In manufacturing, P-type and N-type regions are created inside a single monocrystalline silicon wafer via
              ion implantation or thermal diffusion (not by gluing two blocks together). At the moment the regions meet,
              there is a sharp concentration gradient: high electron density on the N-side and high hole density on the
              P-side.
            </p>
          </div>

          <div className="rounded-xl bg-[#0b1222] border border-slate-800 p-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">04. Formation of the Depletion Region</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Electrons diffuse into the P-side and recombine with holes near the boundary. When an electron leaves the
              N-side, it uncovers a fixed positive donor ion (+). When a hole is filled on the P-side, it leaves a fixed
              negative acceptor ion (−). This carrier-free zone of fixed ions is the{' '}
              <strong className="text-amber-300 font-medium">depletion region</strong>.
            </p>
          </div>
        </div>

        {/* Interactive SVG Depletion Diagram */}
        <div className="rounded-xl bg-[#0b1222] border border-slate-800 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Interactive Cross-Section: {diagramMetrics.title}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {diagramMetrics.fieldLabel} · {diagramMetrics.carrierFlow}
              </p>
            </div>
            <div className="flex items-center gap-1 bg-[#060913] border border-slate-800 rounded-lg p-1">
              {(['equilibrium', 'forward', 'reverse'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDiagramBias(mode)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    diagramBias === mode ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {mode === 'equilibrium' ? '0V Equilibrium' : mode === 'forward' ? 'Forward Bias' : 'Reverse Bias'}
                </button>
              ))}
            </div>
          </div>

          <svg viewBox="0 0 640 180" className="w-full h-auto rounded-lg bg-[#060913] border border-slate-800/80">
            {/* P and N Regions */}
            <rect x="40" y="32" width="280" height="110" fill="#6b21a8" fillOpacity="0.28" stroke="#a855f7" strokeWidth="1.5" />
            <rect x="320" y="32" width="280" height="110" fill="#1d4ed8" fillOpacity="0.28" stroke="#3b82f6" strokeWidth="1.5" />

            {/* Depletion Zone */}
            <rect
              x={320 - diagramMetrics.depletionWidthPx}
              y="33"
              width={diagramMetrics.depletionWidthPx * 2}
              height="108"
              fill="#f59e0b"
              fillOpacity="0.22"
              stroke="#fbbf24"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <line x1="320" y1="24" x2="320" y2="152" stroke="#67e8f9" strokeWidth="1.5" />

            {/* Labels */}
            <text x="115" y="54" fill="#e9d5ff" fontSize="12" fontWeight="600" textAnchor="middle">
              P-Region (h⁺)
            </text>
            <text x="525" y="54" fill="#bae6fd" fontSize="12" fontWeight="600" textAnchor="middle">
              N-Region (e⁻)
            </text>
            <text x="320" y="20" fill="#fde68a" fontSize="11" fontFamily="monospace" textAnchor="middle">
              Depletion Layer · Barrier: {diagramMetrics.barrierHeight}
            </text>

            {/* E-field arrow inside depletion zone (N -> P) */}
            <line
              x1={320 + diagramMetrics.depletionWidthPx * 0.65}
              y1="92"
              x2={320 - diagramMetrics.depletionWidthPx * 0.65}
              y2="92"
              stroke="#fbbf24"
              strokeWidth="3"
            />
            <polygon
              points={`${320 - diagramMetrics.depletionWidthPx * 0.65 - 10},92 ${320 - diagramMetrics.depletionWidthPx * 0.65 + 2},85 ${320 - diagramMetrics.depletionWidthPx * 0.65 + 2},99`}
              fill="#fbbf24"
            />
            <text x="320" y="114" fill="#fbbf24" fontSize="11" fontFamily="monospace" textAnchor="middle">
              E-Field (N → P)
            </text>
          </svg>
        </div>
      </section>

      {/* 05 & 06. Diffusion/Drift Currents and Barrier Potential */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl bg-[#0b1222] border border-slate-800 p-6 space-y-3">
          <h2 className="font-display text-xl font-semibold text-white">05. Diffusion and Drift Currents</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Two opposing transport mechanisms govern every PN junction:
          </p>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li className="p-3 rounded-lg bg-[#060913] border border-slate-800/80">
              <strong className="text-cyan-300 font-medium">Diffusion Current (I_diff):</strong> Driven by carrier
              concentration gradients—majority holes diffuse from P to N and majority electrons diffuse from N to P.
            </li>
            <li className="p-3 rounded-lg bg-[#060913] border border-slate-800/80">
              <strong className="text-amber-300 font-medium">Drift Current (I_drift):</strong> Driven by the internal
              electric field across the depletion layer, sweeping minority carriers back across the junction. At 0 V,{' '}
              <span className="font-mono text-white">I_diff + I_drift = 0</span>.
            </li>
          </ul>
        </div>

        <div className="lg:col-span-6 rounded-xl bg-[#0b1222] border border-slate-800 p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-white">06. Barrier Potential (V₀)</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            The uncovered space charge creates a built-in potential hill that majority carriers must overcome to diffuse
            across the junction. At room temperature (300 K), typical built-in potentials are:
          </p>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-[#060913] border border-slate-800">
              <div className="text-xs text-slate-400">Germanium (Ge)</div>
              <div className="font-mono text-lg font-semibold text-purple-300 mt-1 tabular-nums">~0.3 V</div>
            </div>
            <div className="p-3 rounded-lg bg-[#060913] border border-cyan-500/35">
              <div className="text-xs text-slate-400">Silicon (Si)</div>
              <div className="font-mono text-lg font-semibold text-cyan-300 mt-1 tabular-nums">~0.7 V</div>
            </div>
            <div className="p-3 rounded-lg bg-[#060913] border border-slate-800">
              <div className="text-xs text-slate-400">GaAs</div>
              <div className="font-mono text-lg font-semibold text-amber-300 mt-1 tabular-nums">~1.2 V</div>
            </div>
          </div>
        </div>
      </section>

      {/* 07 & 08. Forward Bias vs Reverse Bias + Comparison Table */}
      <section className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl bg-[#0b1222] border border-cyan-500/30 p-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-cyan-300">07. Forward Bias Operation</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Connecting the positive battery terminal to the <strong className="text-white">P-region</strong> and the
              negative terminal to the <strong className="text-white">N-region</strong> pushes holes and electrons toward
              the junction. The applied voltage opposes the built-in electric field, reducing the barrier potential to{' '}
              <span className="font-mono text-cyan-200">(V_bi − V_d)</span>, narrowing the depletion region, and allowing
              exponential diffusion current once <span className="font-mono text-cyan-200">V_d ≈ 0.7 V</span>.
            </p>
          </div>

          <div className="rounded-xl bg-[#0b1222] border border-purple-500/30 p-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-purple-300">08. Reverse Bias Operation</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Connecting the negative terminal to the <strong className="text-white">P-region</strong> and the positive
              terminal to the <strong className="text-white">N-region</strong> pulls majority carriers away from the
              junction. The barrier height rises to <span className="font-mono text-purple-200">(V_bi + |V_d|)</span>,
              widening the depletion layer. Majority diffusion halts, leaving only a minute reverse saturation current{' '}
              <span className="font-mono text-purple-200">I_s</span> (nanoamperes to microamperes) from minority
              carriers until breakdown voltage is reached.
            </p>
          </div>
        </div>

        {/* Dedicated Difference Between Forward Bias and Reverse Bias Table */}
        <div className="rounded-xl border border-slate-800 bg-[#0b1222] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800">
            <h3 className="font-display text-lg font-semibold text-white">
              Comparison: Forward Bias vs. Reverse Bias
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-mono text-slate-400">
                  <th className="py-3 px-4">Characteristic</th>
                  <th className="py-3 px-4 text-cyan-300">Forward Bias</th>
                  <th className="py-3 px-4 text-purple-300">Reverse Bias</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-300">
                <tr>
                  <td className="py-3 px-4 font-medium text-white">Terminal Polarity</td>
                  <td className="py-3 px-4">P-side connected to (+), N-side to (−)</td>
                  <td className="py-3 px-4">P-side connected to (−), N-side to (+)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-white">Depletion Layer Width</td>
                  <td className="py-3 px-4">Decreases (narrows)</td>
                  <td className="py-3 px-4">Increases (widens)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-white">Potential Barrier</td>
                  <td className="py-3 px-4">Decreases (V_bi − V_d)</td>
                  <td className="py-3 px-4">Increases (V_bi + |V_d|)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-white">Dominant Current Mechanism</td>
                  <td className="py-3 px-4">Majority carrier diffusion</td>
                  <td className="py-3 px-4">Minority carrier drift (leakage I_s)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-white">Current Magnitude</td>
                  <td className="py-3 px-4">Large (mA to A), rises exponentially</td>
                  <td className="py-3 px-4">Negligible (nA to µA) prior to breakdown</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium text-white">Effective Resistance</td>
                  <td className="py-3 px-4">Very low (tens of Ohms)</td>
                  <td className="py-3 px-4">Very high (Megaohms to Gigaohms)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 09. V-I Characteristics & Important Formulas */}
      <section className="rounded-xl bg-[#0b1222] border border-slate-800 p-6 space-y-5">
        <h2 className="font-display text-2xl font-semibold text-white">09. V-I Characteristics &amp; Core Equations</h2>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
          The current-voltage relationship of an ideal PN junction diode is governed by the{' '}
          <strong className="text-white font-medium">Shockley Diode Equation</strong>, derived by William Shockley in
          1949:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-[#060913] border border-cyan-500/30 space-y-1.5">
            <div className="text-xs text-slate-400">Shockley Diode Equation</div>
            <div className="font-mono text-base sm:text-lg text-cyan-300 font-semibold">
              I = I_s (e^(V_d / (n·V_T)) − 1)
            </div>
            <p className="text-xs text-slate-400">
              I_s: saturation current · n: ideality factor (1–2) · V_d: diode voltage
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#060913] border border-slate-800 space-y-1.5">
            <div className="text-xs text-slate-400">Thermal Voltage</div>
            <div className="font-mono text-base sm:text-lg text-amber-300 font-semibold">V_T = (k_B · T) / q</div>
            <p className="text-xs text-slate-400">
              At T = 300 K (26.85 °C), V_T ≈ 25.85 mV
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#060913] border border-slate-800 space-y-1.5">
            <div className="text-xs text-slate-400">Depletion Width Scaling</div>
            <div className="font-mono text-base sm:text-lg text-purple-300 font-semibold">
              W(V_d) = W₀ √((V_bi − V_d) / V_bi)
            </div>
            <p className="text-xs text-slate-400">
              Step-junction approximation for V_d &lt; V_bi
            </p>
          </div>
        </div>
      </section>

      {/* 10. Applications */}
      <section className="space-y-5">
        <h2 className="font-display text-2xl font-semibold text-white">10. Real-World Applications</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              icon: <Zap className="w-4 h-4 text-cyan-400" />,
              title: 'AC-to-DC Rectification',
              desc: 'Bridge rectifiers in power supplies convert alternating mains voltage into steady DC power for electronics.',
            },
            {
              icon: <Cpu className="w-4 h-4 text-purple-400" />,
              title: 'Signal Demodulation & Logic',
              desc: 'Fast switching diodes detect AM radio envelopes and steer logic signals in high-speed digital circuits.',
            },
            {
              icon: <Layers className="w-4 h-4 text-amber-400" />,
              title: 'Voltage Clamping & Protection',
              desc: 'Flyback and clamping diodes protect microcontrollers and inductive relays against destructive voltage spikes.',
            },
            {
              icon: <BookOpen className="w-4 h-4 text-sky-400" />,
              title: 'Light-Emitting Diodes (LEDs)',
              desc: 'Direct-bandgap PN junctions emit photons when electrons and holes recombine under forward bias.',
            },
            {
              icon: <Zap className="w-4 h-4 text-emerald-400" />,
              title: 'Photovoltaic Solar Cells',
              desc: 'Large-area PN junctions separate light-generated electron-hole pairs via the depletion electric field.',
            },
            {
              icon: <Cpu className="w-4 h-4 text-orange-400" />,
              title: 'Zener Voltage Regulation',
              desc: 'Heavily doped PN junctions operate reliably in reverse breakdown to lock reference voltages.',
            },
          ].map((app) => (
            <div key={app.title} className="rounded-xl bg-[#0b1222] border border-slate-800 p-5 space-y-2">
              <div className="flex items-center gap-2">
                {app.icon}
                <h3 className="font-display text-base font-semibold text-white">{app.title}</h3>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">{app.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
};
