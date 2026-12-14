import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  LogarithmicScale,
  Tooltip,
  Legend,
  Filler,
  type ChartConfiguration,
  type Plugin,
} from 'chart.js';
import { ZoomIn, ZoomOut, RotateCcw, Info } from 'lucide-react';
import {
  computeShockleyCurrentA,
  formatCurrentSI,
  type DiodeParameters,
  type DiodeState,
} from '../physics/diodeModel';

Chart.register(LineController, LineElement, PointElement, LinearScale, LogarithmicScale, Tooltip, Legend, Filler);

interface IVCurveChartProps {
  params: DiodeParameters;
  diodeState: DiodeState;
}

type ViewPreset = 'full' | 'knee' | 'reverse';
type ScaleMode = 'linear' | 'log';

interface PointXY {
  x: number;
  y: number;
  rawCurrentA: number;
}

export const IVCurveChart: React.FC<IVCurveChartProps> = ({ params, diodeState }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  const [viewPreset, setViewPreset] = useState<ViewPreset>('full');
  const [scaleMode, setScaleMode] = useState<ScaleMode>('linear');
  const [xRange, setXRange] = useState<{ min: number; max: number }>({ min: -5, max: 5 });
  const [yMaxLinearMA, setYMaxLinearMA] = useState<number>(50);

  // Sync preset selection to X/Y bounds
  const applyPreset = (preset: ViewPreset) => {
    setViewPreset(preset);
    if (preset === 'full') {
      setXRange({ min: -5, max: 5 });
      setYMaxLinearMA(50);
    } else if (preset === 'knee') {
      setXRange({ min: -0.2, max: 1.15 });
      setYMaxLinearMA(35);
    } else if (preset === 'reverse') {
      setXRange({ min: -5, max: 0.2 });
      setYMaxLinearMA(0.005); // 5 uA scale for inspecting reverse current
    }
  };

  // Smooth zoom around center of X range
  const handleZoom = (factor: number) => {
    setXRange((prev) => {
      const center = (prev.min + prev.max) / 2;
      const halfSpan = Math.max(0.15, Math.min(5.0, ((prev.max - prev.min) / 2) * factor));
      let min = center - halfSpan;
      let max = center + halfSpan;
      if (min < -5) {
        max += -5 - min;
        min = -5;
      }
      if (max > 5) {
        min -= max - 5;
        max = 5;
      }
      return {
        min: Math.max(-5, Number(min.toFixed(2))),
        max: Math.min(5, Number(max.toFixed(2))),
      };
    });
    if (scaleMode === 'linear') {
      setYMaxLinearMA((prev) => {
        const next = prev * factor;
        return Math.max(0.0001, Math.min(250, next));
      });
    }
  };

  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.18 : 0.85;
    handleZoom(factor);
  };

  // Generate high-resolution curve points across [-5V, +5V]
  const curveData = useMemo(() => {
    const reversePts: PointXY[] = [];
    const forwardPts: PointXY[] = [];

    const yClipMaxMA = yMaxLinearMA * 1.15;
    const yClipMinMA = viewPreset === 'reverse' ? -yMaxLinearMA : -Math.max(5, yMaxLinearMA * 0.25);

    const sampleVoltage = (v: number): PointXY => {
      const iA = computeShockleyCurrentA(
        v,
        params.saturationCurrentA,
        params.idealityFactor,
        diodeState.thermalVoltageV
      );
      if (scaleMode === 'log') {
        // Log10(|I| in Amperes), floored at 1e-15 A so log scale stays finite
        const magA = Math.max(1e-15, Math.abs(iA));
        return { x: Number(v.toFixed(4)), y: magA, rawCurrentA: iA };
      }
      const iMA = iA * 1000;
      const clampedMA = Math.max(yClipMinMA, Math.min(yClipMaxMA, iMA));
      return { x: Number(v.toFixed(4)), y: clampedMA, rawCurrentA: iA };
    };

    // Dense sampling in reverse [-5 .. 0]
    for (let v = -5.0; v <= 0.0001; v += 0.1) {
      reversePts.push(sampleVoltage(Math.min(0, v)));
    }

    // Extra dense sampling around forward knee [0 .. 1.4] + [1.4 .. 5.0]
    for (let v = 0; v <= 1.4; v += 0.025) {
      forwardPts.push(sampleVoltage(v));
    }
    for (let v = 1.5; v <= 5.0001; v += 0.1) {
      forwardPts.push(sampleVoltage(Math.min(5, v)));
    }

    // Operating point
    const opRawA = diodeState.currentA;
    let opY: number;
    if (scaleMode === 'log') {
      opY = Math.max(1e-15, Math.abs(opRawA));
    } else {
      opY = Math.max(yClipMinMA, Math.min(yClipMaxMA, opRawA * 1000));
    }

    return {
      reversePts,
      forwardPts,
      operatingPt: {
        x: diodeState.voltageV,
        y: opY,
        rawCurrentA: opRawA,
      },
      yMinLinearMA: yClipMinMA,
      yClipMaxMA,
      isClipped: scaleMode === 'linear' && opRawA * 1000 > yClipMaxMA,
    };
  }, [
    params.saturationCurrentA,
    params.idealityFactor,
    diodeState.thermalVoltageV,
    diodeState.voltageV,
    diodeState.currentA,
    scaleMode,
    yMaxLinearMA,
    viewPreset,
  ]);

  // Ref for crosshair plugin to read latest operating point without recreating Chart
  const opRef = useRef(curveData.operatingPt);
  opRef.current = curveData.operatingPt;

  const crosshairPlugin: Plugin<'line'> = useMemo(
    () => ({
      id: 'operatingPointCrosshair',
      afterDatasetsDraw(chart) {
        const { ctx, chartArea, scales } = chart;
        if (!chartArea || !scales.x || !scales.y) return;
        const xVal = opRef.current.x;
        const yVal = opRef.current.y;
        const px = scales.x.getPixelForValue(xVal);
        const py = scales.y.getPixelForValue(yVal);

        ctx.save();
        ctx.beginPath();
        ctx.rect(chartArea.left, chartArea.top, chartArea.right - chartArea.left, chartArea.bottom - chartArea.top);
        ctx.clip();

        // Zero axes lines
        const zeroX = scales.x.getPixelForValue(0);
        if (zeroX >= chartArea.left && zeroX <= chartArea.right) {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(zeroX, chartArea.top);
          ctx.lineTo(zeroX, chartArea.bottom);
          ctx.stroke();
        }
        if (scales.y.type === 'linear') {
          const zeroY = scales.y.getPixelForValue(0);
          if (zeroY >= chartArea.top && zeroY <= chartArea.bottom) {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(chartArea.left, zeroY);
            ctx.lineTo(chartArea.right, zeroY);
            ctx.stroke();
          }
        }

        // Dashed crosshair to operating point
        if (px >= chartArea.left && px <= chartArea.right) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(px, chartArea.top);
          ctx.lineTo(px, chartArea.bottom);
          ctx.stroke();

          if (py >= chartArea.top && py <= chartArea.bottom) {
            ctx.beginPath();
            ctx.moveTo(chartArea.left, py);
            ctx.lineTo(chartArea.right, py);
            ctx.stroke();
          }
          ctx.setLineDash([]);
        }
        ctx.restore();
      },
    }),
    []
  );

  // Initialize Chart.js instance once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const config: ChartConfiguration<'line', PointXY[]> = {
      type: 'line',
      data: {
        datasets: [
          {
            label: 'Reverse Bias (V < 0)',
            data: curveData.reversePts,
            borderColor: '#a855f7',
            backgroundColor: 'rgba(168, 85, 247, 0.14)',
            borderWidth: 2.5,
            pointRadius: 0,
            pointHoverRadius: 4,
            tension: 0.25,
            fill: false,
          },
          {
            label: 'Forward Bias (V ≥ 0)',
            data: curveData.forwardPts,
            borderColor: '#22d3ee',
            backgroundColor: 'rgba(34, 211, 238, 0.14)',
            borderWidth: 2.5,
            pointRadius: 0,
            pointHoverRadius: 4,
            tension: 0.2,
            fill: false,
          },
          {
            label: 'Operating Point',
            data: [curveData.operatingPt],
            borderColor: '#ffffff',
            backgroundColor: '#f97316',
            borderWidth: 2.5,
            pointRadius: 7,
            pointHoverRadius: 9,
            showLine: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 180,
        },
        interaction: {
          mode: 'nearest',
          intersect: false,
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            align: 'end',
            labels: {
              color: '#cbd5e1',
              boxWidth: 12,
              boxHeight: 12,
              usePointStyle: true,
              font: {
                family: "'Plus Jakarta Sans', sans-serif",
                size: 11,
              },
            },
          },
          tooltip: {
            backgroundColor: 'rgba(9, 14, 28, 0.96)',
            borderColor: 'rgba(56, 189, 248, 0.4)',
            borderWidth: 1,
            titleColor: '#f8fafc',
            bodyColor: '#cbd5e1',
            padding: 10,
            titleFont: {
              family: "'IBM Plex Mono', monospace",
              size: 12,
            },
            bodyFont: {
              family: "'IBM Plex Mono', monospace",
              size: 12,
            },
            callbacks: {
              title: (items) => {
                if (!items.length) return '';
                const pt = items[0].raw as PointXY;
                return `Vd = ${pt.x >= 0 ? '+' : ''}${pt.x.toFixed(2)} V`;
              },
              label: (item) => {
                const pt = item.raw as PointXY;
                return ` ${item.dataset.label}: ${formatCurrentSI(pt.rawCurrentA)}`;
              },
            },
          },
        },
        scales: {
          x: {
            type: 'linear',
            min: xRange.min,
            max: xRange.max,
            title: {
              display: true,
              text: 'Diode Voltage Vd (V)',
              color: '#94a3b8',
              font: {
                family: "'IBM Plex Mono', monospace",
                size: 11,
              },
            },
            grid: {
              color: 'rgba(148, 163, 184, 0.12)',
            },
            ticks: {
              color: '#94a3b8',
              font: {
                family: "'IBM Plex Mono', monospace",
                size: 10,
              },
            },
          },
          y: {
            type: 'linear',
            min: curveData.yMinLinearMA,
            max: yMaxLinearMA,
            title: {
              display: true,
              text: 'Current I (mA)',
              color: '#94a3b8',
              font: {
                family: "'IBM Plex Mono', monospace",
                size: 11,
              },
            },
            grid: {
              color: 'rgba(148, 163, 184, 0.12)',
            },
            ticks: {
              color: '#94a3b8',
              font: {
                family: "'IBM Plex Mono', monospace",
                size: 10,
              },
              callback: (val) => {
                const num = Number(val);
                if (Math.abs(num) < 0.01 && num !== 0) return num.toExponential(1);
                return num.toFixed(num >= 10 || num <= -10 ? 0 : 2);
              },
            },
          },
        },
      },
      plugins: [crosshairPlugin],
    };

    chartRef.current = new Chart(ctx, config);

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update datasets, axes, and scale mode smoothly whenever state changes
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    chart.data.datasets[0].data = curveData.reversePts;
    chart.data.datasets[1].data = curveData.forwardPts;
    chart.data.datasets[2].data = [curveData.operatingPt];
    // Color operating marker according to active bias regime
    const opDataset = chart.data.datasets[2] as { backgroundColor: string; borderColor: string };
    opDataset.backgroundColor =
      diodeState.regime === 'forward' ? '#22d3ee' : diodeState.regime === 'reverse' ? '#a855f7' : '#f97316';
    opDataset.borderColor = '#ffffff';

    const xScale = chart.options.scales?.x as { min?: number; max?: number };
    if (xScale) {
      xScale.min = xRange.min;
      xScale.max = xRange.max;
    }

    if (scaleMode === 'log') {
      chart.options.scales!.y = {
        type: 'logarithmic',
        min: 1e-13,
        max: 1e4,
        title: {
          display: true,
          text: 'Magnitude |I| (A, log scale)',
          color: '#94a3b8',
          font: {
            family: "'IBM Plex Mono', monospace",
            size: 11,
          },
        },
        grid: {
          color: 'rgba(148, 163, 184, 0.12)',
        },
        ticks: {
          color: '#94a3b8',
          font: {
            family: "'IBM Plex Mono', monospace",
            size: 10,
          },
          callback: (val) => {
            const num = Number(val);
            const exp = Math.log10(num);
            if (Number.isInteger(exp)) return `10^${exp}`;
            return '';
          },
        },
      };
    } else {
      chart.options.scales!.y = {
        type: 'linear',
        min: curveData.yMinLinearMA,
        max: yMaxLinearMA,
        title: {
          display: true,
          text: viewPreset === 'reverse' ? 'Reverse Current I (mA)' : 'Current I (mA)',
          color: '#94a3b8',
          font: {
            family: "'IBM Plex Mono', monospace",
            size: 11,
          },
        },
        grid: {
          color: 'rgba(148, 163, 184, 0.12)',
        },
        ticks: {
          color: '#94a3b8',
          font: {
            family: "'IBM Plex Mono', monospace",
            size: 10,
          },
          callback: (val) => {
            const num = Number(val);
            if (Math.abs(num) < 0.01 && num !== 0) return num.toExponential(1);
            return num.toFixed(Math.abs(num) >= 10 ? 0 : 2);
          },
        },
      };
    }

    chart.update('none');
  }, [curveData, xRange, yMaxLinearMA, scaleMode, viewPreset, diodeState.regime]);

  return (
    <div className="flex flex-col h-full rounded-xl bg-[#0b1222]/90 border border-slate-800/90 p-4">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
        <div>
          <h2 className="font-display text-base font-semibold text-white">Real-Time I–V Characteristics</h2>
          <p className="text-xs font-mono text-slate-400 tabular-nums mt-0.5">
            Operating Point: ({diodeState.voltageV >= 0 ? '+' : ''}
            {diodeState.voltageV.toFixed(2)} V, {formatCurrentSI(diodeState.currentA)})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* View Presets */}
          <div className="flex items-center bg-[#060913] border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => applyPreset('full')}
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                viewPreset === 'full' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Full ±5V
            </button>
            <button
              type="button"
              onClick={() => applyPreset('knee')}
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                viewPreset === 'knee' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Forward Knee
            </button>
            <button
              type="button"
              onClick={() => applyPreset('reverse')}
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                viewPreset === 'reverse' ? 'bg-purple-500/20 text-purple-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Reverse
            </button>
          </div>

          {/* Linear vs Log toggle */}
          <button
            type="button"
            onClick={() => setScaleMode((m) => (m === 'linear' ? 'log' : 'linear'))}
            className={`px-2.5 py-1 text-[11px] font-mono rounded-lg border transition-colors whitespace-nowrap ${
              scaleMode === 'log'
                ? 'bg-blue-500/20 border-blue-500/50 text-blue-200'
                : 'bg-[#060913] border-slate-800 text-slate-300 hover:text-white'
            }`}
            title="Toggle between Linear (mA) and Logarithmic |I| scale"
          >
            {scaleMode === 'log' ? 'Log |I|' : 'Linear'}
          </button>

          {/* Zoom Controls */}
          <div className="flex items-center gap-0.5 bg-[#060913] border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => handleZoom(0.75)}
              className="p-1 text-slate-300 hover:text-cyan-300 rounded"
              title="Zoom In"
              aria-label="Zoom In I-V Graph"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(1.33)}
              className="p-1 text-slate-300 hover:text-cyan-300 rounded"
              title="Zoom Out"
              aria-label="Zoom Out I-V Graph"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyPreset('full')}
              className="p-1 text-slate-300 hover:text-white rounded"
              title="Reset Graph Zoom"
              aria-label="Reset Graph Zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Chart Canvas Area */}
      <div className="relative flex-1 min-h-[290px] mt-3" onWheel={handleWheelZoom}>
        <canvas ref={canvasRef} />
        {curveData.isClipped && (
          <div className="pointer-events-none absolute top-9 left-14 px-2 py-0.5 rounded bg-cyan-950/90 border border-cyan-500/40 text-[11px] font-mono text-cyan-200">
            Off-scale ({formatCurrentSI(diodeState.currentA)}) — switch to Log |I| to inspect full range
          </div>
        )}
      </div>

      {/* Idealized Model Notice */}
      <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-start gap-2 text-[11px] text-slate-400 leading-relaxed">
        <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
        <span>
          <strong className="text-slate-300 font-medium">Idealized Shockley Model:</strong>{' '}
          <span className="font-mono text-slate-300">I = Iₛ(e^(Vd / nVT) − 1)</span>. Scroll or use zoom controls to
          inspect the knee or reverse saturation region. Real Zener/avalanche breakdown is omitted.
        </span>
      </div>
    </div>
  );
};
