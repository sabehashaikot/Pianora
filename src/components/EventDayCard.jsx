import { getEventDayMessage } from '@/lib/personalization';

export default function EventDayCard({ eventType }) {
  const { emoji, title, message } = getEventDayMessage(eventType);
  return (
    <div className="card p-6 text-center bg-gradient-to-br from-primary/8 to-transparent">
      <div className="text-5xl mb-3">{emoji}</div>
      <h2 className="font-display text-xl font-semibold text-primary">{title}</h2>
      <p className="text-sm text-foreground/80 mt-3 leading-relaxed max-w-sm mx-auto">{message}</p>
    </div>
  );
}