import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import {
  Plus, Music2, ChevronDown, ChevronRight, Trash2, Lightbulb, Sparkles, Target, Loader2, Pencil,
} from 'lucide-react';
import {
  todayDateStr, addDays, statusStyle, statusLabels, formatDate, priorityStyle,
} from '@/lib/practiceUtils';
import { mergeWithCachedProfile } from '@/lib/profileCache';
import WeekCalendar from '@/components/planner/WeekCalendar';
import DayPlan from '@/components/planner/DayPlan';
import FirstPieceSetup from '@/components/planner/FirstPieceSetup';
import EditPieceModal from '@/components/planner/EditPieceModal';
import EditSectionModal from '@/components/planner/EditSectionModal';
import EditTaskModal from '@/components/planner/EditTaskModal';
import EditEventModal from '@/components/planner/EditEventModal';
import PiecePicker from '@/components/planner/PiecePicker';
import { createEventForPiece, eventPieces } from '@/lib/pieceEvent';
import { Modal, Label, Input, Textarea } from '@/components/planner/FormPrimitives';
import { BottomSheetSelect } from '@/components/ui/bottom-sheet-select';
import { buildWeekPlan } from '@/lib/weekPlan';
import { seedInitialWeekPlan } from '@/lib/seedInitialPlan';
import { getPersonalization, getUpcomingEvents, EVENT_META, daysUntil, getEventDayMap, getEventDayMessage } from '@/lib/personalization';
import PullToRefresh from '@/components/PullToRefresh';

const PIECE_TINTS = ['bg-violet-100 text-violet-700', 'bg-orange-100 text-orange-700', 'bg-teal-100 text-teal-700'];

export default function Planner() {
  const [loading, setLoading] = useState(true);
  const [pieces, setPieces] = useState([]);
  const [sections, setSections] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [reflections, setReflections] = useState([]);
  const [goals, setGoals] = useState([]);
  const [events, setEvents] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [lessonDay, setLessonDay] = useState(null);
  const [practiceDays, setPracticeDays] = useState([]);
  const [dailyMinutes, setDailyMinutes] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const [expanded, setExpanded] = useState(null);
  const [generating, setGenerating] = useState(false);

  const today = todayDateStr();
  const [ty, tm, tdd] = today.split('-').map(Number);
  const weekStart = addDays(today, -new Date(ty, tm - 1, tdd).getDay());
  const [selectedDay, setSelectedDay] = useState(today);
  const [visibleWeekStart, setVisibleWeekStart] = useState(weekStart);
  // The plan must cover the visible week, not just the current week. When the user
  // navigates forward/backward, we extend the plan range so event days and the
  // adaptive schedule are available for any visible date.
  const planStart = visibleWeekStart < weekStart ? visibleWeekStart : weekStart;
  const planDays = 14 + Math.abs(Math.round((new Date(visibleWeekStart + 'T00:00:00') - new Date(weekStart + 'T00:00:00')) / 86400000));

  const load = async () => {
    const [p, s, t, r, g, e, recs] = await Promise.all([
      base44.entities.Piece.list('-created_date', 100),
      base44.entities.Section.list('-created_date', 200),
      base44.entities.PracticeTask.list('-assigned_date', 300),
      base44.entities.Reflection.list('-created_date', 200),
      base44.entities.Goal.list('-created_date', 100),
      base44.entities.CommunityEvent.list('date', 50),
      base44.entities.Recording.list('-recorded_date', 100),
    ]);
    setPieces(p || []);
    setSections(s || []);
    setTasks(t || []);
    setReflections(r || []);
    setGoals(g || []);
    setEvents(e || []);
    setRecordings(recs || []);
    const me = mergeWithCachedProfile(await base44.auth.me().catch(() => null));
    setUserProfile(me);
    if (me?.lesson_day) setLessonDay(me.lesson_day);
    if (Array.isArray(me?.practice_days)) setPracticeDays(me.practice_days);
    if (me?.daily_practice_minutes) setDailyMinutes(me.daily_practice_minutes);
    setLoading(false);
    return { pieces: p || [], sections: s || [], tasks: t || [], reflections: r || [], goals: g || [], events: e || [], recordings: recs || [], profile: me };
  };

  useEffect(() => {
    load();
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'addPiece') {
      setSearchParams({ modal: 'addPiece' });
    }
  }, []);

  const [userProfile, setUserProfile] = useState(null);
  const personalization = getPersonalization(userProfile, goals, pieces);

  const sectionsFor = (pieceId) => sections.filter((s) => s.piece_id === pieceId);
  const recommendations = buildRecommendations(pieces, sections, personalization);

  // Smart week plan: seeds every day from lesson notes + lesson day, adapts to practice.
  // Days before the account was created stay empty (no generated plan).
  const eventDates = getEventDayMap(pieces, goals);
  const weekPlan = buildWeekPlan(planStart, pieces, sections, tasks, reflections, lessonDay, practiceDays, dailyMinutes, personalization, recordings, userProfile?.created_date || null, eventDates, planDays);

  const dayInfo = {};
  for (let i = 0; i < planDays; i++) {
    const d = addDays(planStart, i);
    const p = weekPlan[d] || { items: [], isLesson: false };
    const persisted = tasks.filter((t) => (t.assigned_date || '').slice(0, 10) === d);
    const persistedDone = persisted.filter((t) => t.completed).length;
    const practiced = reflections.some((r) => (r.practice_date || '').slice(0, 10) === d && (r.session_minutes || 0) > 0);
    const planCount = p.items.length + (p.isLesson ? 1 : 0) + (p.isEvent ? 1 : 0);
    // Past days read as completed (plan shown crossed off); today/future count only real completions.
    // Event days always read as completed so the calendar never shows them as incomplete.
    const completed = p.isEvent ? planCount : (d < today ? Math.max(persistedDone, planCount) : persistedDone);
    dayInfo[d] = { total: Math.max(persisted.length, planCount), completed, practiced };
  }

  // Build the merged item list for the selected day
  const selPlan = weekPlan[selectedDay] || { items: [], isLesson: false };
  const persistedForDay = tasks.filter((t) => (t.assigned_date || '').slice(0, 10) === selectedDay);
  const isPast = selectedDay < today;
  const dayReflection = reflections.find((r) => (r.practice_date || '').slice(0, 10) === selectedDay && (r.session_minutes || 0) > 0);
  const covered = new Set();

  const dayItems = [];
  if (selPlan.isEvent) {
    const ev = getEventDayMessage(selPlan.eventType);
    dayItems.push({
      key: 'event',
      type: 'event',
      eventType: selPlan.eventType,
      emoji: ev.emoji,
      title: ev.title,
      message: ev.message,
      completed: isPast,
      toggleable: false,
    });
  } else {
    if (selPlan.isLesson) {
      dayItems.push({
        key: 'lesson',
        type: 'lesson',
        title: 'Piano lesson',
        focus: 'Review new material with your teacher and note any feedback to apply this week.',
        minutes: 30,
        completed: isPast,
        toggleable: false,
      });
    }
    persistedForDay.forEach((t) => {
      dayItems.push({
        key: 'task:' + t.id,
        persistedId: t.id,
        type: 'task',
        title: t.title,
        piece_title: t.piece_title,
        focus: t.focus,
        minutes: t.estimated_minutes,
        priority: t.priority,
        completed: !!t.completed,
        toggleable: !isPast,
      });
      covered.add(t.section_id || t.piece_id || t.title);
    });
    selPlan.items.forEach((it) => {
      if (covered.has(it.key)) return;
      dayItems.push({
        key: 'sugg:' + it.key,
        sugg: it,
        type: 'suggested',
        title: it.title,
        piece_title: it.piece_title,
        focus: it.focus,
        minutes: it.minutes,
        priority: it.priority || 'medium',
        completed: isPast,
        toggleable: !isPast,
      });
    });
  }

  const toggleTask = async (item) => {
    if (!item.toggleable) return;
    if (item.persistedId) {
      const t = tasks.find((x) => x.id === item.persistedId);
      const newCompleted = !t.completed;
      const prevTasks = tasks;
      // Optimistic update for instant checkbox feedback
      setTasks((prev) => prev.map((x) =>
        x.id === item.persistedId ? { ...x, completed: newCompleted, completed_date: newCompleted ? selectedDay : null } : x
      ));
      try {
        await base44.entities.PracticeTask.update(item.persistedId, {
          completed: newCompleted,
          completed_date: newCompleted ? selectedDay : null,
        });
      } catch {
        // Revert optimistic update if the database write fails
        setTasks(prevTasks);
      }
      load();
    } else if (item.sugg?.carryOverTaskId) {
      // Carry-over: mark the ORIGINAL incomplete task complete so it stops
      // carrying forward, instead of creating a duplicate for today.
      const it = item.sugg;
      const tempId = 'temp-' + Date.now();
      setTasks((prev) => [...prev, {
        id: tempId, title: it.title, piece_id: it.piece_id || null, piece_title: it.piece_title || null,
        section_id: it.section_id || null, assigned_date: selectedDay, estimated_minutes: it.minutes || 10,
        priority: 'medium', type: it.piece_id ? 'piece' : 'technique', completed: true, completed_date: selectedDay,
      }]);
      try {
        await base44.entities.PracticeTask.update(item.sugg.carryOverTaskId, {
          completed: true,
          completed_date: selectedDay,
        });
      } catch {}
      load();
    } else if (item.sugg) {
      const it = item.sugg;
      const tempId = 'temp-' + Date.now();
      setTasks((prev) => [...prev, {
        id: tempId, title: it.title, piece_id: it.piece_id || null, piece_title: it.piece_title || null,
        section_id: it.section_id || null, assigned_date: selectedDay, estimated_minutes: it.minutes || 10,
        priority: 'medium', type: it.piece_id ? 'piece' : 'technique', completed: true, completed_date: selectedDay,
      }]);
      try {
        await base44.entities.PracticeTask.create({
          title: it.title, piece_id: it.piece_id || null, piece_title: it.piece_title || null,
          section_id: it.section_id || null, focus: it.focus || '', assigned_date: selectedDay,
          estimated_minutes: it.minutes || 10, priority: 'medium', type: it.piece_id ? 'piece' : 'technique',
          completed: true, completed_date: selectedDay,
        });
      } catch {}
      load();
    }
  };

  const handleFirstPieceSaved = async () => {
    setGenerating(true);
    try {
      const data = await load();
      await seedInitialWeekPlan(data.profile, data.pieces, data.sections, data.goals);
    } catch (err) {
      console.error('Failed to generate plan:', err);
    } finally {
      setGenerating(false);
      await load();
    }
  };

  const togglePause = async (piece) => {
    await base44.entities.Piece.update(piece.id, { paused: !piece.paused });
    load();
  };
  const cyclePriority = async (piece) => {
    const order = ['low', 'medium', 'high'];
    const next = order[(order.indexOf(piece.priority || 'medium') + 1) % order.length];
    await base44.entities.Piece.update(piece.id, { priority: next });
    load();
  };
  const toggleNeedsWork = async (section) => {
    await base44.entities.Section.update(section.id, { needs_more_practice: !section.needs_more_practice });
    load();
  };

  const deletePiece = async (piece) => {
    if (!confirm(`Delete "${piece.title}" and its sections? This removes it from your plan everywhere.`)) return;
    await base44.entities.Piece.delete(piece.id).catch(() => {});
    await Promise.all(
      sections.filter((s) => s.piece_id === piece.id).map((s) => base44.entities.Section.delete(s.id).catch(() => {})),
    );
    await base44.entities.PracticeTask.deleteMany({ piece_id: piece.id }).catch(() => {});
    load();
  };

  const deleteEvent = async (event) => {
    if (!confirm(`Remove this event: "${event.title}"?`)) return;
    if (event.sourceType === 'goal') {
      await base44.entities.Goal.delete(event.sourceId).catch(() => {});
    } else if (event.sourceType === 'piece') {
      // Clear the piece's performance date so it drops out of the events list
      // without deleting the piece itself from the repertoire.
      await base44.entities.Piece.update(event.sourceId, { performance_date: null }).catch(() => {});
    }
    load();
  };

  const upcomingEvents = getUpcomingEvents(pieces, goals);
  const eventDays = eventDates;

  // Derive modal state from URL search params so the Android back gesture
  // closes modals cleanly (backing out of ?modal=... closes the modal).
  const modal = searchParams.get('modal');
  const modalPieceId = searchParams.get('piece');
  const modalSectionId = searchParams.get('section');
  const modalTaskId = searchParams.get('task');
  const modalDate = searchParams.get('date');
  const modalEventSource = searchParams.get('eventSource');
  const openModal = (name, params = {}) => setSearchParams({ modal: name, ...params });
  const closeModal = () => setSearchParams({}, { replace: true });
  const showAddPiece = modal === 'addPiece';
  const addingSectionFor = modal === 'addSection' ? pieces.find((p) => p.id === modalPieceId) : null;
  const showAddEvent = modal === 'addEvent';
  const addingTaskFor = modal === 'addTask' ? modalDate : null;
  const editingPiece = modal === 'editPiece' ? pieces.find((p) => p.id === modalPieceId) : null;
  const editingSection = modal === 'editSection' ? sections.find((s) => s.id === modalSectionId) : null;
  const editingTask = modal === 'editTask' ? tasks.find((t) => t.id === modalTaskId) : null;
  const editingEvent = modal === 'editEvent' && modalEventSource
    ? upcomingEvents.find((e) => {
        const idx = modalEventSource.indexOf(':');
        return e.sourceType === modalEventSource.slice(0, idx) && e.sourceId === modalEventSource.slice(idx + 1);
      })
    : null;

  return (
    <PullToRefresh onRefresh={load}>
    <div className="space-y-5 pt-2 animate-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-primary">Practice Planner</h1>
          <p className="text-sm text-muted-foreground">Your weekly practice plan</p>
        </div>
      </div>

      {/* Personalized focus banner */}
      <section className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/8 to-transparent p-4 space-y-2.5">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-primary" />
          <h2 className="font-display font-semibold text-primary">{personalization.headline}</h2>
        </div>
        <p className="text-sm text-muted-foreground leading-snug">
          Your plan emphasizes {personalization.emphasis}.
          {personalization.nearestEvent && (
            <> <span className="font-semibold text-foreground">{personalization.nearestEvent.title}</span> is {personalization.daysUntilEvent > 0 ? `in ${personalization.daysUntilEvent} day${personalization.daysUntilEvent === 1 ? '' : 's'}` : 'today'}.{personalization.phaseConfig ? ` ${personalization.phaseConfig.note}` : ''}</>
          )}
        </p>
        {personalization.tips.slice(0, 2).map((tip, i) => (
          <div key={i} className="flex items-start gap-2 text-sm">
            <Sparkles className="w-3.5 h-3.5 text-accent flex-shrink-0 mt-0.5" />
            <p className="text-foreground/80 leading-snug">{tip}</p>
          </div>
        ))}
      </section>

      {/* Smart Recommendations */}
      {recommendations.length > 0 && (
        <section className="rounded-3xl border bg-[#F4EEDD] border-[#E6DCC5] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-primary" />
            <h2 className="font-display font-semibold text-primary">Smart Recommendations</h2>
          </div>
          <div className="space-y-2.5">
            {recommendations.map((r, i) => (
              <div key={i} className="flex items-start gap-2.5 text-sm">
                <Sparkles className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                <p className="text-foreground/80 dark:text-[#2a2520] leading-snug">{r}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* This Week calendar */}
      <section className="space-y-3">
        <WeekCalendar
          weekStart={visibleWeekStart}
          selected={selectedDay}
          onSelect={setSelectedDay}
          dayInfo={dayInfo}
          lessonDay={lessonDay}
          eventDays={eventDays}
          onPrev={() => setVisibleWeekStart(addDays(visibleWeekStart, -7))}
          onNext={() => setVisibleWeekStart(addDays(visibleWeekStart, 7))}
        />
        <DayPlan
          date={selectedDay}
          items={dayItems}
          onToggle={toggleTask}
          onAdd={() => openModal('addTask', { date: selectedDay })}
          onEdit={(item) => {
            const task = tasks.find((t) => t.id === item.persistedId);
            if (task) openModal('editTask', { task: task.id });
          }}
          onDelete={async (item) => {
            if (!item.persistedId) return;
            if (!confirm(`Delete "${item.title}"? This removes it from your future practice plan.`)) return;
            await base44.entities.PracticeTask.delete(item.persistedId).catch(() => {});
            load();
          }}
        />
      </section>

      {/* Pieces & Sections */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-primary">Pieces & Sections</h2>
          <button onClick={() => openModal('addPiece')} className="grid place-items-center w-7 h-7 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/25 active:scale-95">
            <Plus className="w-4 h-4" />
          </button>
        </div>
        {loading && <div className="text-center py-6 text-muted-foreground text-sm">Loading…</div>}
        {pieces.map((p, idx) => {
          const secs = sectionsFor(p.id);
          const isOpen = expanded === p.id;
          const tint = PIECE_TINTS[idx % PIECE_TINTS.length];
          return (
            <div key={p.id} className="card overflow-hidden">
              <div
                onClick={() => setExpanded(isOpen ? null : p.id)}
                className="w-full flex items-center gap-3 p-4 text-left active:bg-secondary/50 transition cursor-pointer"
              >
                <span className={`grid place-items-center w-11 h-11 rounded-xl ${tint}`}>
                  <Music2 className="w-5 h-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{p.title}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {p.composer || '—'}{p.key_signature ? ` · ${p.key_signature}` : ''}
                  </p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); openModal('editPiece', { piece: p.id }); }}
                  className="p-3.5 flex items-center justify-center text-muted-foreground hover:text-primary flex-shrink-0"
                  aria-label="Edit piece"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); deletePiece(p); }}
                  className="p-3.5 flex items-center justify-center text-muted-foreground hover:text-destructive flex-shrink-0"
                  aria-label="Delete piece"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                {isOpen ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
              </div>
              {isOpen && (
                <div className="px-4 pb-4 space-y-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`pill ${statusStyle[p.status]}`}>{statusLabels[p.status]}</span>
                    <button onClick={() => cyclePriority(p)} className={`pill border ${priorityStyle[p.priority || 'medium']} active:scale-95`}>
                      {p.priority || 'medium'}
                    </button>
                    <span className="text-[11px] text-muted-foreground">{secs.length} section{secs.length !== 1 ? 's' : ''}</span>
                    {p.paused && <span className="pill bg-secondary text-muted-foreground">Paused</span>}
                    <button onClick={() => togglePause(p)} className="ml-auto text-xs font-semibold text-muted-foreground hover:text-primary">
                      {p.paused ? 'Resume' : 'Pause'}
                    </button>
                  </div>
                  {p.teacher_notes && (
                    <div className="rounded-2xl bg-secondary/60 p-3 text-xs text-secondary-foreground">
                      <p className="font-semibold mb-0.5">Teacher notes</p>
                      {p.teacher_notes}
                    </div>
                  )}
                  {secs.map((s) => (
                    <div key={s.id} className="flex items-center gap-2 rounded-2xl border border-border/60 p-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{s.name}</p>
                        {s.focus && <p className="text-xs text-muted-foreground truncate">Focus: {s.focus}</p>}
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`pill ${statusStyle[s.status]}`}>{statusLabels[s.status]}</span>
                          <span className="text-[11px] text-muted-foreground">{s.times_practiced || 0}× practiced</span>
                          <button onClick={() => toggleNeedsWork(s)} className={`ml-auto text-[11px] font-semibold ${s.needs_more_practice ? 'text-accent' : 'text-muted-foreground hover:text-accent'}`}>
                            {s.needs_more_practice ? '★ More practice' : 'Mark for more'}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => openModal('editSection', { section: s.id })} className="p-3.5 flex items-center justify-center text-muted-foreground hover:text-primary">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => deleteSection(s.id, load)} className="p-3.5 flex items-center justify-center text-muted-foreground hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {secs.length === 0 && <p className="text-xs text-muted-foreground py-1">No sections yet. Break this piece down to practice strategically.</p>}
                  <button onClick={() => openModal('addSection', { piece: p.id })} className="btn-ghost w-full text-sm">
                    <Plus className="w-4 h-4" /> Add section
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {!loading && pieces.length === 0 && (
          <div className="card p-10 text-center">
            <Music2 className="w-10 h-10 mx-auto text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground mt-3">No pieces yet. Add one to start planning.</p>
          </div>
        )}
      </section>

      {/* Goals & Events */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-primary">Events</h2>
          <button onClick={() => openModal('addEvent')} className="grid place-items-center w-7 h-7 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/25 active:scale-95">
            <Plus className="w-4 h-4" />
          </button>
        </div>
        {upcomingEvents.length === 0 ? (
          <div className="card p-6 text-center text-sm text-muted-foreground">No upcoming events yet. Tap + to add a recital, competition, exam, or performance.</div>
        ) : (
          upcomingEvents.map((e, i) => {
            const meta = EVENT_META[e.type] || { emoji: '🎯', label: e.type || 'Event' };
            const dl = daysUntil(e.date);
            return (
              <div key={i} className="card p-4 flex items-start gap-3">
                <span className="grid place-items-center w-11 h-11 rounded-full bg-amber-100 text-amber-700 text-lg">
                  {meta.emoji}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{e.title}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {meta.label} · {formatDate(e.date, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                  {eventPieces(e, pieces).length > 0 && (
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">Pieces: {eventPieces(e, pieces).map((p) => p.title).join(', ')}</p>
                  )}
                </div>
                {dl != null && dl >= 0 && (
                  <span className="pill bg-amber-50 text-amber-700 border border-amber-100">
                    {dl === 0 ? 'Today' : `in ${dl} day${dl === 1 ? '' : 's'}`}
                  </span>
                )}
                <button
                  onClick={() => openModal('editEvent', { eventSource: e.sourceType + ':' + e.sourceId })}
                  className="p-3.5 flex items-center justify-center text-muted-foreground hover:text-primary flex-shrink-0"
                  aria-label="Edit event"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteEvent(e)}
                  className="p-3.5 flex items-center justify-center text-muted-foreground hover:text-destructive flex-shrink-0"
                  aria-label="Remove event"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })
        )}
      </section>

      {showAddPiece && pieces.length === 0 && <FirstPieceSetup onClose={closeModal} onSaved={() => { closeModal(); handleFirstPieceSaved(); }} />}
      {showAddPiece && pieces.length > 0 && <AddPieceModal isFirstPiece={false} onClose={closeModal} onSaved={() => { closeModal(); load(); }} />}
      {addingSectionFor && (
        <AddSectionModal piece={addingSectionFor} onClose={closeModal} onSaved={() => { closeModal(); load(); }} />
      )}
      {showAddEvent && <AddEventModal pieces={pieces} onClose={closeModal} onSaved={() => { closeModal(); load(); }} />}
      {addingTaskFor && (
        <AddTaskModal date={addingTaskFor} pieces={pieces} onClose={closeModal} onSaved={() => { closeModal(); load(); }} />
      )}
      {editingPiece && (
        <EditPieceModal piece={editingPiece} goals={goals} onClose={closeModal} onSaved={() => { closeModal(); load(); }} />
      )}
      {editingSection && (
        <EditSectionModal section={editingSection} onClose={closeModal} onSaved={() => { closeModal(); load(); }} />
      )}
      {editingTask && (
        <EditTaskModal task={editingTask} pieces={pieces} onClose={closeModal} onSaved={() => { closeModal(); load(); }} />
      )}
      {editingEvent && (
        <EditEventModal event={editingEvent} pieces={pieces} onClose={closeModal} onSaved={() => { closeModal(); load(); }} />
      )}
      {generating && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/90 backdrop-blur-sm">
          <div className="flex flex-col items-center text-center px-6">
            <Loader2 className="w-10 h-10 text-primary animate-spin mb-5" />
            <h2 className="font-display text-xl font-semibold">Generating your personalized practice plan…</h2>
            <p className="text-sm text-muted-foreground mt-2">Building your weekly schedule from your pieces, goals, and practice preferences.</p>
          </div>
        </div>
      )}
    </div>
    </PullToRefresh>
  );
}

function buildRecommendations(pieces, sections, personalization) {
  const recs = [];
  const phase = personalization?.phase;
  const goalLabel = personalization?.goal?.label;

  const struggling = sections.filter((s) => s.status === 'learning' || (s.times_practiced > 5 && s.status !== 'mastered'));
  const confident = sections.filter((s) => s.status === 'confident' || s.status === 'mastered');
  const recitalPieces = pieces.filter((p) => p.status === 'performance_ready');

  if (phase === 'performance_ready') {
    if (recitalPieces.length) {
      recs.push(`“${recitalPieces[0].title}” is performance-ready — prioritize full run-throughs this week over learning new material.`);
    } else {
      recs.push('With your event approaching, focus on full start-to-finish run-throughs and confidence-building.');
    }
  } else if (phase === 'polishing') {
    if (confident.length) {
      recs.push(`Polish “${confident[0].name}” — aim for consistent tempo and record yourself to check for uneven spots.`);
    }
    if (recitalPieces.length) {
      recs.push(`“${recitalPieces[0].title}” is close to ready — add a mock performance recording this week.`);
    }
  } else if (phase === 'learning') {
    if (struggling.length) {
      recs.push(`Break “${struggling[0].name}” into small chunks and practice slowly before speeding up — it's still settling.`);
    }
  }

  if (struggling.length && phase !== 'learning') {
    recs.push(`Schedule “${struggling[0].name}” in short 5-minute blocks — slow, focused reps beat full run-throughs.`);
  }
  if (confident.length && !recs.some((r) => r.includes(confident[0].name))) {
    recs.push(`“${confident[0].name}” is sounding solid. Reduce its frequency and spend that time on newer challenges.`);
  }

  if (goalLabel === 'Technique Focus' && pieces.length) {
    recs.push('Start every session with 5–10 minutes of scales or Hanon before touching your pieces.');
  } else if (goalLabel === 'Exam Prep') {
    recs.push('Add a short sight-reading exercise and a theory review to each session this week.');
  } else if (goalLabel === 'Consistency') {
    recs.push('Set a reminder for your usual practice time — even 15 minutes keeps your streak alive.');
  } else if (goalLabel === 'Play for Fun') {
    recs.push('Pick a piece you love and spend part of today just enjoying it — no pressure.');
  }

  if (pieces.length >= 2 && recs.length < 3) {
    recs.push('Balance your session: ~60% on challenging sections, ~25% technique, ~15% run-throughs for flow.');
  }
  return recs.slice(0, 3);
}

function deleteSection(id, reload) {
  if (!confirm('Delete this section? Tasks for this section will also be removed from future planning.')) return;
  base44.entities.Section.delete(id).then(() => {
    base44.entities.PracticeTask.deleteMany({ section_id: id }).catch(() => {}).then(reload);
  });
}

function goalTypeLabel(t) {
  return { recital: 'Recital', audition: 'Audition', competition: 'Competition', milestone: 'Milestone' }[t] || t || 'Goal';
}
function eventTypeLabel(t) {
  return {
    senior_center: 'Senior Center',
    community_event: 'Community Event',
    school_concert: 'School Concert',
    volunteer: 'Volunteer',
    fundraiser: 'Fundraiser',
  }[t] || t || 'Event';
}

function AddPieceModal({ isFirstPiece, onClose, onSaved }) {
  const [form, setForm] = useState({ title: '', composer: '', key_signature: '', difficulty: 2, status: 'learning', goal: 'Personal Learning', performance_date: '', event_name: '', teacher_notes: '' });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    const { event_name, performance_date, ...pieceData } = form;
    const created = await base44.entities.Piece.create({ ...pieceData, difficulty: Number(form.difficulty), started_date: todayDateStr(), performance_date: null });
    await createEventForPiece(created, { name: event_name, date: performance_date });
    setSaving(false);
    onSaved(isFirstPiece);
  };

  return (
    <Modal title="Add piece" onClose={onClose}>
      <Input label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="Moonlight Sonata, Op. 27" />
      <Input label="Composer" value={form.composer} onChange={(v) => setForm({ ...form, composer: v })} placeholder="Beethoven" />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Key" value={form.key_signature} onChange={(v) => setForm({ ...form, key_signature: v })} placeholder="C# minor" />
        <div>
          <Label>Difficulty</Label>
          <BottomSheetSelect
            value={form.difficulty}
            onChange={(v) => setForm({ ...form, difficulty: v })}
            options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: `${n} / 5` }))}
            label="Difficulty"
            triggerClassName="mt-1"
          />
        </div>
      </div>
      <div>
        <Label>Status</Label>
        <BottomSheetSelect
          value={form.status}
          onChange={(v) => setForm({ ...form, status: v })}
          options={[
            { value: 'learning', label: 'Learning' },
            { value: 'in_progress', label: 'In Progress' },
            { value: 'polished', label: 'Polished' },
            { value: 'performance_ready', label: 'Recital Ready' },
          ]}
          label="Status"
          triggerClassName="mt-1"
        />
      </div>
      <div>
        <Label>Goal</Label>
        <BottomSheetSelect
          value={form.goal}
          onChange={(v) => setForm({ ...form, goal: v, performance_date: v === 'Personal Learning' ? '' : form.performance_date, event_name: v === 'Personal Learning' ? '' : form.event_name })}
          options={[
            { value: 'Personal Learning', label: 'Personal Learning' },
            { value: 'Competition', label: 'Competition' },
            { value: 'Recital', label: 'Recital' },
            { value: 'Piano Exam', label: 'Piano Exam' },
            { value: 'Performance', label: 'Performance' },
          ]}
          label="Goal"
          triggerClassName="mt-1"
        />
      </div>
      {form.goal !== 'Personal Learning' && (
        <div className="space-y-3">
          <div>
            <Label>{form.goal === 'Recital' ? 'Recital Date' : form.goal === 'Competition' ? 'Competition Date' : 'Event date'}</Label>
            <input type="date" value={form.performance_date} onChange={(e) => setForm({ ...form, performance_date: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
          <Input
            label={form.goal === 'Recital' ? 'Recital Name' : form.goal === 'Competition' ? 'Competition Name' : 'Event name'}
            value={form.event_name}
            onChange={(v) => setForm({ ...form, event_name: v })}
            placeholder={form.goal === 'Recital' ? 'Winter Piano Recital' : form.goal === 'Competition' ? 'Seattle Young Musicians Competition' : 'Spring Recital'}
          />
        </div>
      )}
      <Textarea label="Teacher notes" value={form.teacher_notes} onChange={(v) => setForm({ ...form, teacher_notes: v })} placeholder="Focus on dynamics in the recap…" />
      <button onClick={save} disabled={saving} className="btn-primary w-full">
        <Plus className="w-4 h-4" /> {saving ? 'Saving…' : 'Add piece'}
      </button>
    </Modal>
  );
}

function AddSectionModal({ piece, onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', focus: '', difficulty: 2, priority: 'medium', teacher_notes: '' });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    await base44.entities.Section.create({
      ...form,
      difficulty: Number(form.difficulty),
      piece_id: piece.id,
      piece_title: piece.title,
      status: 'new',
      times_practiced: 0,
    });
    setSaving(false);
    onSaved();
  };

  return (
    <Modal title={`Add section · ${piece.title}`} onClose={onClose}>
      <Input label="Section name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Measures 20–35" />
      <Input label="Focus" value={form.focus} onChange={(v) => setForm({ ...form, focus: v })} placeholder="Left-hand balance" />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Difficulty</Label>
          <BottomSheetSelect
            value={form.difficulty}
            onChange={(v) => setForm({ ...form, difficulty: v })}
            options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: `${n} / 5` }))}
            label="Difficulty"
            triggerClassName="mt-1"
          />
        </div>
        <div>
          <Label>Priority</Label>
          <BottomSheetSelect
            value={form.priority}
            onChange={(v) => setForm({ ...form, priority: v })}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
            ]}
            label="Priority"
            triggerClassName="mt-1"
          />
        </div>
      </div>
      <Textarea label="Teacher notes" value={form.teacher_notes} onChange={(v) => setForm({ ...form, teacher_notes: v })} placeholder="Hands separately first…" />
      <button onClick={save} disabled={saving} className="btn-primary w-full">
        <Plus className="w-4 h-4" /> {saving ? 'Saving…' : 'Add section'}
      </button>
    </Modal>
  );
}

function AddEventModal({ pieces, onClose, onSaved }) {
  const [form, setForm] = useState({ title: '', type: 'recital', target_date: '' });
  const [pieceIds, setPieceIds] = useState(['']);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    const ids = pieceIds.filter((id) => id);
    await base44.entities.Goal.create({
      title: form.title.trim(),
      type: form.type,
      target_date: form.target_date,
      piece_id: ids[0] || null,
      piece_ids: ids,
      status: 'active',
    });
    setSaving(false);
    onSaved();
  };

  return (
    <Modal title="Add event" onClose={onClose}>
      <Input label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="Spring Recital" />
      <div>
        <Label>Type</Label>
        <BottomSheetSelect
          value={form.type}
          onChange={(v) => setForm({ ...form, type: v })}
          options={[
            { value: 'recital', label: 'Recital' },
            { value: 'competition', label: 'Competition' },
            { value: 'exam', label: 'Piano Exam' },
            { value: 'performance', label: 'Performance' },
            { value: 'audition', label: 'Audition' },
            { value: 'milestone', label: 'Milestone' },
          ]}
          label="Type"
          triggerClassName="mt-1"
        />
      </div>
      <div>
        <Label>Date</Label>
        <input type="date" value={form.target_date} onChange={(e) => setForm({ ...form, target_date: e.target.value })} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
      </div>
      <PiecePicker pieces={pieces} pieceIds={pieceIds} setPieceIds={setPieceIds} />
      <button onClick={save} disabled={saving} className="btn-primary w-full">
        <Plus className="w-4 h-4" /> {saving ? 'Saving…' : 'Add event'}
      </button>
    </Modal>
  );
}

function AddTaskModal({ date, pieces, onClose, onSaved }) {
  const [form, setForm] = useState({ title: '', piece_id: '', estimated_minutes: 15, priority: 'medium' });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    const piece = pieces.find((p) => p.id === form.piece_id);
    await base44.entities.PracticeTask.create({
      title: form.title.trim(),
      piece_id: form.piece_id || null,
      piece_title: piece?.title || null,
      assigned_date: date,
      estimated_minutes: Number(form.estimated_minutes) || 10,
      priority: form.priority,
      type: piece ? 'piece' : 'technique',
      completed: false,
    });
    setSaving(false);
    onSaved();
  };

  return (
    <Modal title={`Add task · ${formatDate(date, { weekday: 'short', month: 'short', day: 'numeric' })}`} onClose={onClose}>
      <Input label="Task" value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="Slow practice, measures 12–16" />
      <div>
        <Label>Piece (optional)</Label>
        <BottomSheetSelect
          value={form.piece_id}
          onChange={(v) => setForm({ ...form, piece_id: v })}
          options={[
            { value: '', label: '— Technique / other —' },
            ...pieces.map((p) => ({ value: p.id, label: p.title })),
          ]}
          label="Piece"
          triggerClassName="mt-1"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Minutes" value={form.estimated_minutes} onChange={(v) => setForm({ ...form, estimated_minutes: v })} placeholder="15" />
        <div>
          <Label>Priority</Label>
          <BottomSheetSelect
            value={form.priority}
            onChange={(v) => setForm({ ...form, priority: v })}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
            ]}
            label="Priority"
            triggerClassName="mt-1"
          />
        </div>
      </div>
      <button onClick={save} disabled={saving} className="btn-primary w-full">
        <Plus className="w-4 h-4" /> {saving ? 'Saving…' : 'Add task'}
      </button>
    </Modal>
  );
}