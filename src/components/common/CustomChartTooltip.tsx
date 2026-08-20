'use client';

export function CustomPieTooltip({ active, payload }: any) {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-3.5 shadow-2xl text-xs font-vazirmatn text-white space-y-1.5 z-50">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: data.payload.fill || data.color || '#3B82F6' }}
          />
          <span className="font-bold text-slate-100">{data.name}</span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-800 text-[11px]">
          <span className="text-slate-400">تعداد / مقدار:</span>
          <span className="font-mono font-bold text-emerald-400">
            {typeof data.value === 'number' ? Number(data.value).toLocaleString('fa-IR') : data.value}
          </span>
        </div>
      </div>
    );
  }
  return null;
}

export function CustomAreaTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-3.5 shadow-2xl text-xs font-vazirmatn text-white space-y-2 z-50">
        <span className="font-bold text-slate-300 block border-b border-slate-800 pb-1 font-mono">
          {label}
        </span>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.stroke || entry.color || '#3B82F6' }} />
              <span className="text-slate-300">{entry.name}:</span>
            </div>
            <span className="font-mono font-bold text-slate-100">
              {typeof entry.value === 'number' ? Number(entry.value).toLocaleString('fa-IR') : entry.value}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}
