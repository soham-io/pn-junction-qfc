import React from 'react';
import { motion } from 'motion/react';

export interface TeamMember {
  id: string;
  slotFolder: string;
  name: string;
  prn: string;
  role: string;
}

// Automatically resolves any image dropped into /src/assets/team/<slot>/
const slotAssets = import.meta.glob('/src/assets/team/**/*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

function resolveSlotImage(slotFolder: string): string | null {
  const prefix = `/src/assets/team/${slotFolder}/`;
  const matches = Object.entries(slotAssets).filter(([path]) => path.startsWith(prefix));

  // Prefer user-provided raster image (.jpg, .jpeg, .png, .webp) over .svg placeholder
  const rasterMatch = matches.find(([path]) => !path.toLowerCase().endsWith('.svg'));
  if (rasterMatch) return rasterMatch[1];

  // Fallback to the folder's .svg slot placeholder
  const svgMatch = matches.find(([path]) => path.toLowerCase().endsWith('.svg'));
  return svgMatch ? svgMatch[1] : null;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'professor',
    slotFolder: 'professor',
    name: 'Prof. Dr. Kiran Madhale',
    prn: 'Jaruri Nahi !',
    role: 'Guidance, Evaluator.',
  },
  {
    id: 'member-1',
    slotFolder: 'member-1',
    name: 'Soham Patel',
    prn: '265100087',
    role: 'Member',
  },
  {
    id: 'member-2',
    slotFolder: 'member-2',
    name: 'Aditya Kajjewad',
    prn: '265100090',
    role: 'Member',
  },
  {
    id: 'member-3',
    slotFolder: 'member-3',
    name: 'Shreyash Kadam',
    prn: '265100085',
    role: 'Member',
  },
];

export const TeamPage: React.FC = () => {
  const groupPhotoSrc = resolveSlotImage('group-photo');

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8"
    >
      {/* Static Presentation Header */}
      <header className="rounded-xl bg-[#0b1222]/85 border border-slate-800/80 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <p className="text-xs font-mono text-cyan-400">Engineering Project Contributors !</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">Our Team</h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            A team driven by collaboration, shared learning, and a common vision. With the valuable guidance and
            mentorship of our professor, each member contributes their skills, ideas, and efforts towards planning,
            developing, and successfully completing the project. Together, we turn knowledge into practical solutions
            through teamwork, dedication, and continuous learning.
          </p>
        </div>

        {/* Display-Only Group Photograph (Slot: /src/assets/team/group-photo/) */}
        <div className="lg:col-span-5">
          <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#060913] border border-slate-800 flex items-center justify-center">
            {groupPhotoSrc && (
              <img src={groupPhotoSrc} alt="Our Project Team" className="w-full h-full object-cover" />
            )}
          </div>
        </div>
      </header>

      {/* Static Display-Only Profile Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {TEAM_MEMBERS.map((member, index) => {
          const portraitSrc = resolveSlotImage(member.slotFolder);
          return (
            <div
              key={member.id}
              className="rounded-xl bg-[#0b1222] border border-slate-800 overflow-hidden flex flex-col justify-between"
            >
              {/* Display-Only Member Photograph (Slot: /src/assets/team/<slotFolder>/) */}
              <div className="relative aspect-square bg-[#060913] border-b border-slate-800 flex items-center justify-center overflow-hidden">
                {portraitSrc && (
                  <img src={portraitSrc} alt={member.name} className="w-full h-full object-cover" />
                )}
              </div>

              {/* Display-Only Member Details */}
              <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-slate-500">Team Member {index + 1}</div>
                  <h2 className="font-display text-lg font-semibold text-white truncate">{member.name}</h2>
                  <div className="text-xs font-mono text-cyan-300 tabular-nums">PRN: {member.prn}</div>
                  <p className="text-sm text-slate-300">{member.role}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};
