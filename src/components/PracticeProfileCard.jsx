import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { User as UserIcon, GraduationCap, Clock, Trophy, Calendar, Target, Pencil, Check, Loader2 } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const GOAL_OPTIONS = [
  'Prepare for a Competition',
  'Prepare for a Recital',
  'Prepare for a Piano Exam',
  'Improve Technique',
  'Build a Consistent Practice Habit',
  'Learn Piano for Fun',
];

export default function PracticeProfileCard({ user, onUpdated }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    username: '',
    grade: 6,
    years_playing: 1,
    skill_level: 'Beginner',
    lesson_day: '',
    primary_goal: '',
  });

  useEffect(() => {
    if (user) {
      setForm({
        username: user.username || '',
        grade: user.grade || 6,
        years_playing: user.years_playing || 1,
        skill_level: user.skill_level || 'Beginner',
        lesson_day: user.lesson_day || '',
        primary_goal: user.primary_goal || '',
      });
    }
  }, [user]);

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await base44.auth.updateMe({
        username: form.username,
        grade: Number(form.grade),
        years_playing: Number(form.years_playing),
        skill_level: form.skill_level,
        lesson_day: form.lesson_day || null,
        primary_goal: form.primary_goal || null,
      });
      // Re-fetch the user to ensure we have the latest persisted data.
      const freshUser = await base44.auth.me().catch(() => null);
      const updatedUser = freshUser || { ...user, ...form };
      if (onUpdated) onUpdated(updatedUser);
      setForm({
        username: updatedUser.username || '',
        grade: updatedUser.grade || 6,
        years_playing: updatedUser.years_playing || 1,
        skill_level: updatedUser.skill_level || 'Beginner',
        lesson_day: updatedUser.lesson_day || '',
        primary_goal: updatedUser.primary_goal || '',
      });
      setEditing(false);
    } catch (e) {
      setError(e?.message || 'Could not save. Please try again.');
    }
    setSaving(false);
  };

  const fields = [
    { icon: UserIcon, label: 'Username', value: form.username || '—' },
    { icon: GraduationCap, label: 'Grade', value: `Grade ${form.grade}` },
    { icon: Clock, label: 'Years playing', value: `${form.years_playing} yr` },
    { icon: Trophy, label: 'Skill level', value: form.skill_level },
    { icon: Calendar, label: 'Lesson day', value: form.lesson_day || 'No lesson day' },
    { icon: Target, label: 'Primary goal', value: form.primary_goal || 'Not set' },
  ];

  return (
    <section className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg font-semibold">Practice profile</h2>
        {!editing ? (
          <button onClick={() => setEditing(true)} className="text-xs font-semibold text-primary flex items-center gap-1">
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
        ) : (
          <button onClick={save} disabled={saving} className="text-xs font-semibold text-primary flex items-center gap-1">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save
          </button>
        )}
      </div>

      {error && <div className="mb-3 p-2.5 rounded-2xl bg-destructive/10 text-destructive text-xs">{error}</div>}

      {!editing ? (
        <div className="grid grid-cols-2 gap-3">
          {fields.map((f) => (
            <div key={f.label} className="flex items-center gap-2.5">
              <span className="grid place-items-center w-9 h-9 rounded-xl bg-secondary text-primary">
                <f.icon className="w-4 h-4" />
              </span>
              <div>
                <p className="text-[11px] text-muted-foreground">{f.label}</p>
                <p className="text-sm font-semibold">{f.value}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Username</label>
            <input
              type="text"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="pianist_alex"
              className="mt-1 w-full rounded-2xl border border-input bg-background px-3 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Grade</label>
              <select value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-3 py-2.5 text-sm">
                {[6, 7, 8, 9, 10, 11, 12].map((g) => <option key={g} value={g}>Grade {g}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Years playing</label>
              <input type="number" min="0" step="0.5" value={form.years_playing} onChange={(e) => setForm({ ...form, years_playing: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-3 py-2.5 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Skill level</label>
              <select value={form.skill_level} onChange={(e) => setForm({ ...form, skill_level: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-3 py-2.5 text-sm">
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Lesson day</label>
              <select value={form.lesson_day} onChange={(e) => setForm({ ...form, lesson_day: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-3 py-2.5 text-sm">
                <option value="">No lesson day</option>
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Primary goal</label>
            <select value={form.primary_goal} onChange={(e) => setForm({ ...form, primary_goal: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-3 py-2.5 text-sm">
              <option value="">Not set</option>
              {GOAL_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        </div>
      )}
    </section>
  );
}