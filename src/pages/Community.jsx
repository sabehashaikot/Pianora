import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import {
  Plus, X, Download, HandHeart, Music2, CheckCircle2, Circle, Lightbulb,
} from 'lucide-react';
import { formatDate } from '@/lib/practiceUtils';
import PullToRefresh from '@/components/PullToRefresh';

const OPPORTUNITY_TIPS = [
  { icon: '🎹', text: 'Ask your piano teacher or music studio about local performances.' },
  { icon: '📚', text: 'Contact your local library to see if they host community concerts.' },
  { icon: '❤️', text: 'Reach out to hospitals or senior living communities that welcome volunteer musicians.' },
  { icon: '🏛️', text: "Check your city's parks and recreation department for community events." },
  { icon: '🎭', text: 'Look for local arts organizations, music festivals, and cultural events.' },
  { icon: '⛪', text: 'Ask community centers or places of worship if they host musical performances.' },
];

const FUNDRAISER_CHECKLIST = [
  'Set a fundraising goal & choose a beneficiary',
  'Pick a date and book a venue (school, community center, church)',
  'Recruit fellow student performers',
  'Create a simple program / setlist',
  'Promote on social media & school channels',
  'Print programs & signage',
  'Arrange a piano + sound check (day before)',
  'Set up a donations table & QR code',
  'Thank donors & send a recap to the beneficiary',
];

const FUNDRAISER_TIPS = [
  'Lead with story — share why the cause matters to you.',
  'Partner with an existing event (school concert, festival) to boost turnout.',
  'Offer a "name a song" donation tier where donors pick an encore.',
  'Film a short recap video for socials to thank donors and attract next time.',
];

export default function Community() {
  const [tab, setTab] = useState('opportunities');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddLog, setShowAddLog] = useState(false);

  const load = async () => {
    const l = await base44.entities.VolunteerLog.list('-performance_date', 100);
    setLogs(l || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const totalHours = logs.reduce((s, l) => s + (l.hours || 0), 0);

  return (
    <PullToRefresh onRefresh={load}>
    <div className="space-y-5 pt-2 animate-in">
      <div>
        <h1 className="font-display text-2xl font-semibold">Community Corner</h1>
        <p className="text-sm text-muted-foreground">Share your music where it matters.</p>
      </div>

      <div className="flex gap-1 rounded-full bg-secondary p-1">
        {[
          { id: 'opportunities', label: 'Opportunities' },
          { id: 'fundraiser', label: 'Fundraiser Guide' },
          { id: 'log', label: 'Volunteer Log' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${tab === t.id ? 'bg-card shadow-sm text-primary' : 'text-muted-foreground'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'opportunities' && (
        <div className="space-y-4">
          <div className="card p-5 bg-gradient-to-br from-primary/10 to-transparent">
            <div className="flex items-center gap-2 mb-1.5">
              <Music2 className="w-6 h-6 text-primary" />
              <h2 className="font-display text-lg font-semibold">How to Find Performance Opportunities</h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Looking for places to perform or volunteer? Every community is different, so here are some great places to start your search.
            </p>
          </div>

          <div className="space-y-2.5">
            {OPPORTUNITY_TIPS.map((tip, i) => (
              <div key={i} className="card p-4 flex items-start gap-3">
                <span className="text-xl leading-none mt-0.5">{tip.icon}</span>
                <p className="text-sm text-foreground/90">{tip.text}</p>
              </div>
            ))}
          </div>

          <div className="card p-4 bg-secondary/60">
            <p className="text-sm text-muted-foreground text-center">
              These are great starting points to help you discover performance opportunities near you.
            </p>
          </div>
        </div>
      )}

      {tab === 'fundraiser' && (
        <div className="space-y-4">
          <div className="card p-5 bg-gradient-to-br from-accent/10 to-transparent">
            <Music2 className="w-8 h-8 text-accent mb-2" />
            <h2 className="font-display text-lg font-semibold">Organize a Benefit Concert</h2>
            <p className="text-sm text-muted-foreground mt-1">A step-by-step guide for student-led fundraisers.</p>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-sm mb-3">Planning checklist</h3>
            <div className="space-y-2.5">
              {FUNDRAISER_CHECKLIST.map((item, i) => (
                <div key={i} className="flex items-start gap-2.5 text-sm">
                  <Circle className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="w-4 h-4 text-accent" />
              <h3 className="font-semibold text-sm">Promotion &amp; fundraising tips</h3>
            </div>
            <div className="space-y-2.5">
              {FUNDRAISER_TIPS.map((tip, i) => (
                <div key={i} className="flex items-start gap-2.5 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span className="text-foreground/80">{tip}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-sm mb-3">Event timeline</h3>
            <div className="space-y-3">
              {[
                ['6–8 weeks out', 'Set goal, book venue, confirm performers'],
                ['4 weeks out', 'Finalize program, start promotion'],
                ['1 week out', 'Print programs, confirm piano & sound'],
                ['Day before', 'Sound check, prep donations table'],
                ['Day of', 'Perform, thank donors, film recap'],
              ].map(([when, what]) => (
                <div key={when} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-accent" />
                    <span className="w-px flex-1 bg-border mt-1" />
                  </div>
                  <div className="pb-1">
                    <p className="text-xs font-semibold text-accent-foreground/70">{when}</p>
                    <p className="text-sm">{what}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'log' && (
        <div className="space-y-4">
          <div className="card p-5 flex items-center justify-between bg-gradient-to-br from-primary/5 to-transparent">
            <div>
              <p className="font-display text-3xl font-bold">{totalHours}</p>
              <p className="text-xs text-muted-foreground">volunteer hours logged</p>
            </div>
            <HandHeart className="w-10 h-10 text-primary/30" />
          </div>

          <div className="flex gap-2">
            <button onClick={() => setShowAddLog(true)} className="btn-primary flex-1">
              <Plus className="w-4 h-4" /> Log performance
            </button>
            <button onClick={() => exportLogs(logs)} className="btn-ghost">
              <Download className="w-4 h-4" /> Export
            </button>
          </div>

          <div className="space-y-2.5">
            {logs.map((l) => (
              <div key={l.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm">{l.organization}</p>
                  <span className="pill bg-accent/15 text-accent-foreground">{l.hours}h</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{formatDate(l.performance_date, { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                {l.pieces_performed && <p className="text-xs text-muted-foreground mt-1">Played: {l.pieces_performed}</p>}
                {l.description && <p className="text-sm text-foreground/80 mt-2">{l.description}</p>}
              </div>
            ))}
            {logs.length === 0 && (
              <div className="card p-8 text-center">
                <HandHeart className="w-8 h-8 mx-auto text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground mt-2">No performances logged yet.</p>
              </div>
            )}
          </div>

          {showAddLog && <AddLogModal onClose={() => setShowAddLog(false)} onSaved={() => { setShowAddLog(false); load(); }} />}
        </div>
      )}
    </div>
    </PullToRefresh>
  );
}

function exportLogs(logs) {
  const title = 'Pianora Volunteer Log';
  const header = 'Date,Organization,Hours,Pieces Performed,Description';
  const rows = logs.map((l) =>
    `"${l.performance_date || ''}","${(l.organization || '').replace(/"/g, '""')}","${l.hours || 0}","${(l.pieces_performed || '').replace(/"/g, '""')}","${(l.description || '').replace(/"/g, '""')}"`
  ).join('\n');
  const csv = `${title}\n\n${header}\n${rows}`;
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Pianora Volunteer Log.csv';
  a.click();
  URL.revokeObjectURL(url);
}

function AddLogModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ performance_date: new Date().toISOString().split('T')[0], organization: '', hours: 1, pieces_performed: '', description: '' });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.organization.trim()) return;
    setSaving(true);
    await base44.entities.VolunteerLog.create({ ...form, hours: Number(form.hours) });
    setSaving(false);
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl p-5 space-y-3 animate-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold">Log a performance</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-secondary"><X className="w-5 h-5" /></button>
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Date</label>
          <input type="date" value={form.performance_date} onChange={(e) => setForm({ ...form, performance_date: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Organization</label>
          <input value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} placeholder="Sunset Senior Center" className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Hours</label>
            <input type="number" step="0.5" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Pieces</label>
            <input value={form.pieces_performed} onChange={(e) => setForm({ ...form, pieces_performed: e.target.value })} placeholder="Moonlight Sonata" className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm" />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Notes</label>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} placeholder="What was the experience like?" className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm resize-none" />
        </div>
        <button onClick={save} disabled={saving} className="btn-primary w-full">
          <Plus className="w-4 h-4" /> {saving ? 'Saving…' : 'Save log'}
        </button>
      </div>
    </div>
  );
}