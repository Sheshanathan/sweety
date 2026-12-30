import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './PostLoginAnimation.css';

const EXIT_START_MS = 2150;
const COMPLETE_MS = 2720;
const STORAGE_KEY = 'sweety_post_login_anim';

// Armed by LoginPage before authentication completes and cleared on failure or animation finish.
export function armPostLoginAnimation() {
  try {
    sessionStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage restrictions
  }
}

export function clearPostLoginAnimation() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

function readArmedFlag() {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

// Flat-top hexagon centered at (cx, cy) with outer radius r
function hexPoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 180) * (60 * i);
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

const HEX_SHAPES = [
  { id: 'pla-hex-1', cx: 68, cy: 121, r: 28, arc: 'top-right' },
  { id: 'pla-hex-2', cx: 118, cy: 150, r: 28, arc: 'bottom-left' },
  { id: 'pla-hex-3', cx: 168, cy: 121, r: 28, arc: 'top-right' },
  { id: 'pla-hex-4', cx: 168, cy: 64, r: 28, arc: 'top-right' },
];

function getArcPoints(hex) {
  if (hex.arc === 'bottom-left') {
    return `${hex.cx - 15},${hex.cy + 1} ${hex.cx - 7},${hex.cy + 14} ${hex.cx + 8},${hex.cy + 14}`;
  }
  return `${hex.cx - 8},${hex.cy - 14} ${hex.cx + 7},${hex.cy - 14} ${hex.cx + 15},${hex.cy - 1}`;
}

export default function PostLoginAnimation() {
  const { isAuthenticated, user } = useAuth();

  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  const timersRef = useRef([]);
  const completedFlagRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      setVisible(false);
      setExiting(false);
      return undefined;
    }

    const armedFlag = readArmedFlag();
    if (!armedFlag || completedFlagRef.current === armedFlag) {
      return undefined;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      completedFlagRef.current = armedFlag;
      clearPostLoginAnimation();
      return undefined;
    }

    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    setExiting(false);
    setVisible(true);

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, EXIT_START_MS);

    const doneTimer = window.setTimeout(() => {
      completedFlagRef.current = armedFlag;
      clearPostLoginAnimation();
      setVisible(false);
      setExiting(false);
    }, COMPLETE_MS);

    timersRef.current = [exitTimer, doneTimer];

    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [isAuthenticated]);

  if (!visible) return null;

  return (
    <div
      className={`pla-overlay ${exiting ? 'pla-exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Preparing your Sweety dashboard"
    >
      <div className="pla-stage">
        <div className="pla-glow" aria-hidden="true" />
        <div className="pla-ring" aria-hidden="true" />

        <svg
          className="pla-svg"
          viewBox="0 0 240 240"
          fill="none"
          aria-hidden="true"
        >
          {/* Subtle curved motion guide paths */}
          <path className="pla-path" d="M -25 110 Q 32 70 120 120" />
          <path className="pla-path pla-path-2" d="M 255 142 Q 195 168 120 120" />
          <path className="pla-path pla-path-3" d="M 118 258 Q 112 195 120 120" />

          {/* Cobalt emblem disc */}
          <circle className="pla-disc" cx="120" cy="120" r="112" fill="#004aad" />

          {/* Converging glucose hexagon molecules matching the Sweety emblem */}
          {HEX_SHAPES.map((hex) => (
            <g key={hex.id} className={`pla-hex ${hex.id}`}>
              <polygon points={hexPoints(hex.cx, hex.cy, hex.r)} fill="#ffffff" />
              <polyline
                points={getArcPoints(hex)}
                fill="none"
                stroke="#004aad"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}

          {/* Bond stalks and glucose nodes matching emblem corners */}
          <g className="pla-node pla-node-1">
            <line x1="80" y1="96" x2="102" y2="66" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" />
            <line x1="56" y1="96" x2="40" y2="68" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" />
            <circle cx="88" cy="46" r="7.5" fill="#ffffff" />
          </g>

          <g className="pla-node pla-node-2">
            <line x1="56" y1="146" x2="46" y2="170" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" />
            <circle cx="44" cy="174" r="7.5" fill="#ffffff" />
          </g>

          <g className="pla-node pla-node-3">
            <line x1="130" y1="174" x2="143" y2="196" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" />
            <line x1="181" y1="146" x2="199" y2="178" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" />
            <circle cx="145" cy="198" r="7.5" fill="#ffffff" />
          </g>

          {/* Subtle guided glucose particles converging toward the center */}
          <circle className="pla-particle pla-p1" cx="62" cy="88" r="5" fill="#1d6fd6" />
          <circle className="pla-particle pla-p2" cx="182" cy="78" r="4.5" fill="#004aad" />
          <circle className="pla-particle pla-p3" cx="54" cy="162" r="4" fill="#1d6fd6" />
          <circle className="pla-particle pla-p4" cx="192" cy="158" r="5.5" fill="#004aad" />
          <circle className="pla-particle pla-p5" cx="118" cy="34" r="4" fill="#1d6fd6" />
          <circle className="pla-particle pla-p6" cx="126" cy="204" r="4.5" fill="#004aad" />
        </svg>

        {/* Final reveal uses the exact existing static logo asset */}
        <img
          src="/sweety-logo.png"
          alt="Sweety"
          className="pla-final-logo"
          draggable={false}
        />
      </div>

      <p className="pla-caption">
        {user?.role === 'DOCTOR' ? 'Preparing your patients…' : 'Preparing your readings…'}
      </p>
    </div>
  );
}
