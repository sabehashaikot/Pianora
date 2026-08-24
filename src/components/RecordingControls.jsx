import { useState, useRef } from 'react';
import { Mic, Square, RotateCcw, Play, Pause } from 'lucide-react';
import { formatDuration } from '@/lib/practiceUtils';
import MicDisclosureDialog, { hasMicDisclosureBeenAccepted } from '@/components/MicDisclosureDialog';

export default function RecordingControls({ onComplete, label }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState(null);
  const [showDisclosure, setShowDisclosure] = useState(false);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const audioRef = useRef(null);
  const intervalRef = useRef(null);
  const startSecondsRef = useRef(0);

  const stopStream = (stream) => stream?.getTracks().forEach((t) => t.stop());

  const start = async () => {
    // Show the prominent in-app microphone disclosure before requesting
    // the permission (Google Play requirement for sensitive data access).
    if (!hasMicDisclosureBeenAccepted()) {
      setShowDisclosure(true);
      return;
    }
    await doStart();
  };

  const doStart = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        // Don't emit empty or near-instant recordings — they upload as empty
        // files and the analysis backend rejects them.
        if (blob.size < 1000 || startSecondsRef.current < 1) {
          setMessage('Please record at least a few seconds of audio before submitting.');
          setSeconds(0);
          startSecondsRef.current = 0;
          stopStream(stream);
          return;
        }
        setMessage(null);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        onComplete?.(blob, startSecondsRef.current);
        stopStream(stream);
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
      setSeconds(0);
      startSecondsRef.current = 0;
      setMessage(null);
      intervalRef.current = setInterval(() => {
        startSecondsRef.current += 1;
        setSeconds((s) => s + 1);
      }, 1000);
    } catch (e) {
      alert('Microphone access is needed to record. Please allow access in your browser settings and try again.');
    }
  };

  const stop = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
    clearInterval(intervalRef.current);
  };

  const reset = () => {
    setAudioUrl(null);
    setSeconds(0);
    startSecondsRef.current = 0;
    setMessage(null);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
  };

  return (
    <div className="flex flex-col items-center gap-5 py-4">
      {!audioUrl ? (
        <>
          {showDisclosure && (
            <MicDisclosureDialog
              onAccept={() => { setShowDisclosure(false); doStart(); }}
              onCancel={() => setShowDisclosure(false)}
            />
          )}
          <button
            onClick={recording ? stop : start}
            className={`relative grid place-items-center w-24 h-24 rounded-full transition active:scale-95 ${
              recording ? 'bg-rose-500 text-white recording-pulse' : 'bg-primary text-primary-foreground shadow-xl shadow-primary/30'
            }`}
          >
            {recording ? <Square className="w-8 h-8" /> : <Mic className="w-9 h-9" />}
          </button>
          <div className="text-center">
            <div className="text-2xl font-display font-semibold tabular-nums">{formatDuration(seconds)}</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              {recording ? `Recording${label ? ' · ' + label : ''}…` : 'Tap to start recording'}
            </p>
          </div>
          {message && (
            <p className="text-sm text-amber-600 text-center max-w-xs">{message}</p>
          )}
        </>
      ) : (
        <>
          <button
            onClick={togglePlay}
            className="grid place-items-center w-20 h-20 rounded-full bg-primary text-primary-foreground shadow-xl shadow-primary/30 active:scale-95"
          >
            {playing ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8 ml-1" />}
          </button>
          <audio
            ref={audioRef}
            src={audioUrl}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            className="hidden"
          />
          <div className="text-center">
            <div className="text-2xl font-display font-semibold tabular-nums">{formatDuration(seconds)}</div>
            <p className="text-sm text-muted-foreground mt-0.5">Recording ready</p>
          </div>
          <button onClick={reset} className="btn-ghost text-sm">
            <RotateCcw className="w-4 h-4" /> Record again
          </button>
        </>
      )}
    </div>
  );
}