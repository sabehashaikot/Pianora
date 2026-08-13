import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Music2, ChevronLeft, Sparkles, TrendingUp, ArrowRight, Loader2 } from 'lucide-react';
import RecordingControls from '@/components/RecordingControls';
import { scoreColor, formatDate, priorityStyle } from '@/lib/practiceUtils';
import { loadPracticeData, buildTodayPlan } from '@/lib/adaptivePlan';
import { analyzeAudioBlob } from '@/lib/audioAnalysis';
import { BottomSheetSelect } from '@/components/ui/bottom-sheet-select';

export default function Recording() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const taskParam = searchParams.get('task');
  const [pieces, setPieces] = useState([]);
  const [sections, setSections] = useState([]);
  const [pieceId, setPieceId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [blob, setBlob] = useState(null);
  const [duration, setDuration] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState(null);
  const [plan, setPlan] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const lastBlobRef = useRef(null);

  useEffect(() => {
    base44.entities.Piece.list().then((p) => setPieces(p || []));
    base44.entities.Section.list().then((s) => setSections(s || []));
    loadPracticeData().then((data) => setPlan(buildTodayPlan(data)));
  }, []);

  const todayTasks = (plan?.items || []).filter((t) => t.type !== 'lesson' && t.type !== 'event');
  const selectTask = (t) => {
    setSelectedTask(t);
    setPieceId(t.piece_id || '');
    setSectionId(t.section_id || '');
    setResult(null);
    setSaved(false);
    setNotice(null);
  };
  const piece = pieces.find((p) => p.id === pieceId);
  const sectionSections = sections.filter((s) => s.piece_id === pieceId);
  const section = sections.find((s) => s.id === sectionId);
  const isLockedTask = !!taskParam;

  useEffect(() => {
    if (!plan || !taskParam) return;
    const task = (plan.items || []).find((t) => t.persistedId === taskParam || t.key === taskParam);
    if (task) {
      setSelectedTask(task);
      setPieceId(task.piece_id || '');
      setSectionId(task.section_id || '');
      setResult(null);
      setSaved(false);
      setNotice(null);
    }
  }, [plan, taskParam]);

  const analyze = async () => {
    if (!blob) return;
    if (!piece && !selectedTask) return;
    if (blob.size < 1000 || duration < 1) {
      alert('Please record at least a few seconds of audio before submitting.');
      return;
    }
    setAnalyzing(true);
    try {
      // Client-side silence check: analyze the audio amplitude before
      // uploading or calling the LLM. The AI model is unreliable at
      // detecting silence and will fabricate scores for empty audio.
      const audioCheck = await analyzeAudioBlob(blob);
      if (!audioCheck.hasAudio) {
        setNotice("We couldn't hear any piano playing in this recording. Try recording again in a quieter space with your piano clearly audible.");
        setAnalyzing(false);
        return;
      }

      // Wrap the Blob in a File so the upload has a proper filename/mime —
      // a bare Blob uploads as an empty file object on the server side.
      const file = new File([blob], `recording-${Date.now()}.webm`, { type: blob.type || 'audio/webm' });
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const prevRecs = pieceId ? await base44.entities.Recording.filter({ piece_id: pieceId }, '-recorded_date', 5) : [];
      const prev = prevRecs && prevRecs[0];

      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `You are Pianora, a supportive piano practice coach for a teenage student (ages 11-18). A student just recorded themselves ${piece ? `playing "${piece.title}" by ${piece.composer || 'an unknown composer'} (difficulty ${piece.difficulty || 2}/5, key ${piece.key_signature || 'unknown'})${section ? `, focusing on the section "${section.name}" (${section.focus || 'general focus'})` : ''}` : `practicing "${selectedTask?.title || 'a technique exercise'}"${selectedTask?.focus ? `, focusing on ${selectedTask.focus}` : ''}`}.

${prev ? `Their previous recording scored ${prev.overall_score}/100 overall. Help them see growth.` : 'This appears to be their first recording.'}

First, listen carefully and decide whether the recording actually contains audible piano playing — clear, sustained musical notes from a keyboard/piano. If the recording is mostly silence, ambient room noise, speech, or any non-piano audio, set "audio_detected" to false, set every score to 0, put a single brief sentence in "feedback" explaining that no clear piano performance was detected, and leave "improvement_note" empty. Do NOT invent scores or coaching for audio that isn't a real piano performance.

Only when you can clearly hear piano playing, set "audio_detected" to true and generate realistic, encouraging feedback based on what you hear. Scores should be plausible for a student at this level (roughly 55-92 range, varying by metric). Be specific, warm, and educational — never harsh. Reference concrete practice strategies (slow practice, metronome work, hands separate, etc.) where relevant. Keep feedback to 2-3 short sentences.`,
        file_urls: [file_url],
        response_json_schema: {
          type: 'object',
          properties: {
            audio_detected: { type: 'boolean' },
            rhythm_consistency: { type: 'integer' },
            timing_accuracy: { type: 'integer' },
            note_accuracy: { type: 'integer' },
            tempo_stability: { type: 'integer' },
            overall_score: { type: 'integer' },
            feedback: { type: 'string' },
            improvement_note: { type: 'string' },
          },
        },
      });

      // If the model couldn't hear clear piano playing, don't save fabricated
      // scores — surface a friendly notice instead and stop here.
      if (res.audio_detected === false) {
        setNotice(res.feedback || "We couldn't hear any piano playing in this recording. Try recording again in a quieter space with your piano clearly audible.");
        return;
      }
      setNotice(null);

      const rec = {
        piece_id: pieceId || null,
        task_id: selectedTask?.persistedId || null,
        piece_title: piece ? piece.title : (selectedTask?.title || ''),
        section_id: sectionId || null,
        section_name: section?.name || null,
        recorded_date: new Date().toISOString(),
        duration_seconds: duration,
        audio_url: file_url,
        rhythm_consistency: Number(res.rhythm_consistency) || 0,
        timing_accuracy: Number(res.timing_accuracy) || 0,
        note_accuracy: Number(res.note_accuracy) || 0,
        tempo_stability: Number(res.tempo_stability) || 0,
        overall_score: Number(res.overall_score) || 0,
        feedback: res.feedback || '',
        improvement_note: res.improvement_note || '',
      };
      await base44.entities.Recording.create(rec);
      setResult({ ...rec });
      setSaved(true);
    } catch (e) {
      console.error('Recording analysis failed:', e);
      alert(e?.message ? `Analysis could not complete: ${e.message}` : 'Analysis could not complete. Please try again.');
    }
    setAnalyzing(false);
  };

  // Auto-trigger analysis as soon as a new recording is captured, so the
  // student gets their scores and improvement notes without an extra tap.
  useEffect(() => {
    if (!blob || (!pieceId && !selectedTask) || lastBlobRef.current === blob) return;
    lastBlobRef.current = blob;
    analyze();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blob, pieceId, selectedTask]);

  return (
    <div className="space-y-5 pt-2 animate-in">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm font-semibold text-muted-foreground">
        <ChevronLeft className="w-4 h-4" /> Back
      </button>

      <div>
        <h1 className="font-display text-2xl font-semibold">Record &amp; Feedback</h1>
        <p className="text-sm text-muted-foreground">Capture a take and get instant, supportive insights.</p>
      </div>

      {/* Today's practice tasks */}
      {!isLockedTask && todayTasks.length > 0 && (
        <div className="space-y-2">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Today's practice tasks</label>
          <div className="space-y-2">
            {todayTasks.map((t) => (
              <button
                key={t.key}
                onClick={() => selectTask(t)}
                className={`card p-3.5 flex items-center gap-3 w-full text-left transition active:scale-[0.98] ${selectedTask?.key === t.key ? 'ring-2 ring-primary' : ''}`}
              >
                <span className={`pill border ${priorityStyle[t.priority] || priorityStyle.medium}`}>{t.priority}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{t.title}</p>
                  {t.piece_title && <p className="text-xs text-muted-foreground truncate">{t.piece_title}</p>}
                  {t.focus && <p className="text-xs text-muted-foreground truncate">{t.focus}</p>}
                </div>
                <span className="text-[11px] text-muted-foreground flex-shrink-0">{t.minutes} min</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Recording for: specific task (when opened from a task) */}
      {isLockedTask && selectedTask && (
        <div className="rounded-2xl bg-primary/10 border border-primary/20 p-4 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Recording for</p>
          <p className="font-display text-lg font-semibold text-primary">{selectedTask.title}</p>
          {selectedTask.piece_title && <p className="text-sm text-muted-foreground">{selectedTask.piece_title}</p>}
          {selectedTask.focus && <p className="text-xs text-muted-foreground">{selectedTask.focus}</p>}
        </div>
      )}

      {/* Piece selection */}
      {!isLockedTask && (
      <div className="space-y-3">
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Piece</label>
          <BottomSheetSelect
            value={pieceId}
            onChange={(v) => { setPieceId(v); setSectionId(''); setSelectedTask(null); }}
            options={[
              { value: '', label: 'Select a piece…' },
              ...pieces.map((p) => ({ value: p.id, label: p.title })),
            ]}
            label="Piece"
            triggerClassName="py-3"
          />
        </div>
        {piece && sectionSections.length > 0 && (
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Section (optional)</label>
            <BottomSheetSelect
              value={sectionId}
              onChange={(v) => setSectionId(v)}
              options={[
                { value: '', label: 'Whole piece' },
                ...sectionSections.map((s) => ({ value: s.id, label: s.name })),
              ]}
              label="Section"
              triggerClassName="py-3"
            />
          </div>
        )}
        {pieces.length === 0 && (
          <p className="text-xs text-muted-foreground">Add a piece in the Planner first to get contextual feedback.</p>
        )}
      </div>
      )}

      {(pieceId || selectedTask) && (
        <div className="card">
          <RecordingControls
            label={selectedTask ? selectedTask.title : (piece ? piece.title : '')}
            onComplete={(b, secs) => { setBlob(b); setDuration(secs); setResult(null); setSaved(false); setNotice(null); }}
          />
        </div>
      )}

      {blob && !result && !analyzing && (
        <button onClick={() => analyze()} className="btn-primary w-full py-3.5">
          <Sparkles className="w-5 h-5" /> Retry analysis
        </button>
      )}

      {analyzing && (
        <div className="card p-8 text-center">
          <Loader2 className="w-8 h-8 mx-auto text-primary animate-spin" />
          <p className="text-sm text-muted-foreground mt-3">Listening to your performance…</p>
        </div>
      )}

      {notice && !analyzing && (
        <div className="card p-5 flex items-start gap-3 animate-in">
          <div className="grid place-items-center w-9 h-9 rounded-full bg-amber-100 flex-shrink-0">
            <Music2 className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <p className="font-semibold text-sm">No piano detected</p>
            <p className="text-sm text-muted-foreground mt-0.5">{notice}</p>
          </div>
        </div>
      )}

      {result && <FeedbackCard result={result} prevScore={null} />}

      {saved && (
        <button onClick={() => navigate('/progress')} className="btn-ghost w-full">
          View in progress <ArrowRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

function FeedbackCard({ result }) {
  const metrics = [
    { label: 'Rhythm', value: result.rhythm_consistency },
    { label: 'Timing', value: result.timing_accuracy },
    { label: 'Notes', value: result.note_accuracy },
    { label: 'Tempo', value: result.tempo_stability },
  ];
  return (
    <div className="card p-5 space-y-4 animate-in">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">{formatDate(result.recorded_date, { month: 'short', day: 'numeric' })}</p>
          <h3 className="font-display text-lg font-semibold">{result.piece_title}</h3>
        </div>
        <div className="text-right">
          <div className={`font-display text-3xl font-bold ${scoreColor(result.overall_score)}`}>{result.overall_score}</div>
          <p className="text-[11px] text-muted-foreground">overall</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-2xl bg-secondary/60 p-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-muted-foreground">{m.label}</span>
              <span className={`text-sm font-bold ${scoreColor(m.value)}`}>{m.value}</span>
            </div>
            <div className="h-1.5 rounded-full bg-background overflow-hidden">
              <div className={`h-full ${m.value >= 85 ? 'bg-emerald-500' : m.value >= 70 ? 'bg-amber-500' : 'bg-rose-400'}`} style={{ width: `${m.value}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-primary/5 p-4">
        <div className="flex items-center gap-2 mb-1.5">
          <Sparkles className="w-4 h-4 text-accent" />
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Coach feedback</span>
        </div>
        <p className="text-sm leading-relaxed">{result.feedback}</p>
      </div>

      {result.improvement_note && (
        <div className="flex items-start gap-2 text-sm">
          <TrendingUp className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
          <p className="text-foreground/80">{result.improvement_note}</p>
        </div>
      )}

      {result.audio_url && (
        <audio controls src={result.audio_url} className="w-full h-10" />
      )}
    </div>
  );
}