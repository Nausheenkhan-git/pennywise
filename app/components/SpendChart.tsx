'use client';

import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMoney } from '../lib/currency';

export type ChartPoint = { label: string; value: number };

export default function SpendChart({
  data,
  currency,
  reference,
  referenceLabel,
}: {
  data: ChartPoint[];
  currency: string;
  reference?: number;
  referenceLabel?: string;
}) {
  const tick = { fill: 'var(--muted)', fontSize: 12 };
  return (
    <div role="img" aria-label={`Spending chart: ${data.map((d) => `${d.label} ${formatMoney(d.value, currency)}`).join(', ')}`} className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--rule)" />
          <XAxis dataKey="label" tick={tick} axisLine={{ stroke: 'var(--rule)' }} tickLine={false} />
          <YAxis tick={tick} axisLine={false} tickLine={false} width={48} tickFormatter={(v: number) => new Intl.NumberFormat('en', { notation: 'compact' }).format(v)} />
          <Tooltip
            cursor={{ fill: 'var(--rule)', opacity: 0.4 }}
            formatter={(value) => [formatMoney(Number(value), currency), 'Spent']}
            contentStyle={{ background: 'var(--surface)', border: '1px solid var(--rule)', borderRadius: 6, color: 'var(--ink)', fontSize: 13 }}
            labelStyle={{ color: 'var(--muted)' }}
          />
          {reference !== undefined && reference > 0 && (
            <ReferenceLine
              y={reference}
              stroke="var(--spend)"
              strokeDasharray="4 4"
              label={{ value: referenceLabel ?? 'Budget', fill: 'var(--spend)', fontSize: 11, position: 'insideTopRight' }}
            />
          )}
          <Bar dataKey="value" fill="var(--ink)" radius={[2, 2, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
