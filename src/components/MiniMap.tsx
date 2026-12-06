import React, { useEffect, useRef } from 'react';
import { RadarBlip } from '../game/types';

interface MiniMapProps {
  playerPos: { x: number; z: number; yaw: number };
  radarBlips: RadarBlip[];
  missionTarget: { x: number; z: number; label: string } | null;
  wantedLevel: number;
}

export const MiniMap: React.FC<MiniMapProps> = ({
  playerPos,
  radarBlips,
  missionTarget,
  wantedLevel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const half = size / 2;
    const scale = size / 210; // ~105m radius around player

    ctx.clearRect(0, 0, size, size);

    // Base land background
    ctx.fillStyle = '#142a38';
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(half, half);
    // Rotate world opposite player yaw so player heading always points UP
    ctx.rotate(playerPos.yaw);
    ctx.scale(scale, scale);
    ctx.translate(-playerPos.x, -playerPos.z);

    // Arabian Sea (x >= 26)
    ctx.fillStyle = '#094364';
    ctx.fillRect(26, -340, 340, 680);

    // Beachfront sand strip (13..26)
    ctx.fillStyle = '#8b7958';
    ctx.fillRect(13, -300, 13, 600);

    // Coastal River (z: 16..44, west of sea)
    ctx.fillStyle = '#0c5c75';
    ctx.fillRect(-300, 16, 330, 28);

    // Main Avenues (Coastal Blvd at x=0, Heritage Ave at x=-68)
    ctx.fillStyle = '#2d3748';
    ctx.fillRect(-8, -280, 16, 560);
    ctx.fillRect(-76, -280, 16, 560);

    // Cross streets
    for (const cz of [-180, -90, 90, 180]) {
      ctx.fillRect(-124, cz - 7, 132, 14);
    }

    // Dehri Railway Corridor (x = -108)
    ctx.fillStyle = '#334155';
    ctx.fillRect(-111, -280, 6, 560);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-109.2, -280);
    ctx.lineTo(-109.2, 280);
    ctx.moveTo(-106.8, -280);
    ctx.lineTo(-106.8, 280);
    ctx.stroke();

    // Dehri Station Platform (east of rails at x = -100.5, z = -22)
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-104, -51, 7, 58);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 7px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DEHRI', -100.5, -22);

    // Bridges across river
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-9, 15, 18, 30);
    ctx.fillRect(-77, 15, 18, 30);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-112, 15, 8, 30);

    // Civic Landmarks (Police HQ, Hospital, Coastal Bank)
    ctx.fillStyle = '#1e40af';
    ctx.fillRect(-41, -161, 18, 14);
    ctx.fillStyle = '#0891b2';
    ctx.fillRect(-41, -71, 18, 14);
    ctx.fillStyle = '#a16207';
    ctx.fillRect(-41, 59, 18, 14);

    // Radar Blips
    const flash = Math.floor(Date.now() / 220) % 2 === 0;
    for (let i = 0; i < radarBlips.length; i++) {
      const b = radarBlips[i];
      if (b.kind === 'mission') continue;
      if (b.kind === 'train') {
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.2;
        ctx.fillRect(b.x - 3.2, b.z - 8, 6.4, 16);
        ctx.strokeRect(b.x - 3.2, b.z - 8, 6.4, 16);
        continue;
      }
      ctx.beginPath();
      if (b.kind === 'police') {
        ctx.fillStyle = flash ? '#ef4444' : '#38bdf8';
        ctx.arc(b.x, b.z, 4.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'heli') {
        ctx.fillStyle = '#f97316';
        ctx.arc(b.x, b.z, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'boat') {
        ctx.fillStyle = '#2dd4bf';
        ctx.arc(b.x, b.z, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'pickup') {
        ctx.fillStyle = '#4ade80';
        ctx.arc(b.x, b.z, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#7dd3fc';
        ctx.arc(b.x, b.z, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Active Mission Beacon Line & Marker
    if (missionTarget) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(playerPos.x, playerPos.z);
      ctx.lineTo(missionTarget.x, missionTarget.z);
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(missionTarget.x, missionTarget.z, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Clamped edge indicator for far-away mission target
    if (missionTarget) {
      const dx = missionTarget.x - playerPos.x;
      const dz = missionTarget.z - playerPos.z;
      const cosY = Math.cos(playerPos.yaw);
      const sinY = Math.sin(playerPos.yaw);
      const rx = (dx * cosY - dz * sinY) * scale;
      const rz = (dx * sinY + dz * cosY) * scale;
      const maxEdge = half - 10;
      if (Math.abs(rx) > maxEdge || Math.abs(rz) > maxEdge) {
        const ang = Math.atan2(rz, rx);
        const ex = half + Math.cos(ang) * maxEdge;
        const ey = half + Math.sin(ang) * maxEdge;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // North Compass Badge on Rim
    const nAng = playerPos.yaw - Math.PI / 2;
    const nx = half + Math.cos(nAng) * (half - 9);
    const ny = half + Math.sin(nAng) * (half - 9);
    ctx.fillStyle = 'rgba(6, 19, 29, 0.9)';
    ctx.beginPath();
    ctx.arc(nx, ny, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', nx, ny + 0.5);

    // Center Player Triangle
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#06131d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(half, half - 7);
    ctx.lineTo(half - 5, half + 5);
    ctx.lineTo(half, half + 2.5);
    ctx.lineTo(half + 5, half + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }, [playerPos, radarBlips, missionTarget]);

  const borderStyle =
    wantedLevel > 0 ? 'border-amber-400/75' : 'border-cyan-300/45';

  return (
    <div
      className={`relative w-[92px] h-[92px] sm:w-[122px] sm:h-[122px] rounded-2xl overflow-hidden border-2 ${borderStyle} bg-[#06131d] shadow-xl pointer-events-none`}
      aria-label="Coastal radar mini-map"
    >
      <canvas ref={canvasRef} width={128} height={128} className="w-full h-full block" />
    </div>
  );
};
