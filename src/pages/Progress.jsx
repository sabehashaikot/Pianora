import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Flame, Clock, CheckCircle, Music2, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import {
  calculateStreak, formatMinutes, statusStyle, statusLabels,
} from '@/lib/practiceUtils';

const STATUS_COMPLETION = { new: 0, learning: 25, improving: 50, confident: 75, mastered: 100 };

export default function Progress() {
  const [loading, setLoading] = useState(true);
  const [recordings, setRecordings] = useState([]);
  const [reflections, setReflections] = useState([]);
  const [pieces, setPieces] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [sections, setSections] = useState([]);

  useEffect(() => {
    (async () => {
      const [recs, refs, p, t, secs] = await Promise.all([
        base44.entities.Recording.list('-recorded_date', 200),
        base44.entities.Reflection.list('-practice_date', 200),
        base44.entities.Piece.list(),
        base44.entities.PracticeTask.list('-assigned_date', 200),
        base44.entities.Section.list('-created_date', 200),
      ]);
      setRecordings(recs || []);
      setReflections(refs || []);
      setPieces(p || []);
      setTasks(t || []);
      setSections(secs || []);
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return <div className="pt-20 flex justify-center"><div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" /></div>;
  }

  const streak = calculateStreak(reflections.map((r) => r.practice_date));
  const totalMinutes = reflections.reduce((s, r) => s + (r.session_minutes || 0), 0);
  const sessionsCompleted = new Set(reflections.filter((r) => (r.session_minutes || 0) > 0).map((r) => r.practice_date)).size;
  const weekData = buildWeekData(reflections);
  const pieceCompletion = pieces.map((p) => {
    const pieceSections = sections.filter((s) => s.piece_id === p.id);
    const completion = pieceSections.length === 0 ? 0 : Math.round(
      pieceSections.reduce((sum, s) => sum + (STATUS_COMPLETION[s.status] || 0), 0) / pieceSections.length
    );
    return { title: p.title, completion };
  });

  // most practiced pieces
  const pieceCounts = {};
  recordings.forEach((r) => { pieceCounts[r.piece_title] = (pieceCounts[r.piece_title] || 0) + 1; });
  const topPieces = Object.entries(pieceCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);

  // improvement trend: compare first vs last overall score per piece
  const trend = computeTrend(recordings);

  return (
    <div className="space-y-6 pt-2 animate-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">Your progress</h1>
          <p className="text-sm text-muted-foreground">Growth you can hear and feel.</p>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatBig icon={Clock} value={formatMinutes(totalMinutes)} label="practice time" tone="primary" />
        <StatBig icon={CheckCircle} value={sessionsCompleted} label="sessions" tone="accent" />
        <StatBig icon={Flame} value={streak} label="day streak" tone="violet" />
        <StatBig icon={Music2} value={pieces.length} label="pieces" tone="muted" />
      </div>

      {/* Section progress */}
      {sections.length > 0 && (
        <section className="card p-5">
          <h2 className="font-semibold text-sm mb-3">Section progress</h2>
          <div className="space-y-2.5">
            {['new', 'learning', 'improving', 'confident', 'mastered'].map((status) => {
              const count = sections.filter((s) => s.status === status).length;
              if (count === 0) return null;
              const pct = Math.round((count / sections.length) * 100);
              return (
                <div key={status} className="flex items-center gap-3">
                  <span className={`pill ${statusStyle[status]} w-20 justify-center`}>{statusLabels[status]}</span>
                  <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums w-6 text-right">{count}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Piece completion */}
      {pieces.length > 0 && (
        <section className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Music2 className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-sm">Piece completion</h2>
          </div>
          <div style={{ height: Math.max(120, pieces.length * 44) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pieceCompletion} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis type="category" dataKey="title" tickLine={false} axisLine={false} width={110} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip
                  cursor={{ fill: 'hsl(var(--muted))' }}
                  contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px -8px rgba(0,0,0,0.2)', fontSize: 12 }}
                  formatter={(v) => [`${v}%`, 'Complete']}
                />
                <Bar dataKey="completion" radius={[0, 6, 6, 0]} fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Weekly chart */}
      <section className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-primary" />
          <h2 className="font-semibold text-sm">Practice this week</h2>
        </div>
        <div className="h-32">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip
                cursor={{ fill: 'hsl(var(--muted))' }}
                contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px -8px rgba(0,0,0,0.2)', fontSize: 12 }}
                formatter={(v) => [`${v} min`, 'Practice']}
              />
              <Bar dataKey="minutes" radius={[6, 6, 0, 0]} fill="hsl(var(--primary))" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Improvement trend */}
      {trend.length > 0 && (
        <section className="card p-5 bg-gradient-to-br from-emerald-50 to-transparent">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <h2 className="font-semibold text-sm">Improvement trends</h2>
          </div>
          <div className="space-y-2">
            {trend.map((t) => (
              <div key={t.title} className="flex items-center justify-between">
                <span className="text-sm font-medium truncate flex-1">{t.title}</span>
                <span className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground tabular-nums">{t.first} → {t.last}</span>
                  <span className={`font-bold ${t.delta >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                    {t.delta >= 0 ? '+' : ''}{t.delta}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Most practiced */}
      {topPieces.length > 0 && (
        <section className="card p-5">
          <h2 className="font-semibold text-sm mb-3">Most recorded pieces</h2>
          <div className="space-y-2">
            {topPieces.map(([title, count], i) => (
              <div key={title} className="flex items-center gap-3">
                <span className="grid place-items-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold">{i + 1}</span>
                <span className="text-sm flex-1 truncate">{title}</span>
                <span className="text-xs text-muted-foreground">{count} take{count !== 1 ? 's' : ''}</span>
              </div>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}

function StatBig({ icon: Icon, value, label, tone }) {
  const tones = {
    accent: 'bg-accent/15 text-accent',
    primary: 'bg-primary/10 text-primary',
    violet: 'bg-violet-100 text-violet-600',
    muted: 'bg-secondary text-secondary-foreground',
  };
  return (
    <div className="card p-4">
      <span className={`grid place-items-center w-9 h-9 rounded-xl mb-2 ${tones[tone]}`}>
        <Icon className="w-[18px] h-[18px]" />
      </span>
      <div className="font-display text-2xl font-bold leading-none">{value}</div>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

function buildWeekData(reflections) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    const minutes = reflections.filter((r) => r.practice_date === key).reduce((s, r) => s + (r.session_minutes || 0), 0);
    out.push({ day: days[d.getDay()], minutes });
  }
  return out;
}

function computeTrend(recordings) {
  const byPiece = {};
  recordings.forEach((r) => {
    if (!r.overall_score) return;
    if (!byPiece[r.piece_title]) byPiece[r.piece_title] = [];
    byPiece[r.piece_title].push(r);
  });
  const out = [];
  Object.entries(byPiece).forEach(([title, recs]) => {
    if (recs.length < 2) return;
    const sorted = [...recs].sort((a, b) => new Date(a.recorded_date) - new Date(b.recorded_date));
    out.push({ title, first: sorted[0].overall_score, last: sorted[sorted.length - 1].overall_score, delta: sorted[sorted.length - 1].overall_score - sorted[0].overall_score });
  });
  return out.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 3);
}