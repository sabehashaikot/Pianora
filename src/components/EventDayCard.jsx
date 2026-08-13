export default function EventDayCard({ eventType }) {
  const isCompetition = eventType === 'competition';
  return (
    <div className="card p-6 text-center bg-gradient-to-br from-primary/8 to-transparent">
      <div className="text-5xl mb-3">{isCompetition ? '🏆' : '🎹'}</div>
      <h2 className="font-display text-xl font-semibold text-primary">
        {isCompetition ? 'Today is your competition!' : 'Today is your recital!'}
      </h2>
      <p className="text-sm text-foreground/80 mt-3 leading-relaxed max-w-sm mx-auto">
        {isCompetition
          ? 'Good luck! Trust your preparation, stay focused, and do your best. Remember to enjoy the music and be proud of your work! 🎹'
          : "Good luck! You've worked hard to prepare for this moment. Trust your preparation, stay confident, and enjoy your performance! You've got this! 💜"}
      </p>
    </div>
  );
}