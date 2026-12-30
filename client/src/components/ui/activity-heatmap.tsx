import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

export interface ActivityDay {
  date: string; // 'YYYY-MM-DD'
  count: number;
  details?: string[];
}

interface ActivityHeatmapProps {
  data?: ActivityDay[];
  weeksToShow?: number;
}

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({
  data = [],
  weeksToShow = 52,
}) => {
  const mapData = useMemo(() => {
    const map = new Map<string, { count: number; details?: string[] }>();
    console.log('[Heatmap Debug] 1. Activities fetched:', data);

    (data || []).forEach((item: any) => {
      let rawDate = item?.date || item?.dateStr || item?.createdAt || item?.created_at;
      let dateStr = '';
      if (typeof rawDate === 'string') {
        const clean = rawDate.trim();
        if (clean.length >= 10 && clean.match(/^\d{4}-\d{2}-\d{2}/)) {
          dateStr = clean.substring(0, 10);
        } else if (clean.includes('T')) {
          dateStr = clean.split('T')[0];
        } else if (clean.includes(' ')) {
          dateStr = clean.split(' ')[0];
        }
      }
      if (dateStr && dateStr.length === 10) {
        const existing = map.get(dateStr);
        const countToAdd = typeof item?.count === 'number' && item.count > 0 ? item.count : 1;
        const detailsToAdd = item?.details || (item?.title ? [item.title] : (item?.items || []));
        if (existing) {
          existing.count += countToAdd;
          if (detailsToAdd && Array.isArray(detailsToAdd)) {
            existing.details = Array.from(new Set([...(existing.details || []), ...detailsToAdd]));
          }
        } else {
          map.set(dateStr, {
            count: countToAdd,
            details: Array.isArray(detailsToAdd) ? detailsToAdd : [String(detailsToAdd)]
          });
        }
      }
    });

    console.log('[Heatmap Debug] 2. Dates processed into daily map:', Array.from(map.entries()));
    return map;
  }, [data]);

  const { grid, monthLabels, totalCountCalculated, activeCellsCount } = useMemo(() => {
    const today = new Date();
    const days: { dateStr: string; dateObj: Date; count: number; details?: string[] }[] = [];
    
    // We generate days for the past (weeksToShow * 7) days ending today
    const totalDays = weeksToShow * 7;
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - totalDays + 1);

    const current = new Date(startDate);
    const months: { name: string; index: number }[] = [];
    let lastMonth = -1;
    let totalCount = 0;

    for (let i = 0; i < totalDays; i++) {
      const year = current.getFullYear();
      const month = String(current.getMonth() + 1).padStart(2, '0');
      const day = String(current.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;

      if (current.getMonth() !== lastMonth) {
        lastMonth = current.getMonth();
        const monthName = current.toLocaleString('default', { month: 'short' });
        months.push({ name: monthName, index: Math.floor(i / 7) });
      }

      const found = mapData.get(dateStr);
      const count = found ? found.count : 0;
      totalCount += count;

      days.push({
        dateStr,
        dateObj: new Date(current),
        count,
        details: found ? found.details : undefined,
      });

      current.setDate(current.getDate() + 1);
    }

    // Group into columns of 7 days
    const columns: typeof days[] = [];
    for (let i = 0; i < days.length; i += 7) {
      columns.push(days.slice(i, i + 7));
    }

    const activeCells = days.filter(d => d.count > 0).length;
    console.log('[Heatmap dates rendered]:', {
      totalGridCells: days.length,
      activeHighlightedCells: activeCells,
      activeDates: days.filter(d => d.count > 0).map(d => `${d.dateStr} (${d.count})`),
      totalActivitiesCount: totalCount
    });

    return { grid: columns, monthLabels: months, totalCountCalculated: totalCount, activeCellsCount: activeCells };
  }, [mapData, weeksToShow]);

  const getColorClass = (count: number) => {
    if (count === 0) return 'bg-slate-100/80 border-slate-200/60 hover:border-blue-400 hover:bg-blue-50/50';
    if (count <= 2) return 'bg-blue-100 border-blue-200/90 text-blue-900 shadow-2xs';
    if (count <= 4) return 'bg-blue-300 border-blue-400/90 text-white shadow-2xs';
    if (count <= 6) return 'bg-blue-500 border-blue-600/90 text-white shadow-xs';
    return 'bg-[#172554] border-blue-900 text-white shadow-xs';
  };

  const totalActivities = useMemo(() => {
    if (data && data.length > 0) {
      const sum = data.reduce((acc, curr) => acc + (typeof curr.count === 'number' ? curr.count : 1), 0);
      return Math.max(sum, totalCountCalculated);
    }
    return totalCountCalculated;
  }, [data, totalCountCalculated]);

  return (
    <div className="w-full bg-white/90 backdrop-blur-md p-6 lg:p-7 rounded-3xl border border-[#BFDBFE] shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 space-y-5 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-blue-100/80">
        <div>
          <h3 className="text-base font-black text-[#0F172A] flex items-center gap-2.5">
            Learning Activity Heatmap
            <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 shadow-2xs">
              {totalActivities} Total Activities
            </span>
          </h3>
          <p className="text-xs font-medium text-slate-500 mt-1">
            Real-time daily study contributions synced directly from your database activity log.
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 self-end sm:self-auto bg-slate-50/80 px-3 py-1.5 rounded-2xl border border-slate-200/70 shadow-2xs">
          <span className="text-[11px] font-extrabold text-slate-400 uppercase">Less</span>
          <div className="w-3.5 h-3.5 rounded-xs bg-slate-100 border border-slate-200/60" />
          <div className="w-3.5 h-3.5 rounded-xs bg-blue-100 border border-blue-200" />
          <div className="w-3.5 h-3.5 rounded-xs bg-blue-300 border border-blue-400" />
          <div className="w-3.5 h-3.5 rounded-xs bg-blue-500 border border-blue-600" />
          <div className="w-3.5 h-3.5 rounded-xs bg-[#172554] border border-blue-900" />
          <span className="text-[11px] font-extrabold text-slate-400 uppercase">More</span>
        </div>
      </div>

      {/* Heatmap Grid Wrapper - Stretches 100% Full Content Width */}
      <div className="w-full overflow-x-auto pb-2 scrollbar-thin">
        <div className="w-full min-w-[760px] flex flex-col">
          {/* Months Header */}
          <div className="flex text-[11px] font-extrabold text-slate-400 mb-2 pl-7 relative h-5">
            {monthLabels.map((m, idx) => (
              <span
                key={idx}
                style={{ left: `${(m.index / grid.length) * 100}%` }}
                className="absolute transform -translate-x-1/2 tracking-wide"
              >
                {m.name}
              </span>
            ))}
          </div>

          <div className="flex items-start gap-2 pt-1 w-full">
            {/* Days Column Labels */}
            <div className="flex flex-col justify-between h-[106px] text-[10px] font-extrabold text-slate-400 pr-1 select-none shrink-0">
              <span className="leading-none">Mon</span>
              <span className="leading-none opacity-0">Tue</span>
              <span className="leading-none">Wed</span>
              <span className="leading-none opacity-0">Thu</span>
              <span className="leading-none">Fri</span>
              <span className="leading-none opacity-0">Sat</span>
              <span className="leading-none">Sun</span>
            </div>

            {/* Grid Columns Distributed Across Full Width */}
            <div className="flex-1 flex justify-between items-center gap-1 w-full">
              {grid.map((col, colIdx) => (
                <div key={colIdx} className="flex-1 flex flex-col gap-1 items-center">
                  {col.map((day) => {
                    const dateFormatted = day.dateObj.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    });
                    const tooltipText = `${dateFormatted}: ${day.count} ${
                      day.count === 1 ? 'activity' : 'activities'
                    } completed`;

                    return (
                      <motion.div
                        key={day.dateStr}
                        whileHover={{ scale: 1.35, zIndex: 20 }}
                        transition={{ duration: 0.15 }}
                        className={`w-full max-w-[14px] aspect-square rounded-xs border transition-all cursor-pointer relative group ${getColorClass(
                          day.count
                        )}`}
                      >
                        {/* Tooltip */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-30 pointer-events-none">
                          <div className="bg-[#0F172A] text-white text-[10px] font-extrabold py-1 px-3 rounded-xl shadow-xl whitespace-nowrap border border-blue-500/30 backdrop-blur-md">
                            {tooltipText}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
