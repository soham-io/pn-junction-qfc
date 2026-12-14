import React from 'react';
import { motion } from 'motion/react';
import teamMembersMarkdown from '../data/team-members.md?raw';

export interface TeamMember {
  number: number;
  photoSlot: string;
  name: string;
  prn: string;
  role: string;
}

const PHOTO_SLOT_BY_MEMBER: Record<number, string> = {
  1: 'professor',
  2: 'member-1',
  3: 'member-2',
  4: 'member-3',
};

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

function parseTeamMembers(markdown: string): TeamMember[] {
  const headings = [...markdown.matchAll(/^## Team Member (\d+)[ \t]*$/gm)];
  if (headings.length === 0) {
    console.error('No team member sections found in src/data/team-members.md.');
    return [];
  }

  const seenNumbers = new Set<number>();
  const members: TeamMember[] = [];

  headings.forEach((heading, index) => {
    const number = Number(heading[1]);
    const photoSlot = PHOTO_SLOT_BY_MEMBER[number];
    if (!Number.isSafeInteger(number) || !photoSlot || seenNumbers.has(number)) {
      console.error(`Ignoring unsupported or duplicate team member section: ${heading[0]}.`);
      return;
    }
    seenNumbers.add(number);

    const start = (heading.index ?? 0) + heading[0].length;
    const end = headings[index + 1]?.index ?? markdown.length;
    const section = markdown.slice(start, end);
    const fields = new Map<string, string>();
    let hasMalformedField = false;

    for (const line of section.split(/\r?\n/)) {
      const fieldMatch = line.match(/^[ \t]*-[ \t]+(Name|PRN|Role):[ \t]*(.*?)[ \t]*$/);
      if (!fieldMatch) continue;

      const [, field, value] = fieldMatch;
      if (!value.trim() || fields.has(field)) {
        hasMalformedField = true;
        break;
      }
      fields.set(field, value.trim());
    }

    const name = fields.get('Name');
    const prn = fields.get('PRN');
    const role = fields.get('Role');
    if (hasMalformedField || !name || !prn || !role) {
      console.error(`Ignoring incomplete or malformed section: ${heading[0]}.`);
      return;
    }

    members.push({ number, photoSlot, name, prn, role });
  });

  return members;
}

const TEAM_MEMBERS = parseTeamMembers(teamMembersMarkdown);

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
        {TEAM_MEMBERS.map((member) => {
          const portraitSrc = resolveSlotImage(member.photoSlot);
          return (
            <div
              key={member.number}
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
                  <div className="text-xs font-mono text-slate-500">Team Member {member.number}</div>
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
