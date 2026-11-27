import { useMemo, useState } from 'react';
import { Building2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { CAMPUS_LOCATIONS } from '../shared/constants';
import { AnalyticsData } from '../types';

export function CampusHeatmap({
  locations,
}: {
  locations: AnalyticsData['locations'];
}) {
  const locationLookup = useMemo(() => {
    const map = new Map<string, AnalyticsData['locations'][number]>();
    for (const item of locations) {
      map.set(item.location, item);
    }
    return map;
  }, [locations]);

  const maxCount = useMemo(() => {
    return Math.max(1, ...locations.map((l) => l.count));
  }, [locations]);

  const [selectedZoneName, setSelectedZoneName] = useState<string>(
    locations[0]?.location || CAMPUS_LOCATIONS[0].name
  );

  const selectedStats = locationLookup.get(selectedZoneName) || {
    location: selectedZoneName,
    count: 0,
    highPriority: 0,
    openCount: 0,
    categories: {},
  };

  function getZoneFill(count: number, highPriority: number): {
    fill: string;
    stroke: string;
    text: string;
    subtext: string;
  } {
    if (count === 0) {
      return {
        fill: '#F8FAFC',
        stroke: '#CBD5E1',
        text: '#0F172A',
        subtext: '#64748B',
      };
    }
    const ratio = count / maxCount;
    if (highPriority > 0 && ratio >= 0.65) {
      return {
        fill: '#1E3A8A',
        stroke: '#172554',
        text: '#FFFFFF',
        subtext: '#BFDBFE',
      };
    }
    if (ratio >= 0.5) {
      return {
        fill: '#1D4ED8',
        stroke: '#1E40AF',
        text: '#FFFFFF',
        subtext: '#DBEAFE',
      };
    }
    if (ratio >= 0.25) {
      return {
        fill: '#DBEAFE',
        stroke: '#60A5FA',
        text: '#0F172A',
        subtext: '#1E40AF',
      };
    }
    return {
      fill: '#EFF6FF',
      stroke: '#93C5FD',
      text: '#0F172A',
      subtext: '#1E40AF',
    };
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Campus Building Density Map
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select any campus building to inspect reported issues, open tickets, and category concentration.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-slate-100 border border-slate-300 inline-block" />
              0
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-blue-100 border border-blue-300 inline-block" />
              Low
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-blue-700 inline-block" />
              Elevated
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-blue-950 inline-block" />
              High Hotspot
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 880 368"
            className="w-full min-w-[640px] h-auto rounded-lg bg-slate-50 border border-slate-200"
            role="img"
            aria-label="Interactive Campus Complaint Heatmap"
          >
            {/* Campus Quad Walkways */}
            <line x1="232" y1="12" x2="232" y2="356" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="4 4" />
            <line x1="452" y1="12" x2="452" y2="356" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="4 4" />
            <line x1="672" y1="12" x2="672" y2="356" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="4 4" />
            <line x1="12" y1="152" x2="672" y2="152" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="4 4" />
            <line x1="12" y1="282" x2="672" y2="282" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="4 4" />

            {CAMPUS_LOCATIONS.map((zone) => {
              const stat = locationLookup.get(zone.name) || {
                count: 0,
                highPriority: 0,
                openCount: 0,
              };
              const palette = getZoneFill(stat.count, stat.highPriority);
              const isSelected = selectedZoneName === zone.name;

              return (
                <g
                  key={zone.id}
                  onClick={() => setSelectedZoneName(zone.name)}
                  className="cursor-pointer transition-opacity hover:opacity-90"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedZoneName(zone.name);
                    }
                  }}
                >
                  <rect
                    x={zone.x}
                    y={zone.y}
                    width={zone.width}
                    height={zone.height}
                    rx={8}
                    fill={palette.fill}
                    stroke={isSelected ? '#0F172A' : palette.stroke}
                    strokeWidth={isSelected ? 2.5 : 1.25}
                  />
                  <text
                    x={zone.x + 14}
                    y={zone.y + 24}
                    fill={palette.text}
                    fontSize="13"
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {zone.shortName}
                  </text>
                  <text
                    x={zone.x + 14}
                    y={zone.y + 41}
                    fill={palette.subtext}
                    fontSize="10.5"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {zone.sector}
                  </text>
                  <text
                    x={zone.x + zone.width - 14}
                    y={zone.y + zone.height - 14}
                    textAnchor="end"
                    fill={palette.text}
                    fontSize="16"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {stat.count} {stat.count === 1 ? 'issue' : 'issues'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Selected Campus Zone</p>
            <h4 className="text-base font-semibold text-slate-900 truncate">
              {selectedStats.location}
            </h4>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 py-4 border-b border-slate-100">
          <div>
            <p className="text-xs text-slate-500">Total</p>
            <p className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {selectedStats.count}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Open</p>
            <p className="text-xl font-bold text-blue-700 font-mono tabular-nums mt-0.5">
              {selectedStats.openCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">High Priority</p>
            <p className="text-xl font-bold text-red-700 font-mono tabular-nums mt-0.5">
              {selectedStats.highPriority}
            </p>
          </div>
        </div>

        <div className="pt-4">
          <p className="text-xs font-semibold text-slate-700 mb-3">
            Category Breakdown in Zone
          </p>
          {Object.keys(selectedStats.categories).length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-slate-500 py-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>No issues reported in this building.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {Object.entries(selectedStats.categories)
                .sort((a, b) => b[1] - a[1])
                .map(([cat, num]) => (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 font-medium">{cat}</span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {num}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-blue-700 rounded-full"
                        style={{
                          width: `${Math.min(100, (num / Math.max(1, selectedStats.count)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          )}

          {selectedStats.highPriority > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-red-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {selectedStats.highPriority} high-priority{' '}
                {selectedStats.highPriority === 1 ? 'report requires' : 'reports require'} attention.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
