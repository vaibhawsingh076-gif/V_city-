import React from 'react';
import { Car, Compass, Flag, Music, ShieldAlert, Sun, X } from 'lucide-react';
import { RadioStation, TimeMode } from '../game/types';

interface VicePhoneModalProps {
  cash: number;
  wantedLevel: number;
  missionActive: boolean;
  missionTitle: string;
  radioStation: RadioStation;
  timeMode: TimeMode;
  onClose: () => void;
  onStartOrCycleMission: () => void;
  onCancelMission: () => void;
  onDeliverVehicle: (kind: 'supercar' | 'bike') => void;
  onBribePolice: () => void;
  onSelectRadio: (station: RadioStation) => void;
  onSelectTimeMode: (mode: TimeMode) => void;
}

export const VicePhoneModal: React.FC<VicePhoneModalProps> = ({
  cash,
  wantedLevel,
  missionActive,
  missionTitle,
  radioStation,
  timeMode,
  onClose,
  onStartOrCycleMission,
  onCancelMission,
  onDeliverVehicle,
  onBribePolice,
  onSelectRadio,
  onSelectTimeMode,
}) => {
  const deliveryCost = cash >= 300 ? '$300' : 'FREE';
  const canBribe = wantedLevel > 0 && cash >= 600;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/45 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[340px] max-h-[88dvh] overflow-y-auto rounded-3xl bg-[#071825] border-2 border-cyan-400/50 p-4 shadow-2xl text-white"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Vice City Coastal Phone"
      >
        {/* Top Phone Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">
              Vexor OS · Coastal Net
            </p>
            <h2 className="font-display text-lg font-bold tracking-tight text-white">
              Vice Phone
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 font-mono-tabular text-xs font-bold text-emerald-300">
              ${cash.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close phone"
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 border border-white/15 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2.5">
          {/* Contracts / Missions */}
          <div className="rounded-2xl bg-[#0b2234] border border-white/10 p-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <Flag className="w-4 h-4" />
              <span>Coastal Jobs &amp; Races</span>
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              {missionActive
                ? `Active: ${missionTitle}`
                : 'Take street races, sea runs, or chopper patrols for $900–$1,200.'}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onStartOrCycleMission();
                  onClose();
                }}
                className="flex-1 h-9 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer transition-colors"
              >
                {missionActive ? 'Next Job' : 'Start Mission'}
              </button>
              {missionActive && (
                <button
                  type="button"
                  onClick={onCancelMission}
                  className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  Abort
                </button>
              )}
            </div>
          </div>

          {/* Valet Vehicle Delivery */}
          <div className="rounded-2xl bg-[#0b2234] border border-white/10 p-3">
            <div className="flex items-center justify-between text-xs font-bold text-cyan-300">
              <span className="flex items-center gap-1.5">
                <Car className="w-4 h-4" />
                Valet Drop
              </span>
              <span className="text-[10px] text-slate-300 font-semibold">{deliveryCost}</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onDeliverVehicle('supercar');
                  onClose();
                }}
                className="h-9 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer transition-colors"
              >
                Vice Supercar
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeliverVehicle('bike');
                  onClose();
                }}
                className="h-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-400/35 text-cyan-200 text-xs font-bold cursor-pointer transition-colors"
              >
                Cyberbike
              </button>
            </div>
          </div>

          {/* Police Bribe */}
          <button
            type="button"
            disabled={!canBribe}
            onClick={() => {
              onBribePolice();
              onClose();
            }}
            className={`w-full rounded-2xl border p-3 flex items-center justify-between text-left transition-colors ${
              canBribe
                ? 'bg-rose-950/60 hover:bg-rose-900/60 border-rose-400/50 text-white cursor-pointer'
                : 'bg-[#0b2234]/55 border-white/10 text-slate-500 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <div>
                <div className="text-xs font-bold">Bribe Police Patrol</div>
                <div className="text-[10px] opacity-80">
                  {wantedLevel > 0
                    ? `Clear ${wantedLevel}-star heat instantly`
                    : 'No active wanted level'}
                </div>
              </div>
            </div>
            <span className="text-xs font-mono-tabular font-bold text-rose-300">$600</span>
          </button>

          {/* Coastal FM Radio */}
          <div className="rounded-2xl bg-[#0b2234] border border-white/10 p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-fuchsia-300">
              <Music className="w-4 h-4" />
              <span>Coastal FM Radio</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'tiptip', label: 'Tip Tip Barsa' },
                  { id: 'eastduo', label: 'East Duo' },
                  { id: 'off', label: 'Radio Off' },
                ] as const
              ).map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onSelectRadio(st.id)}
                  className={`h-8 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors ${
                    idx === 2 ? 'col-span-2' : ''
                  } ${
                    radioStation === st.id
                      ? 'bg-fuchsia-500 border-fuchsia-200 text-slate-950'
                      : 'bg-slate-800/90 border-white/15 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Time of Day */}
          <div className="rounded-2xl bg-[#0b2234] border border-white/10 p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Sun className="w-4 h-4" />
              <span>Time of Day</span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'day', label: 'Day' },
                  { id: 'sunset', label: 'Sunset' },
                  { id: 'night', label: 'Night' },
                ] as const
              ).map((tm) => (
                <button
                  key={tm.id}
                  type="button"
                  onClick={() => onSelectTimeMode(tm.id)}
                  className={`h-8 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors ${
                    timeMode === tm.id
                      ? 'bg-amber-400 border-amber-200 text-slate-950'
                      : 'bg-slate-800/90 border-white/15 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {tm.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-3 text-center text-[10px] text-slate-400 flex items-center justify-center gap-1">
          <Compass className="w-3 h-3" />
          Press P anytime to toggle Phone · Space to Drift in cars
        </p>
      </div>
    </div>
  );
};
