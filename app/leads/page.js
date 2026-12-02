'use client';

import { useState, useEffect, useRef } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from 'framer-motion';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CursorGrid from '@/components/CursorGrid';
import { 
  supabaseClient, 
  defaultMembersData, 
  defaultAvatar, 
  getRoleAcronym,
  getRoleFullTitle,
  formatBadgeNameLines,
  getSidebarInitials,
  getDepartmentName,
  sortMembersByIdNumber
} from '@/lib/db';

// Helper for instant, non-blocking member lookup across memory, localStorage and fallback
export function findMemberById(id, currentMembers = []) {
  if (!id) return null;
  const cleanId = id.toLowerCase().trim();

  // 1. Search current in-memory members
  if (currentMembers && currentMembers.length > 0) {
    const found = currentMembers.find(m => m.id && m.id.toLowerCase() === cleanId);
    if (found) return found;
  }

  // 2. Search local storage cache immediately
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('iedc_directory_data_v2');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const found = parsed.find(m => m.id && m.id.toLowerCase() === cleanId);
          if (found) return found;
        }
      }
    } catch (e) {}
  }

  // 3. Search default fallback list
  return defaultMembersData.find(m => m.id && m.id.toLowerCase() === cleanId) || null;
}

export default function MeetLeadsPage() {
  const [members, setMembers] = useState(defaultMembersData);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedMember, setSelectedMember] = useState(null);

  // 1. Instant Cache Hydration & Immediate Hash Pop-Up
  useEffect(() => {
    let initialMembers = defaultMembersData;
    const stored = localStorage.getItem('iedc_directory_data_v2');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.length > 0) {
          initialMembers = parsed;
          setMembers(parsed);
        }
      } catch (err) {}
    }

    // Instant resolution on mount (<1ms)
    const hash = window.location.hash.replace(/^#/, '').trim();
    if (hash && hash !== '/admin') {
      const immediateMatch = findMemberById(hash, initialMembers);
      if (immediateMatch) {
        setSelectedMember(immediateMatch);
      }
    }

    // Background asynchronous Supabase sync (does NOT block modal pop-up)
    async function syncSupabase() {
      try {
        const { data, error } = await supabaseClient.from('members').select('*');
        if (error) throw error;

        if (data && data.length > 0) {
          const mapped = data.map(item => {
            const member = { ...item, sidebarRole: item.sidebar_role };
            delete member.sidebar_role;
            return member;
          });
          setMembers(mapped);
          localStorage.setItem('iedc_directory_data_v2', JSON.stringify(mapped));

          // If hash is still active, ensure modal has the latest updated data
          const currentHash = window.location.hash.replace(/^#/, '').trim();
          if (currentHash && currentHash !== '/admin') {
            const freshMatch = mapped.find(m => m.id && m.id.toLowerCase() === currentHash.toLowerCase());
            if (freshMatch) {
              setSelectedMember(freshMatch);
            }
          }
        }
      } catch (e) {
        console.warn("Supabase background sync unavailable. Operating on local storage database.");
      }
    }

    syncSupabase();
  }, []);

  // 2. High-speed hashchange listener
  useEffect(() => {
    function handleHashRoute() {
      const hash = window.location.hash.replace(/^#/, '').trim();
      if (!hash || hash === '/admin') {
        setSelectedMember(null);
        return;
      }

      const match = findMemberById(hash, members);
      if (match) {
        setSelectedMember(match);
      } else {
        // Fast targeted fetch from Supabase if not present in local cache
        supabaseClient
          .from('members')
          .select('*')
          .ilike('id', hash)
          .single()
          .then(({ data }) => {
            if (data) {
              const member = { ...data, sidebarRole: data.sidebar_role };
              delete member.sidebar_role;
              setSelectedMember(member);
              setMembers(prev => {
                const exists = prev.some(m => m.id.toLowerCase() === member.id.toLowerCase());
                return exists ? prev : [member, ...prev];
              });
            }
          })
          .catch(() => {});
      }
    }

    window.addEventListener('hashchange', handleHashRoute);
    return () => window.removeEventListener('hashchange', handleHashRoute);
  }, [members]);

  const closeModal = () => {
    setSelectedMember(null);
    if (typeof window !== 'undefined' && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  // Filter & Search logic
  const filteredMembers = members.filter(member => {
    if (member.status === 'inactive') return false;

    const matchesFilter = activeFilter === 'all' || member.tier === activeFilter;
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = 
      member.name.toLowerCase().includes(query) ||
      member.role.toLowerCase().includes(query) ||
      (member.skills && member.skills.some(skill => skill.toLowerCase().includes(query)));

    return matchesFilter && matchesSearch;
  });

  const leadershipMembers = filteredMembers.filter(m => m.tier === 'leadership').sort(sortMembersByIdNumber);
  const coreMembers = filteredMembers.filter(m => m.tier === 'core').sort(sortMembersByIdNumber);
  const memberTiers = filteredMembers.filter(m => m.tier === 'member').sort(sortMembersByIdNumber);

  return (
    <>
      <Navbar currentYear="2026-27" />

      {/* Interactive WebGL CursorGrid Background */}
      <div className="leads-page-bg">
        <CursorGrid
          cellSize={60}
          color="#ffffff"
          highlight="area"
          gridStyle="lines"
          radius={140}
          holdTime={400}
          fadeDuration={800}
          fillOpacity={0.06}
          gridOpacity={0.08}
          spotlight={0.6}
          clickPulse
        />
        <div className="leads-blob leads-blob-1" />
        <div className="leads-blob leads-blob-2" />
        <div className="leads-blob leads-blob-3" />
      </div>

      <main className="profile-container" id="publicView" style={{ paddingTop: "2.5rem" }}>
        {/* Header */}
        <header className="profile-header">
          <h1>Innovators Directory</h1>
          <p className="subtitle">Meet the minds behind the mission at IEDC SIAS</p>
        </header>


        {/* Controls (Search & Filters) */}
        <div className="controls-wrapper">
          <div className="search-box-container">
            <input 
              type="text" 
              id="searchInput" 
              className="search-input" 
              placeholder="Search by name, role or skill..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-search"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          </div>
          <div className="filter-tabs" id="filterTabs">
            <button 
              className={`filter-tab ${activeFilter === 'all' ? 'active' : ''}`}
              onClick={() => setActiveFilter('all')}
            >
              All Tiers
            </button>
            <button 
              className={`filter-tab ${activeFilter === 'leadership' ? 'active' : ''}`}
              onClick={() => setActiveFilter('leadership')}
            >
              Executive Board
            </button>
            <button 
              className={`filter-tab ${activeFilter === 'core' ? 'active' : ''}`}
              onClick={() => setActiveFilter('core')}
            >
              Core Committees
            </button>
            <button 
              className={`filter-tab ${activeFilter === 'member' ? 'active' : ''}`}
              onClick={() => setActiveFilter('member')}
            >
              Assistants
            </button>
          </div>
        </div>

        {/* Empty State */}
        {filteredMembers.length === 0 && (
          <div className="empty-state" id="emptyState">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><line x1="17" y1="8" x2="22" y2="13"></line><line x1="22" y1="8" x2="17" y2="13"></line></svg>
            <h3>No Members Found</h3>
            <p>Try resetting your search filters or typing a different keyword.</p>
          </div>
        )}

        {/* TIER 1: LEADERSHIP SECTION */}
        {leadershipMembers.length > 0 && (
          <div className="section-tier" id="tier-leadership">
            <div className="section-header">
              <h2 className="section-title">Executive Board & Leadership</h2>
              <div className="section-line"></div>
            </div>
            <div className="card-grid">
              {leadershipMembers.map(member => (
                <MemberCard 
                  key={member.id} 
                  member={member} 
                  onClick={() => setSelectedMember(member)} 
                />
              ))}
            </div>
          </div>
        )}

        {/* TIER 2: CORE COMMITTEE SECTION */}
        {coreMembers.length > 0 && (
          <div className="section-tier" id="tier-core">
            <div className="section-header">
              <h2 className="section-title">Core Committees</h2>
              <div className="section-line"></div>
            </div>
            <div className="card-grid">
              {coreMembers.map(member => (
                <MemberCard 
                  key={member.id} 
                  member={member} 
                  onClick={() => setSelectedMember(member)} 
                />
              ))}
            </div>
          </div>
        )}

        {/* TIER 3: ASSISTANTS / GENERAL MEMBERS SECTION */}
        {memberTiers.length > 0 && (
          <div className="section-tier" id="tier-member">
            <div className="section-header">
              <h2 className="section-title">Assistants</h2>
              <div className="section-line"></div>
            </div>
            <div className="card-grid">
              {memberTiers.map(member => (
                <MemberCard 
                  key={member.id} 
                  member={member} 
                  onClick={() => setSelectedMember(member)} 
                />
              ))}
            </div>
          </div>
        )}

        {/* DETAIL MODAL */}
        <AnimatePresence mode="wait">
          {selectedMember && (
            <DetailModal
              key={selectedMember.id}
              member={selectedMember}
              onClose={closeModal}
            />
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </>
  );
}

// Inner Component: Official Kerala IEDC Emblem
export function KeralaIedcEmblem() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
      <svg width="22" height="20" viewBox="0 0 30 26" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="4" y="15" width="9" height="3" rx="1.5" transform="rotate(-45 4 15)" fill="#8b5cf6" />
        <rect x="8.5" y="10.5" width="9" height="3" rx="1.5" transform="rotate(-45 8.5 10.5)" fill="#d946ef" />
        <rect x="13" y="6" width="9" height="3" rx="1.5" transform="rotate(-45 13 6)" fill="#f97316" />
        <rect x="11.5" y="19.5" width="9" height="3" rx="1.5" transform="rotate(-45 11.5 19.5)" fill="#a855f7" />
        <rect x="16" y="15" width="9" height="3" rx="1.5" transform="rotate(-45 16 15)" fill="#ec4899" />
        <rect x="19" y="19.5" width="9" height="3" rx="1.5" transform="rotate(-45 19 19.5)" fill="#f43f5e" />
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
        <span style={{ fontSize: '4.8px', fontWeight: 700, color: '#ffffff', letterSpacing: '0.03em' }}>INNOVATION AND</span>
        <span style={{ fontSize: '4.8px', fontWeight: 700, color: '#ffffff', letterSpacing: '0.03em' }}>ENTREPRENEURSHIP</span>
        <span style={{ fontSize: '4.8px', fontWeight: 700, color: '#ffffff', letterSpacing: '0.03em' }}>DEVELOPMENT CENTRE</span>
      </div>
    </div>
  );
}

// Inner Component: Official SAFI Emblem
export function SafiLogoEmblem() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.15, flexShrink: 0 }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="11" fill="#ffffff" />
        <path d="M5 13C8 13 11 6 19 6C15 8 13 15 5 13Z" fill="#17181c" />
        <path d="M7 16C10 16 12 11 18 10C15 11 13 16 7 16Z" fill="#17181c" />
      </svg>
      <span style={{ fontSize: '6.5px', fontWeight: 700, color: '#ffffff', letterSpacing: '0.06em', marginTop: '2px' }}>SAFI</span>
    </div>
  );
}

// Inner Component: Official IEDC SIAS Header Logo
export function IedcSiasBadgeLogo() {
  return (
    <div className="badge-logo-brand">
      <svg className="badge-logo-icon" viewBox="0 0 44 54" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M22 4C13.5 4 7 10.5 7 19C7 24.5 10.5 28.5 13 31.5C14.5 33.5 15.5 35.5 15.5 38H28.5C28.5 35.5 29.5 33.5 31 31.5C33.5 28.5 37 24.5 37 19C37 10.5 30.5 4 22 4Z" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M14 17C15 14.5 18 14 19.5 16.5C21 14 24 14 25.5 16.5C27 14.5 30 15 30 17.5C30 20.5 27 22.5 25.5 23.5C24 24.5 22 24.5 20 23.5C17.5 22 14 19.5 14 17Z" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M22 16.5V23.5" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M15.5 42H28.5M17 46H27M19 50H25" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round"/>
      </svg>
      <div className="badge-brand-text">
        <span className="badge-brand-title">IEDC</span>
        <span className="badge-brand-sub">SIAS</span>
      </div>
    </div>
  );
}

// Helpers for responsive dynamic card text scaling
function getNameStyle(line1, line2) {
  const maxLen = Math.max((line1 || '').length, (line2 || '').length);
  if (maxLen <= 7) return { fontSize: '1.65rem', letterSpacing: '0.06em' };
  if (maxLen <= 10) return { fontSize: '1.45rem', letterSpacing: '0.05em' };
  if (maxLen <= 13) return { fontSize: '1.25rem', letterSpacing: '0.03em' };
  if (maxLen <= 16) return { fontSize: '1.08rem', letterSpacing: '0.02em' };
  return { fontSize: '0.96rem', letterSpacing: '0.01em' };
}

function getAcronymStyle(acronym) {
  const len = (acronym || '').length;
  if (len <= 3) return { fontSize: '2.75rem', letterSpacing: '0.04em' };
  if (len === 4) return { fontSize: '2.2rem', letterSpacing: '0.03em' };
  if (len === 5) return { fontSize: '1.8rem', letterSpacing: '0.02em' };
  return { fontSize: '1.5rem', letterSpacing: '0.02em' };
}

function getRoleTitleStyle(words, acronym) {
  const acronymLen = (acronym || '').length;
  const longestWord = Math.max(...words.map(w => w.length), 0);
  
  if (acronymLen >= 5 || longestWord >= 9 || words.length >= 3) {
    return { fontSize: '0.70rem', letterSpacing: '0.06em', lineHeight: '1.25' };
  } else if (acronymLen === 4 || longestWord >= 8) {
    return { fontSize: '0.76rem', letterSpacing: '0.08em', lineHeight: '1.3' };
  }
  return { fontSize: '0.84rem', letterSpacing: '0.10em', lineHeight: '1.35' };
}

// Member ID Card Component
export function MemberCard({ member, onClick, isPreview = false }) {
  const acronym = getRoleAcronym(member);
  const fullTitle = getRoleFullTitle(member);
  const initialsCode = getSidebarInitials(member);
  const avatarSrc = member.avatar || defaultAvatar;
  const phoneNumber = member.phone || member.id.toUpperCase();
  const emailText = (member.email || 'INFO@IEDC.ORG').toUpperCase();
  const [nameLine1, nameLine2] = formatBadgeNameLines(member.name);

  const nameStyle = getNameStyle(nameLine1, nameLine2);
  const acronymStyle = getAcronymStyle(acronym);

  const roleWords = fullTitle.split(/\s+/).filter(Boolean);
  const roleTitleStyle = getRoleTitleStyle(roleWords, acronym);

  return (
    <div 
      className="id-card"
      onClick={!isPreview ? onClick : undefined}
      style={{ cursor: isPreview ? 'default' : 'pointer' }}
    >
      <div className="card-main">
        <div className="card-top-section">
          <div className="card-top-row">
            <img 
              className="badge-header-logo-img" 
              src="/brand_header_logo_clean.png" 
              alt="IEDC SIAS" 
            />
            <div className="color-swatch-bar">
              <div className="swatch-seg c1"></div>
              <div className="swatch-seg c2"></div>
              <div className="swatch-seg c3"></div>
              <div className="swatch-seg c4"></div>
            </div>
          </div>

          <div className="badge-designation-row">
            <div className="badge-acronym" style={acronymStyle}>{acronym}</div>
            <div className="badge-full-role" style={roleTitleStyle}>
              {roleWords.map((word, idx) => (
                <span key={idx}>{word}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="card-lower-section">
          <img className="topo-pattern-bg" src="/clean_topo_bg.png" alt="" />

          <div className="badge-content-body">
            <div className="badge-photo-frame">
              <img className="badge-photo-img" src={avatarSrc} alt={member.name || 'Profile'} />
            </div>

            <h3 className="badge-name" style={nameStyle}>
              <span className="badge-name-line1">{nameLine1}</span>
              {nameLine2 && <span className="badge-name-line2">{nameLine2}</span>}
            </h3>
          </div>

          <div className="badge-footer">
            <div className="badge-footer-left">
              <span style={{ whiteSpace: 'nowrap', display: 'block' }}>Innovation & Entrepreneurship</span>
              <span style={{ whiteSpace: 'nowrap', display: 'block' }}>Development Centre, <strong>SIAS</strong></span>
            </div>
            <div className="badge-footer-right">
              <KeralaIedcEmblem />
              <SafiLogoEmblem />
            </div>
          </div>
        </div>
      </div>

      <div className="card-lime-strip">
        <div className="vertical-text-container">
          <span className="strip-text-email" title={emailText}>{emailText}</span>
          <span className="strip-text-phone">{phoneNumber}</span>
          <span className="strip-text-code">{initialsCode}</span>
        </div>
      </div>
    </div>
  );
}

// Detail Modal (Inner ID Card with Kern-LanyardPass Physics, 3D Flip & Back Face)
function DetailModal({ member, onClose }) {
  const prefersReducedMotion = useReducedMotion();
  const [isDragging, setIsDragging] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const dragDistanceRef = useRef(0);

  // Physics-based drag & spring tether motion values
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);

  // Ambient hanging wind sway motion values
  const windRotateZ = useMotionValue(0);
  const windRotateY = useMotionValue(0);
  const windRotateX = useMotionValue(0);

  // Smooth spring followers for elastic lanyard tether & pendulum inertia
  const smoothX = useSpring(dragX, { stiffness: 185, damping: 12, mass: 1 });
  const smoothY = useSpring(dragY, { stiffness: 185, damping: 12, mass: 1 });

  // Pointer hover 3D tilt
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const hoverRotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [10, -10]), {
    stiffness: 260,
    damping: 22,
  });
  const hoverRotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-12, 12]), {
    stiffness: 260,
    damping: 22,
  });

  // Pendulum swing angle coupled to horizontal drag/throw + ambient wind sway
  const pendulumRotateZ = useTransform(smoothX, [-260, 0, 260], [20, 0, -20]);
  const combinedRotateZ = useTransform(
    [pendulumRotateZ, windRotateZ],
    ([pz, wz]) => pz + wz
  );

  // Dragging & ambient wind 3D pitch/yaw
  const dragRotateY = useTransform(smoothX, [-260, 0, 260], [-16, 0, 16]);
  const dragRotateX = useTransform(smoothY, [-200, 0, 200], [12, 0, -12]);
  const idleRotateX = useTransform(
    [hoverRotateX, windRotateX],
    ([hx, wx]) => hx + wx
  );
  const idleRotateY = useTransform(
    [hoverRotateY, windRotateY],
    ([hy, wy]) => hy + wy
  );

  // Loose, flexible Bezier ribbon path from top anchor (300, 0) to card clasp (300 + dragX, 402 + dragY)
  const ribbonPath = useTransform(
    [dragX, dragY, smoothX, windRotateZ],
    ([dx, dy, sx, wz]) => {
      const cx = 300;
      const startY = 0;
      const endX = cx + dx;
      const endY = Math.max(100, 402 + dy);
      const halfW = 14;

      // Slack bows the ribbon out naturally when pushed up or swinging
      const slack = Math.max(0, -dy) * 0.55;
      const swingLag = (sx - dx) * 0.45;
      const windBow = wz * 5.5;
      const bow1 = swingLag * 0.35 + windBow * 0.4 + slack * 0.45;
      const bow2 = swingLag * 0.85 + windBow * 0.85 + slack * 0.75;

      const cp1x = cx + bow1;
      const cp1y = startY + (endY - startY) * 0.34;
      const cp2x = endX + bow2;
      const cp2y = startY + (endY - startY) * 0.72;

      return [
        `M ${cx - halfW} ${startY}`,
        `C ${cp1x - halfW} ${cp1y}, ${cp2x - halfW} ${cp2y}, ${endX - halfW} ${endY - 5}`,
        `Q ${endX - halfW} ${endY}, ${endX - 7} ${endY}`,
        `L ${endX + 7} ${endY}`,
        `Q ${endX + halfW} ${endY}, ${endX + halfW} ${endY - 5}`,
        `C ${cp2x + halfW} ${cp2y}, ${cp1x + halfW} ${cp1y}, ${cx + halfW} ${startY}`,
        `Z`,
      ].join(' ');
    }
  );

  // Clasp group follows card slot (dragX, dragY) directly with slight tangent tilt
  const claspRotateZ = useTransform(
    [dragX, smoothX, windRotateZ],
    ([dx, sx, wz]) => (sx - dx) * 0.06 - dx * 0.03 + wz * 0.65
  );

  // Dynamic PVC gloss sheen position
  const glossX = useTransform(pointerX, [-0.5, 0.5], ['15%', '85%']);
  const glossY = useTransform(pointerY, [-0.5, 0.5], ['10%', '80%']);
  const glossBackground = useTransform(
    [glossX, glossY],
    ([gx, gy]) =>
      `radial-gradient(circle at ${gx} ${gy}, rgba(255, 255, 255, 0.14) 0%, rgba(132, 220, 19, 0.05) 28%, transparent 65%)`
  );

  useEffect(() => {
    setIsFlipped(false);
    document.body.style.overflow = 'hidden';
    if (typeof window !== 'undefined') {
      if (window.location.hash.replace(/^#/, '').toLowerCase() !== member.id.toLowerCase()) {
        window.history.replaceState(null, '', `#${member.id}`);
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'f' || e.key === 'F') setIsFlipped((prev) => !prev);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [member.id, onClose]);

  // Subtle organic wind & hanging sway loop
  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    let rafId = 0;
    const start = performance.now();

    const tick = (now) => {
      const t = (now - start) / 1000;
      const damp = isDragging ? 0 : 1;
      // Multi-frequency breeze so the sway feels natural and never robotic
      const zSway = (Math.sin(t * 1.15) * 1.25 + Math.sin(t * 0.53) * 0.65) * damp;
      const ySway = (Math.sin(t * 0.85 + 0.8) * 2.2 + Math.cos(t * 0.41) * 1.1) * damp;
      const xSway = (Math.sin(t * 0.72 + 1.4) * 1.1) * damp;

      windRotateZ.set(zSway);
      windRotateY.set(ySway);
      windRotateX.set(xSway);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [prefersReducedMotion, isDragging, windRotateZ, windRotateY, windRotateX]);

  const handleCardPointerMove = (e) => {
    if (prefersReducedMotion || isDragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handleCardPointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const handleCardTap = () => {
    setIsFlipped((prev) => !prev);
  };

  const avatarSrc = member.avatar || defaultAvatar;

  return (
    <motion.div
      className="modal-overlay open lanyard-studio-backdrop"
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
    >
      {/* Minimalist Studio HUD Corner Labels (Reference Style) */}
      <div className="lanyard-studio-hud" aria-hidden="true">
        <span className="hud-corner hud-tr">DRAG · THROW · FLIP</span>
        <span className="hud-corner hud-bl">IEDC SIAS · CREDENTIAL</span>
        <span className="hud-corner hud-br">ESC TO CLOSE</span>
      </div>

      <button
        className="modal-close-btn studio-close-btn"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        aria-label="Close modal"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>

      <div
        className="modal-card transparent-id-holder lanyard-pass-stage"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drop-in & Pendulum Swing Entry Wrapper */}
        <motion.div
          className="lanyard-pass-assembly"
          initial={
            prefersReducedMotion
              ? { opacity: 0, scale: 0.96 }
              : { y: -160, opacity: 0, rotateZ: -12, rotateX: 20 }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1, scale: 1 }
              : { y: 0, opacity: 1, rotateZ: 0, rotateX: 0 }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0, scale: 0.96 }
              : { y: -110, opacity: 0, scale: 0.92, transition: { duration: 0.2, ease: 'easeIn' } }
          }
          transition={{
            type: 'spring',
            stiffness: 175,
            damping: 14,
            mass: 1.15,
          }}
        >
          {/* Lanyard Hanger (Original Green + Lightbulb Design, Loose Flexible Bezier Ribbon) */}
          <div className="lanyard-holder">
            <svg width="600" height="460" viewBox="0 0 600 460" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ overflow: 'visible' }}>
              <defs>
                <linearGradient id="modalStrapGrad" x1="300" y1="0" x2="300" y2="402" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#4f8a04" />
                  <stop offset="65%" stopColor="#6eb208" />
                  <stop offset="100%" stopColor="#84dc13" />
                </linearGradient>
                <linearGradient id="modalMetalGrad" x1="294" y1="408" x2="306" y2="458" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#8a8e97" />
                  <stop offset="25%" stopColor="#d2d5db" />
                  <stop offset="50%" stopColor="#ffffff" />
                  <stop offset="75%" stopColor="#9da2ac" />
                  <stop offset="100%" stopColor="#4a4d53" />
                </linearGradient>
              </defs>

              {/* Loose, Flexible Curved Green Ribbon */}
              <motion.path
                d={prefersReducedMotion ? 'M 286 0 L 286 397 Q 286 402 293 402 L 307 402 Q 314 402 314 397 L 314 0 Z' : ribbonPath}
                fill="url(#modalStrapGrad)"
              />

              {/* Lightbulb & Metal Clasp locked to card slot (dragX, dragY) */}
              <motion.g
                style={
                  prefersReducedMotion
                    ? undefined
                    : {
                        x: dragX,
                        y: dragY,
                        rotate: claspRotateZ,
                        transformOrigin: '300px 445px',
                      }
                }
              >
                <path d="M300 364C296.5 364 293.8 366.5 293.8 369.8C293.8 371.8 295.2 373.5 296.2 374.6C296.7 375.3 297.2 376 297.2 377H302.8C302.8 376 303.3 375.3 303.8 374.6C304.8 373.5 306.2 371.8 306.2 369.8C306.2 366.5 303.5 364 300 364Z" fill="white" opacity="0.9" />
                <path d="M296.5 379.5H303.5M297.2 381.5H302.8M298.2 383.5H301.8" stroke="white" strokeWidth="1.2" strokeLinecap="round" opacity="0.9" />
                <circle cx="300" cy="412" r="10" stroke="url(#modalMetalGrad)" strokeWidth="3" fill="none" />
                <rect x="298.5" y="421" width="3" height="7" rx="1" fill="url(#modalMetalGrad)" />
                <path d="M296 427.5H304V431C304 433.5 302 435.5 300 435.5C298 435.5 296 433.5 296 431V427.5Z" fill="url(#modalMetalGrad)" />
                <path d="M298 435C296 437 294.5 440 294.5 443C294.5 449 299.5 451 300 458C300.5 451 305.5 449 305.5 443C305.5 440 304 437 302 435" stroke="url(#modalMetalGrad)" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              </motion.g>
            </svg>
          </div>

          {/* Draggable, Throwable, Flippable 3D Hanging Inner ID Card */}
          <motion.div
            className={`lanyard-pass-draggable ${isDragging ? 'is-dragging' : ''}`}
            drag={!prefersReducedMotion}
            dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }}
            dragElastic={0.48}
            dragTransition={{ bounceStiffness: 200, bounceDamping: 11 }}
            whileDrag={{ scale: 1.02 }}
            onDragStart={() => {
              dragDistanceRef.current = 0;
              setIsDragging(true);
              pointerX.set(0);
              pointerY.set(0);
            }}
            onDrag={(_, info) => {
              dragDistanceRef.current = Math.hypot(info.offset.x, info.offset.y);
            }}
            onDragEnd={() => {
              setIsDragging(false);
            }}
            onTap={handleCardTap}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
            style={
              prefersReducedMotion
                ? undefined
                : {
                    x: dragX,
                    y: dragY,
                    rotateZ: combinedRotateZ,
                    rotateX: isDragging ? dragRotateX : idleRotateX,
                    rotateY: isDragging ? dragRotateY : idleRotateY,
                    transformOrigin: '50% -12px',
                  }
            }
          >
            {/* 3D Flipper Container (Front <-> Thickness Core <-> Back) */}
            <motion.div
              className="lanyard-flipper"
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { type: 'spring', stiffness: 190, damping: 20, mass: 0.9 }
              }
            >
              {/* Physical 3D Card Thickness / Side Layers */}
              <div className="lanyard-card-thickness lanyard-thickness-1" aria-hidden="true" />
              <div className="lanyard-card-thickness lanyard-thickness-2" aria-hidden="true" />

              {/* FRONT FACE — Existing Inner ID Card UI */}
              <div className="modal-id-card lanyard-face lanyard-face-front">
                {/* Subtle PVC Sleeve Specular Gloss & Diagonal Streak Overlay */}
                {!prefersReducedMotion && (
                  <>
                    <div className="lanyard-pvc-streak" aria-hidden="true" />
                    <motion.div
                      className="lanyard-card-gloss"
                      aria-hidden="true"
                      style={{
                        background: glossBackground,
                      }}
                    />
                  </>
                )}

                <div className="modal-id-card-slot"></div>

                <div className="modal-id-card-top-half">
                  <div className="modal-id-card-main">
                    <img className="topo-pattern-bg" src="/clean_topo_bg.png" alt="" draggable={false} />
                    
                    <div className="modal-id-card-top">
                      <IedcSiasBadgeLogo />
                      <div className="color-swatch-bar">
                        <div className="swatch-seg c1"></div>
                        <div className="swatch-seg c2"></div>
                        <div className="swatch-seg c3"></div>
                        <div className="swatch-seg c4"></div>
                      </div>
                    </div>

                    <div className="modal-id-card-lower">
                      <div className="modal-id-card-body">
                        <div className="modal-id-photo-frame">
                          <img className="modal-id-photo" src={avatarSrc} alt={member.name} draggable={false} />
                        </div>

                        <div className="modal-id-details">
                          <h3 className="modal-id-name">{member.name}</h3>
                          <div className="modal-id-role">{member.role}</div>
                          <div className="modal-id-dept">{getDepartmentName(member)}</div>

                          <div className="modal-id-info-boxes">
                            <div className="modal-id-info-box">
                              <div className="modal-id-info-icon">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 21v-2a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4v2"/><circle cx="12" cy="11" r="3"/></svg>
                              </div>
                              <div className="modal-id-info-texts">
                                <span className="modal-id-info-label">Member ID</span>
                                <span className="modal-id-info-value mono">{member.id}</span>
                              </div>
                            </div>

                            <div className="modal-id-info-box">
                              <div className="modal-id-info-icon">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
                              </div>
                              <div className="modal-id-info-texts">
                                <span className="modal-id-info-label">Joined</span>
                                <span className="modal-id-info-value">{member.joined || 'May 2024'}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="modal-id-lime-strip">
                    <div className="modal-vertical-text-container" style={{ justifyContent: 'center' }}>
                      <span className="modal-vertical-span" style={{ fontSize: '0.85rem', letterSpacing: '0.25em' }}>IEDC SIAS</span>
                    </div>
                  </div>
                </div>

                <div className="modal-id-card-divider"></div>

                <div className="modal-id-card-bottom-half">
                  <p className="modal-id-bio">
                    {member.bio || 'Leads entrepreneurial initiatives, venture partnerships, and campus innovation strategy at IEDC SIAS.'}
                  </p>

                  <div className="modal-id-connect">
                    <span className="connect-title">Connect</span>
                    <div className="connect-line"></div>
                  </div>

                  <div
                    className="modal-id-socials"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <a href={member.linkedin || '#'} target="_blank" rel="noopener noreferrer" className="modal-social-btn linkedin">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>
                      LinkedIn
                    </a>
                    <a href={`mailto:${member.email || ''}`} className="modal-social-btn email">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>
                      Email
                    </a>
                  </div>
                </div>
              </div>

              {/* BACK FACE — Kern-LanyardPass Style (IEDC Logo & Member ID) */}
              <div className="modal-id-card lanyard-face lanyard-face-back">
                {!prefersReducedMotion && (
                  <>
                    <div className="lanyard-pvc-streak" aria-hidden="true" />
                    <motion.div
                      className="lanyard-card-gloss"
                      aria-hidden="true"
                      style={{
                        background: glossBackground,
                      }}
                    />
                  </>
                )}

                <div className="modal-id-card-slot"></div>
                <div className="lanyard-back-top-bar" aria-hidden="true" />

                <div className="lanyard-back-content">
                  <span className="lanyard-back-session">IEDC SIAS · 2026–27</span>

                  <div className="lanyard-back-center">
                    <div className="lanyard-back-logo-wrap">
                      <img
                        src="/assets/images/iedc-logo-new.png"
                        alt="IEDC SIAS Logo"
                        className="lanyard-back-logo"
                        draggable={false}
                      />
                    </div>
                    <div className="lanyard-back-member-id">{member.id}</div>
                  </div>

                  <span className="lanyard-back-footer">OFFICIAL CREDENTIAL PASS</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}
