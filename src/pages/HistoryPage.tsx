import React, { useState } from 'react';
import { motion } from 'motion/react';
import { History, Sparkles } from 'lucide-react';

interface ImageCardProps {
  src: string;
  alt: string;
  caption: string;
  era: string;
}

const ArchivalImage: React.FC<ImageCardProps> = ({ src, alt, caption, era }) => {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="rounded-xl overflow-hidden bg-[#0b1222] border border-slate-800 flex flex-col">
      <div className="aspect-[4/3] w-full bg-[#060913] overflow-hidden">
        {!failed ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-950 text-slate-400">
            <History className="w-8 h-8 text-cyan-400 mb-2" />
            <span className="text-xs font-mono">{era}</span>
            <span className="text-sm text-slate-300 mt-1">{alt}</span>
          </div>
        )}
      </div>
      <figcaption className="p-4 space-y-1 border-t border-slate-800/80">
        <div className="text-xs font-mono text-cyan-400">{era}</div>
        <p className="text-xs text-slate-300 leading-relaxed">{caption}</p>
      </figcaption>
    </figure>
  );
};

const TIMELINE_EVENTS = [
  {
    year: '1874',
    scientist: 'Karl Ferdinand Braun',
    title: 'First Observation of Semiconductor Rectification',
    detail:
      'German physicist Karl Ferdinand Braun discovered that electrical conduction across a metal point-contact on galena (lead sulfide) and pyrite crystals depended on current polarity, violating Ohm’s linear law.',
  },
  {
    year: '1901–1906',
    scientist: 'Jagadish Chandra Bose & G. W. Pickard',
    title: 'Crystal Radio Detectors',
    detail:
      'Bose patented the galena point-contact detector for millimeter waves in 1901, and Pickard patented the silicon cat’s-whisker detector in 1906—bringing solid-state rectifiers into early wireless receivers.',
  },
  {
    year: '1939–1940',
    scientist: 'Russell S. Ohl (Bell Telephone Laboratories)',
    title: 'Accidental Discovery of the Silicon P-N Junction',
    detail:
      'While studying ultra-pure silicon ingots for radar microwave detectors, Ohl tested a cracked silicon rod that generated nearly 0.5 V when illuminated by a desk lamp. Trace impurities (boron on one side, phosphorus on the other) had naturally formed the first P-N junction.',
  },
  {
    year: '1941–1945',
    scientist: 'MIT Rad Lab, Purdue & Bell Labs Teams',
    title: 'WWII Radar Crystal Rectifier Program',
    detail:
      'Wartime demand for high-frequency microwave radar receivers drove systematic purification and doping of silicon and germanium, turning empirical crystal alchemy into reproducible semiconductor metallurgy.',
  },
  {
    year: '1947',
    scientist: 'John Bardeen, Walter Brattain & William Shockley',
    title: 'Invention of the Point-Contact Transistor',
    detail:
      'Building directly on Bell Labs’ P-N junction and surface-state studies, Bardeen and Brattain demonstrated solid-state amplification in germanium in December 1947.',
  },
  {
    year: '1949',
    scientist: 'William Shockley',
    title: 'Theory of P-N Junctions & Exponential Diode Law',
    detail:
      'Shockley published his seminal Bell System Technical Journal paper deriving minority-carrier injection, the depletion approximation, and the ideal diode equation I = Is(e^(Vd/nVT) − 1).',
  },
  {
    year: '1954',
    scientist: 'Daryl Chapin, Calvin Fuller & Gerald Pearson',
    title: 'First Practical Silicon Solar Cell',
    detail:
      'Using controlled boron diffusion into n-type silicon wafers at Bell Labs, researchers fabricated a P-N junction solar battery achieving 6% conversion efficiency.',
  },
  {
    year: '1959–1962',
    scientist: 'Jean Hoerni, Robert Noyce & Nick Holonyak Jr.',
    title: 'Planar Silicon Process & Visible LEDs',
    detail:
      'Hoerni’s oxide-masked planar process enabled integrated circuits (Noyce & Kilby), while Holonyak demonstrated the first visible-spectrum GaAsP P-N junction LED in 1962.',
  },
];

export const HistoryPage: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12"
    >
      {/* Header */}
      <header className="space-y-3 pb-8 border-b border-slate-800/80">
        <p className="text-xs font-mono text-cyan-400">Archival Monograph · Semiconductor Heritage</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
          History and Discovery of the PN Junction
        </h1>
        <p className="text-base text-slate-300 leading-relaxed max-w-3xl">
          From nineteenth-century mineral crystals to Russell Ohl’s fateful cracked silicon ingot at Bell Labs in 1940,
          the discovery of the P-N junction launched the solid-state electronics revolution.
        </p>
      </header>

      {/* Chapter 1: Early Rectification & Russell Ohl */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <article className="rounded-xl bg-[#0b1222] border border-slate-800 p-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">
              Early Research into Semiconductor Rectification
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Long before quantum band theory existed, nineteenth-century physicists noticed that metallic contacts on
              sulfide minerals behaved asymmetrically. In <strong className="text-white font-medium">1874</strong>, Karl
              Ferdinand Braun documented unidirectional conduction in galena crystals. By the 1900s, Jagadish Chandra
              Bose and Greenleaf Whittier Pickard turned these mineral contacts into{' '}
              <strong className="text-white font-medium">cat’s-whisker detectors</strong> for early wireless telegraphy.
            </p>
            <p className="text-sm text-slate-300 leading-relaxed">
              However, early crystal detectors were notoriously finicky: operators had to poke around the mineral surface
              with a springy wire to find a sensitive spot, leading vacuum tubes to dominate radio during the 1920s and
              1930s—until ultra-high-frequency radar pushed vacuum tubes past their transit-time limits.
            </p>
          </article>

          <article className="rounded-xl bg-[#0b1222] border border-cyan-500/30 p-6 space-y-3">
            <div className="flex items-center gap-2 text-cyan-300">
              <Sparkles className="w-4 h-4" />
              <h2 className="font-display text-xl font-semibold text-white">
                Russell Ohl &amp; the 1940 Silicon P-N Junction Discovery
              </h2>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Seeking reliable microwave rectifiers at Bell Telephone Laboratories in Holmdel, New Jersey,{' '}
              <strong className="text-white font-medium">Russell S. Ohl</strong> pushed chemists Jack Scaff and Henry
              Theurer to melt and slowly solidify the purest commercial silicon available. On{' '}
              <strong className="text-white font-medium">February 23, 1940</strong>, Ohl examined a dark silicon ingot
              with a visible fracture line down its center.
            </p>
            <p className="text-sm text-slate-300 leading-relaxed">
              When he shone a flashlight onto the crack while connected to a voltmeter, the needle jumped nearly{' '}
              <span className="font-mono text-cyan-300">0.5 V</span>—far higher than any known thermocouple effect. Scaff
              and Theurer later showed that trace boron impurities had segregated to one half of the freezing melt (creating{' '}
              <span className="text-purple-300 font-medium">P-type</span> silicon) while phosphorus had concentrated in
              the other half (creating <span className="text-sky-300 font-medium">N-type</span> silicon). Ohl had
              discovered both the first intentional <strong className="text-white font-medium">P-N junction</strong> and
              the silicon photovoltaic cell in a single stroke.
            </p>
          </article>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <ArchivalImage
            src="/src/assets/images/history_russell_ohl_silicon_1797249259823.jpg"
            alt="1940s semiconductor researcher testing a polycrystalline silicon rod ingot with copper leads and galvanometer"
            era="February 1940 · Bell Telephone Laboratories"
            caption="Reconstruction of Russell Ohl’s bench setup examining a polycrystalline silicon ingot with copper test leads and a laboratory galvanometer."
          />
          <ArchivalImage
            src="/src/assets/images/history_crystal_rectifier_1797249260619.jpg"
            alt="Early galena crystal cat-whisker rectifier detector with brass binding posts"
            era="1906–1925 · Early Crystal Detectors"
            caption="Precursor point-contact galena crystal rectifier, whose erratic performance motivated the search for bulk semiconductor junctions."
          />
        </div>
      </section>

      {/* Chapter 2: 1940s Context & Modern Evolution */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
          <ArchivalImage
            src="/src/assets/images/history_bell_labs_semiconductor_1797249260599.jpg"
            alt="1940s electronics laboratory bench with cathode-ray oscilloscope and micromanipulator probes"
            era="1945–1949 · Solid-State Physics Era"
            caption="Mid-century Bell Labs test bench with oscilloscope diagnostics and precision micromanipulator probes used to characterize semiconductor junctions."
          />
          <ArchivalImage
            src="/src/assets/images/history_modern_wafer_1797249260150.jpg"
            alt="Modern polished silicon semiconductor wafer with integrated circuit dies"
            era="Modern Microelectronics"
            caption="Today’s monocrystalline silicon wafers pack billions of microscopic PN junctions into nanoscale transistors, LEDs, and power diodes."
          />
        </div>

        <div className="lg:col-span-7 space-y-6">
          <article className="rounded-xl bg-[#0b1222] border border-slate-800 p-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">
              The 1940s Semiconductor Crucible &amp; Shockley’s Theory
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Following Ohl’s discovery, wartime radar initiatives at Bell Labs, Purdue University (led by Karl
              Lark-Horovitz), and the MIT Radiation Laboratory transformed silicon and germanium metallurgy. Researchers
              mastered zone refining and controlled impurity doping, producing rugged 1N21/1N23 silicon radar diodes.
            </p>
            <p className="text-sm text-slate-300 leading-relaxed">
              In December 1947, John Bardeen and Walter Brattain demonstrated the point-contact transistor. Two years
              later, in <strong className="text-white font-medium">1949</strong>, William Shockley published his
              landmark mathematical model of the P-N junction—explaining minority-carrier injection across a depletion
              layer and deriving the exponential I-V equation still taught in every engineering curriculum today.
            </p>
          </article>

          <article className="rounded-xl bg-[#0b1222] border border-slate-800 p-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">
              Importance in Modern Electronics
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Every integrated circuit, microprocessor, LED display, laser diode, and solar panel relies on engineered P-N
              junctions. Even a modern MOSFET transistor uses back-to-back P-N junctions between source, body, and drain
              to isolate channels and control billions of switching operations per second.
            </p>
          </article>

          {/* Historical Timeline */}
          <div className="rounded-xl bg-[#0b1222] border border-slate-800 p-6 space-y-5">
            <h2 className="font-display text-xl font-semibold text-white">Chronological Discovery Timeline</h2>
            <div className="space-y-4">
              {TIMELINE_EVENTS.map((ev) => (
                <div
                  key={ev.year}
                  className="p-4 rounded-lg bg-[#060913] border border-slate-800/90 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="text-cyan-400 font-semibold">{ev.year}</span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-amber-300">{ev.scientist}</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-white">{ev.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{ev.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  );
};
