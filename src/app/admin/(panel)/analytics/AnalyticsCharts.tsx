'use client'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'

const TOOLTIP_STYLE = { background: '#1a1e2b', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, fontSize: 12, color: '#fff' }
const CARD = 'bg-[#13161f] border border-white/5 rounded-2xl'

export interface DataPoint { date: string; revenue: number; orders: number }
export interface Share { name: string; value: number; color: string }

function ShareCard({ title, data, empty }: { title: string; data: Share[]; empty: string }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  return (
    <div className={`${CARD} p-6`}>
      <h2 className="text-lg font-bold text-white mb-6">{title}</h2>
      {total === 0 ? (
        <p className="text-sm text-white/30">{empty}</p>
      ) : (
        <div className="flex items-center gap-8">
          <ResponsiveContainer width={160} height={160}>
            <PieChart>
              <Pie data={data} cx="50%" cy="50%" innerRadius={44} outerRadius={72} paddingAngle={3} dataKey="value">
                {data.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v: unknown) => [`${v} orders`, '']} contentStyle={TOOLTIP_STYLE} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex-1 space-y-2.5">
            {data.map(s => (
              <div key={s.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                  <span className="text-white/50">{s.name}</span>
                </div>
                <span className="font-semibold text-white">{Math.round((s.value / total) * 100)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function AnalyticsCharts({ data, channels, methods }: { data: DataPoint[]; channels: Share[]; methods: Share[] }) {
  return (
    <>
      <div className={`${CARD} p-6`}>
        <h2 className="text-lg font-bold text-white mb-6">Revenue Over Time</h2>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="aRevGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4ade80" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#4ade80" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.3)' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.3)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} allowDecimals={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: unknown) => [`$${Number(v).toFixed(2)}`, 'Revenue']} />
            <Area type="monotone" dataKey="revenue" stroke="#4ade80" strokeWidth={2.5} fill="url(#aRevGrad)" dot={false} activeDot={{ r: 4, fill: '#4ade80' }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className={`${CARD} p-6`}>
        <h2 className="text-lg font-bold text-white mb-6">Orders</h2>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.3)' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.3)' }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="orders" fill="#60a5fa" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ShareCard title="Orders by Channel" data={channels} empty="No orders in this period yet." />
        <ShareCard title="Payment Methods" data={methods} empty="No orders in this period yet." />
      </div>
    </>
  )
}
