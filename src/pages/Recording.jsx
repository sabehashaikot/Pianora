import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Music2, ChevronLeft, Sparkles, TrendingUp, ArrowRight, Loader2 } from 'lucide-react';
import RecordingControls from '@/components/RecordingControls';
import { scoreColor, formatDate } from '@/lib/practiceUtils';

export default function Recording() {
  const navigate = useNavigate();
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
  const lastBlobRef = useRef(null);

  useEffect(() => {
    base44.entities.Piece.list().then((p) => setPieces(p || []));
    base44.entities.Section.list().then((s) => setSections(s || []));
  }, []);

  const piece = pieces.find((p) => p.id === pieceId);
  const sectionSections = sections.filter((s) => s.piece_id === pieceId);
  const section = sections.find((s) => s.id === sectionId);

  const analyze = async () => {
    if (!blob || !piece) return;
    if (blob.size < 1000 || duration < 1) {
      alert('Please record at least a few seconds of audio before submitting.');
      return;
    }
    setAnalyzing(true);
    try {
      // Client-side audio detection gate: decode the captured audio and
      // measure its energy. If it's essentially silent, don't send a
      // near-empty recording to the AI — surface a notice instead so the
      // student never gets fabricated scores from a silent clip.
      const energy = await measureAudioEnergy(blob);
      if (energy == null || energy < 0.01) {
        setNotice(
          energy == null
            ? "We couldn't analyze this recording's audio. Try recording again with your microphone enabled."
            : "We couldn't hear any piano playing in this recording. Try recording again in a quieter space with your piano clearly audible.",
        );
        return;
      }
      setNotice(null);
      // Wrap the Blob in a File so the upload has a proper filename/mime —
      // a bare Blob uploads as an empty file object on the server side.
      const file = new File([blob], `recording-${Date.now()}.webm`, { type: blob.type || 'audio/webm' });
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const prevRecs = await base44.entities.Recording.filter({ piece_id: pieceId }, '-recorded_date', 5);
      const prev = prevRecs && prevRecs[0];

      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `You are Cadence, a supportive piano practice coach for a teenage student (ages 11-18). A student just recorded themselves playing "${piece.title}" by ${piece.composer || 'an unknown composer'} (difficulty ${piece.difficulty || 2}/5, key ${piece.key_signature || 'unknown'})${section ? `, focusing on the section "${section.name}" (${section.focus || 'general focus'})` : ''}.

${prev ? `Their previous recording scored ${prev.overall_score}/100 overall. Help them see growth.` : 'This appears to be their first recording of this piece.'}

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
        piece_id: pieceId,
        piece_title: piece.title,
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
    if (!blob || !pieceId || lastBlobRef.current === blob) return;
    lastBlobRef.current = blob;
    analyze();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blob, pieceId]);

  return (
    <div className="space-y-5 pt-2 animate-in">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm font-semibold text-muted-foreground">
        <ChevronLeft className="w-4 h-4" /> Back
      </button>

      <div>
        <h1 className="font-display text-2xl font-semibold">Record &amp; Feedback</h1>
        <p className="text-sm text-muted-foreground">Capture a take and get instant, supportive insights.</p>
      </div>

      {/* Piece selection */}
      <div className="space-y-3">
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Piece</label>
          <select value={pieceId} onChange={(e) => { setPieceId(e.target.value); setSectionId(''); }} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            <option value="">Select a piece…</option>
            {pieces.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        {piece && sectionSections.length > 0 && (
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Section (optional)</label>
            <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="mt-1 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
              <option value="">Whole piece</option>
              {sectionSections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}
        {pieces.length === 0 && (
          <p className="text-xs text-muted-foreground">Add a piece in the Planner first to get contextual feedback.</p>
        )}
      </div>

      {pieceId && (
        <div className="card">
          <RecordingControls
            label={piece ? piece.title : ''}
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

/**
 * Decodes the captured recording and returns its average RMS energy (0–1).
 * Used as a gate so we don't send a silent clip to the AI for feedback.
 * Returns null if the browser can't decode the audio.
 */
async function measureAudioEnergy(blob) {
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    ctx.close?.();
    let sumSquares = 0;
    let samples = 0;
    for (let ch = 0; ch < audioBuffer.numberOfChannels; ch++) {
      const data = audioBuffer.getChannelData(ch);
      // Sample every Nth frame for efficiency — energy estimate, not exact.
      const step = Math.max(1, Math.floor(data.length / 5000));
      for (let i = 0; i < data.length; i += step) {
        sumSquares += data[i] * data[i];
        samples += 1;
      }
    }
    if (!samples) return null;
    return Math.sqrt(sumSquares / samples);
  } catch {
    return null;
  }
}