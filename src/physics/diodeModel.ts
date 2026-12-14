export type BiasRegime = 'forward' | 'equilibrium' | 'reverse';

export interface DiodeParameters {
  /** Applied diode voltage Vd in Volts (-5V to +5V) */
  voltage: number;
  /** Reverse saturation current Is in Amperes (e.g. 1e-9 A = 1 nA) */
  saturationCurrentA: number;
  /** Ideality factor n (typically 1.0 to 2.0) */
  idealityFactor: number;
  /** Junction temperature T in Kelvin (200K to 450K, default 300K) */
  temperatureK: number;
  /** Optional manual Thermal Voltage VT override in Volts; null = derived from kT/q */
  manualThermalVoltageV: number | null;
}

export interface DiodeState {
  voltageV: number;
  thermalVoltageV: number;
  builtInPotentialV: number;
  barrierPotentialV: number;
  depletionWidthUm: number;
  depletionWidthNormalized: number; // 0.18 to 1.0+ for 3D geometry scaling
  electricFieldStrengthNormalized: number; // 0 to 1 for 3D field arrow scaling
  currentA: number;
  currentMA: number;
  regime: BiasRegime;
  regimeLabel: string;
  carrierDriftFactor: number; // Signed speed multiplier for 3D electron/hole animation
  explanationTitle: string;
  explanationSummary: string;
  physicsBullets: string[];
}

// Physical constants (CODATA 2018)
export const BOLTZMANN_J_PER_K = 1.380649e-23;
export const ELEMENTARY_CHARGE_C = 1.602176634e-19;

export const DEFAULT_PARAMETERS: DiodeParameters = {
  voltage: 0,
  saturationCurrentA: 1e-9, // 1 nA
  idealityFactor: 1.25,
  temperatureK: 300,
  manualThermalVoltageV: null,
};

/**
 * Computes thermal voltage VT = kB * T / q in Volts.
 */
export function computeThermalVoltage(temperatureK: number): number {
  return (BOLTZMANN_J_PER_K * temperatureK) / ELEMENTARY_CHARGE_C;
}

/**
 * Computes built-in barrier potential Vbi for Silicon (~0.70V at 300K),
 * shifting gently with temperature (-2 mV/K).
 */
export function computeBuiltInPotential(temperatureK: number): number {
  return Math.max(0.45, Math.min(0.85, 0.70 - 0.002 * (temperatureK - 300)));
}

/**
 * Computes exact Shockley diode equation:
 * I = Is * (exp(Vd / (n * VT)) - 1)
 * Caps exponent at 180 to prevent IEEE-754 Infinity while keeping exponential accuracy.
 */
export function computeShockleyCurrentA(
  voltageV: number,
  saturationCurrentA: number,
  idealityFactor: number,
  thermalVoltageV: number
): number {
  const denom = Math.max(1e-6, idealityFactor * thermalVoltageV);
  const exponent = Math.min(180, Math.max(-180, voltageV / denom));
  return saturationCurrentA * (Math.exp(exponent) - 1);
}

/**
 * Computes full physical and educational state for the diode at the given parameters.
 */
export function computeDiodeState(params: DiodeParameters): DiodeState {
  const { voltage, saturationCurrentA, idealityFactor, temperatureK, manualThermalVoltageV } = params;
  const thermalVoltageV =
    manualThermalVoltageV !== null ? Math.max(0.005, manualThermalVoltageV) : computeThermalVoltage(temperatureK);

  const builtInPotentialV = computeBuiltInPotential(temperatureK);

  // Effective potential barrier: Vbi - Vd (floors near 0.04V in strong forward bias)
  const rawBarrier = builtInPotentialV - voltage;
  const barrierPotentialV = Math.max(0.04, rawBarrier);

  // Depletion width: W0 * sqrt(Vbarrier / Vbi), where W0 = 0.65 um at 0V equilibrium
  const W0_UM = 0.65;
  const depletionRatio = Math.sqrt(barrierPotentialV / builtInPotentialV);
  const depletionWidthUm = W0_UM * depletionRatio;

  // Normalized depletion width for 3D scene (0V -> 0.45, +5V -> 0.14, -5V -> 1.0)
  const depletionWidthNormalized = Math.min(1.0, Math.max(0.14, 0.36 * depletionRatio));

  // Electric field across junction scales with Vbarrier / W ~ sqrt(Vbarrier)
  const electricFieldStrengthNormalized = Math.min(1.0, Math.max(0.08, 0.38 * depletionRatio));

  const currentA = computeShockleyCurrentA(voltage, saturationCurrentA, idealityFactor, thermalVoltageV);
  const currentMA = currentA * 1000;

  let regime: BiasRegime = 'equilibrium';
  let regimeLabel = 'Zero Bias (Thermal Equilibrium)';
  if (voltage > 0.02) {
    regime = 'forward';
    regimeLabel = 'Forward Bias';
  } else if (voltage < -0.02) {
    regime = 'reverse';
    regimeLabel = 'Reverse Bias';
  }

  // Visual drift/diffusion speed factor for 3D carrier animation
  let carrierDriftFactor = 0;
  if (regime === 'forward') {
    // Smooth perceptual ramp from threshold knee (~0.45V) up to 5V
    const kneeTurnOn = 1 / (1 + Math.exp(-(voltage - 0.52) / 0.12));
    const linearBoost = Math.min(1.0, voltage / 5.0) * 0.45;
    carrierDriftFactor = 0.18 + kneeTurnOn * 0.85 + linearBoost;
  } else if (regime === 'reverse') {
    // Pulls majority carriers away from junction; strength scales with |Vd|
    carrierDriftFactor = -Math.min(1.0, Math.abs(voltage) / 5.0);
  }

  const { explanationTitle, explanationSummary, physicsBullets } = buildExplanation(
    voltage,
    regime,
    barrierPotentialV,
    builtInPotentialV,
    depletionWidthUm,
    currentA
  );

  return {
    voltageV: voltage,
    thermalVoltageV,
    builtInPotentialV,
    barrierPotentialV,
    depletionWidthUm,
    depletionWidthNormalized,
    electricFieldStrengthNormalized,
    currentA,
    currentMA,
    regime,
    regimeLabel,
    carrierDriftFactor,
    explanationTitle,
    explanationSummary,
    physicsBullets,
  };
}

function buildExplanation(
  voltage: number,
  regime: BiasRegime,
  barrierV: number,
  builtInV: number,
  widthUm: number,
  currentA: number
): {
  explanationTitle: string;
  explanationSummary: string;
  physicsBullets: string[];
} {
  if (regime === 'equilibrium') {
    return {
      explanationTitle: 'Dynamic Equilibrium at the Junction',
      explanationSummary:
        'With 0 V applied, diffusion of majority carriers is exactly balanced by the built-in electric field, producing zero net current.',
      physicsBullets: [
        `Built-in potential barrier stands at ${builtInV.toFixed(2)} V across a ${widthUm.toFixed(2)} µm depletion zone.`,
        'Uncovered negative Boron ions (P-side) and positive Phosphorus ions (N-side) create an internal E-field from N to P.',
        'Electrons and holes undergo random thermal motion without net macroscopic flow across the metallurgical boundary.',
      ],
    };
  }

  if (regime === 'forward') {
    if (voltage < builtInV - 0.1) {
      return {
        explanationTitle: 'Sub-Threshold Forward Bias',
        explanationSummary:
          'Positive voltage on the P-side opposes the built-in electric field, narrowing the depletion zone while current begins to rise.',
        physicsBullets: [
          `Barrier height has dropped from ${builtInV.toFixed(2)} V to ${barrierV.toFixed(2)} V; depletion width narrowed to ${widthUm.toFixed(2)} µm.`,
          'Only the highest-energy electrons and holes surmount the reduced potential hill.',
          `Current (${formatCurrentSI(currentA)}) is still modest below the silicon turn-on knee (~0.65–0.70 V).`,
        ],
      };
    }
    return {
      explanationTitle: 'Active Forward Conduction',
      explanationSummary:
        'The applied forward voltage overcomes the built-in potential barrier, allowing massive diffusion of holes and electrons across the junction.',
      physicsBullets: [
        `Depletion layer is compressed to ${widthUm.toFixed(2)} µm with residual barrier ${barrierV.toFixed(2)} V.`,
        'Holes inject from P to N and electrons inject from N to P, sustaining continuous exponential current.',
        `Ideal Shockley equation predicts ${formatCurrentSI(currentA)} (real circuits use series resistance to limit current).`,
      ],
    };
  }

  return {
    explanationTitle: 'Reverse Bias Blocking State',
    explanationSummary:
      'Negative potential on the P-side and positive potential on the N-side pull majority carriers away from the junction, widening the depletion barrier.',
    physicsBullets: [
      `Potential barrier increased to ${barrierV.toFixed(2)} V; depletion zone expanded to ${widthUm.toFixed(2)} µm.`,
      'Strong internal electric field blocks majority carrier diffusion across the junction.',
      `Only thermally generated minority carriers produce a tiny reverse saturation current (${formatCurrentSI(currentA)}).`,
    ],
  };
}

/**
 * Formats electric current cleanly across orders of magnitude (fA, pA, nA, µA, mA, A, or sci notation).
 */
export function formatCurrentSI(currentA: number): string {
  const abs = Math.abs(currentA);
  const sign = currentA < 0 ? '-' : '';
  if (abs === 0) return '0.00 mA';
  if (abs < 1e-12) return `${sign}${(abs * 1e15).toFixed(2)} fA`;
  if (abs < 1e-9) return `${sign}${(abs * 1e12).toFixed(2)} pA`;
  if (abs < 1e-6) return `${sign}${(abs * 1e9).toFixed(2)} nA`;
  if (abs < 1e-3) return `${sign}${(abs * 1e6).toFixed(2)} µA`;
  if (abs < 1) return `${sign}${(abs * 1e3).toFixed(2)} mA`;
  if (abs < 1e4) return `${sign}${abs.toFixed(2)} A`;
  return `${sign}${abs.toExponential(2)} A`;
}

/**
 * Formats saturation current Is nicely for controls.
 */
export function formatSaturationCurrent(isA: number): string {
  return formatCurrentSI(isA);
}
