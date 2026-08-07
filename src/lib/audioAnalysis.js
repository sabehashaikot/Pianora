/**
 * Analyzes an audio Blob to determine whether it contains meaningful audio.
 * Uses the Web Audio API to decode the blob and compute peak and RMS amplitude.
 * Returns { peak, rms, hasAudio } — hasAudio is true only when the recording
 * contains sound above a conservative silence threshold.
 */
export async function analyzeAudioBlob(blob) {
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return { peak: 0, rms: 0, hasAudio: false, available: false };
    const ctx = new AudioCtx();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    ctx.close();

    const channel = audioBuffer.getChannelData(0);
    let peak = 0;
    let sumSquares = 0;
    for (let i = 0; i < channel.length; i++) {
      const abs = Math.abs(channel[i]);
      if (abs > peak) peak = abs;
      sumSquares += channel[i] * channel[i];
    }
    const rms = Math.sqrt(sumSquares / channel.length);

    // RMS below ~0.01 and peak below ~0.05 = effectively silence
    // (ambient room noise, mic static, or no input).
    const hasAudio = rms > 0.01 && peak > 0.05;
    return { peak, rms, hasAudio, available: true };
  } catch {
    return { peak: 0, rms: 0, hasAudio: false, available: false };
  }
}