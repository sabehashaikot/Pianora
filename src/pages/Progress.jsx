import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Flame, Clock, Trophy, Mic, BookOpen, TrendingUp, Calendar, Play } from 'lucide-react';
import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip } from 'recharts';
import {
  calculateStreak, formatMinutes, relativeDay, formatDate, scoreColor,
} from '@/lib/practiceUtils';
import ReflectionForm from '@/components/ReflectionForm';

export default function Progress() {
  const [loading, setLoading] = useState(true);
  const [recordings, setRecordings] = useState([]);
  const [reflections, setReflections] = useState([]);
  const [pieces, setPieces] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [goals, setGoals] = useState([]);
  const [showReflect, setShowReflect] = useState(false);

  useEffect(() => {
    (async () => {
      const [recs, refs, p, t, g] = await Promise.all([
        base44.entities.Recording.list('-recorded_date', 200),
        base44.entities.Reflection.list('-practice_date', 200),
        base44.entities.Piece.list(),
        base44.entities.PracticeTask.list('-assigned_date', 200),
        base44.entities.Goal.list(),
      ]);
      setRecordings(recs || []);
      setReflections(refs || []);
      setPieces(p || []);
      setTasks(t || []);
      setGoals(g || []);
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return <div className="pt-20 flex justify-center"><div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" /></div>;
  }

  const streak = calculateStreak(reflections.map((r) => r.practice_date));
  const totalMinutes = reflections.reduce((s, r) => s + (r.session_minutes || 0), 0);
  const completedGoals = goals.filter((g) => g.status === 'completed').length;
  const weekData = buildWeekData(reflections);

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
        <button onClick={() => setShowReflect(true)} className="btn-ghost text-sm px-3 py-2">
          <BookOpen className="w-4 h-4" /> Reflect
        </button>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatBig icon={Flame} value={streak} label="day streak" tone="accent" />
        <StatBig icon={Clock} value={formatMinutes(totalMinutes)} label="total practice" tone="primary" />
        <StatBig icon={Trophy} value={completedGoals} label="goals met" tone="violet" />
        <StatBig icon={Mic} value={recordings.length} label="recordings" tone="muted" />
      </div>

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

      {/* Recording timeline */}
      <section>
        <h2 className="font-display text-xl font-semibold mb-3">Recording timeline</h2>
        {recordings.length === 0 ? (
          <div className="card p-6 text-center">
            <Mic className="w-8 h-8 mx-auto text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground mt-2">No recordings yet. Your first take starts the journey.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recordings.slice(0, 12).map((r) => (
              <div key={r.id} className="card p-3.5 flex items-center gap-3">
                <span className="grid place-items-center w-11 h-11 rounded-xl bg-primary/10 text-primary">
                  <Play className="w-5 h-5 ml-0.5" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{r.piece_title}{r.section_name ? ` · ${r.section_name}` : ''}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(r.recorded_date, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                </div>
                {r.audio_url && <audio controls src={r.audio_url} className="h-8 max-w-[120px]" />}
                <span className={`font-display text-lg font-bold ${scoreColor(r.overall_score)}`}>{r.overall_score}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reflections */}
      <section>
        <h2 className="font-display text-xl font-semibold mb-3">Reflection journal</h2>
        {reflections.length === 0 ? (
          <div className="card p-6 text-center">
            <BookOpen className="w-8 h-8 mx-auto text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground mt-2">Reflect after practice to see your thinking evolve.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {reflections.slice(0, 10).map((r) => (
              <div key={r.id} className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs font-semibold text-muted-foreground">{relativeDay(r.practice_date)}</span>
                  {r.piece_title && <span className="text-xs text-muted-foreground">· {r.piece_title}</span>}
                  {r.session_minutes > 0 && <span className="text-xs text-muted-foreground">· {r.session_minutes}m</span>}
                </div>
                <div className="space-y-1.5 text-sm">
                  {r.improved_part && <p><span className="text-emerald-600 font-semibold">↑ Improved:</span> <span className="text-foreground/80">{r.improved_part}</span></p>}
                  {r.difficult_part && <p><span className="text-rose-500 font-semibold">↓ Tricky:</span> <span className="text-foreground/80">{r.difficult_part}</span></p>}
                  {r.focus_next && <p><span className="text-primary font-semibold">→ Next:</span> <span className="text-foreground/80">{r.focus_next}</span></p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {showReflect && (
        <ReflectionForm
          onSubmit={async (data) => {
            await base44.entities.Reflection.create({ ...data, practice_date: new Date().toISOString().split('T')[0] });
            setReflections((prev) => [{ ...data, practice_date: new Date().toISOString().split('T')[0], id: 'temp' + Date.now() }, ...prev]);
            setShowReflect(false);
          }}
          onCancel={() => setShowReflect(false)}
        />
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