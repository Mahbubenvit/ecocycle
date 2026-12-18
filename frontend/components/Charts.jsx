'use client';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHART_COLORS } from '@/lib/utils';

export function ChartCard({ title, subtitle, children, empty, height = 280 }) {
  return (
    <section className="dash-card">
      <h3 className="font-display text-lg font-semibold text-secondary">{title}</h3>
      {subtitle && <p className="text-xs text-base-content/55">{subtitle}</p>}
      <div className="mt-3" style={{ height }}>
        {empty ? <div className="grid h-full place-items-center text-sm text-base-content/45">No data yet</div> : children}
      </div>
    </section>
  );
}

const axis = { fontSize: 11, fill: '#5b6b60' };
const tip = { borderRadius: 12, border: '1px solid #e5e0d0', fontSize: 12 };

export function Bars({ data, x, keys, colors = CHART_COLORS, stacked, horizontal }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ece7d8" vertical={false} horizontal={!horizontal} />
        {horizontal ? <XAxis type="number" tick={axis} /> : <XAxis dataKey={x} tick={axis} interval="preserveStartEnd" />}
        {horizontal ? <YAxis type="category" dataKey={x} tick={axis} width={90} /> : <YAxis tick={axis} allowDecimals={false} />}
        <Tooltip contentStyle={tip} cursor={{ fill: 'rgba(29,122,75,.06)' }} />
        {keys.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {keys.map((k, i) => (
          <Bar key={k.key} dataKey={k.key} name={k.name} stackId={stacked ? 's' : undefined} fill={colors[i % colors.length]} radius={stacked ? 0 : [6, 6, 0, 0]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Lines({ data, x, keys, colors = CHART_COLORS }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ece7d8" vertical={false} />
        <XAxis dataKey={x} tick={axis} interval="preserveStartEnd" />
        <YAxis tick={axis} />
        <Tooltip contentStyle={tip} />
        {keys.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {keys.map((k, i) => (
          <Line key={k.key} type="monotone" dataKey={k.key} name={k.name} stroke={colors[i % colors.length]} strokeWidth={2.5} dot={{ r: 3 }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data, nameKey = 'name', valueKey = 'value', colors = CHART_COLORS }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey={valueKey} nameKey={nameKey} innerRadius="55%" outerRadius="82%" paddingAngle={2} stroke="none">
          {data.map((d, i) => <Cell key={i} fill={d.color || colors[i % colors.length]} />)}
        </Pie>
        <Tooltip contentStyle={tip} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
