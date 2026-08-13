import { base44 } from '@/api/base44Client';

// Piece.goal values that represent a performance/competition a piece is being
// prepared for (anything other than Personal Learning).
export const PERFORMANCE_GOALS = ['Competition', 'Recital', 'Piano Exam', 'Performance'];

export function isPerformanceGoal(goal) {
  return PERFORMANCE_GOALS.includes(goal);
}

// Maps a Piece.goal value to the matching Goal (event) type.
export const PIECE_GOAL_TO_EVENT_TYPE = {
  Competition: 'competition',
  Recital: 'recital',
  'Piano Exam': 'exam',
  Performance: 'performance',
};

// Creates a named event (Goal) linked to a piece so the piece shows up on the
// planner/calendar as part of a named performance/competition — without creating
// a duplicate "piece event" from the piece's own performance_date.
// Returns null when there is nothing to create (no date/name, or Personal Learning).
export async function createEventForPiece(piece, { name, date }) {
  if (!isPerformanceGoal(piece.goal) || !date || !name || !name.trim()) return null;
  return base44.entities.Goal.create({
    title: name.trim(),
    type: PIECE_GOAL_TO_EVENT_TYPE[piece.goal] || 'performance',
    target_date: date,
    piece_id: piece.id,
    piece_ids: [piece.id],
    status: 'active',
  });
}

// Syncs the Goal event linked to a piece based on its current goal + event name/date.
// - Recital/Competition with a name + date -> create or update the linked Goal
//   (title, type, date, associated piece) so it stays in sync with the piece.
// - Goal changed away from Recital/Competition -> remove the piece from the linked
//   Goal (delete it if it only referenced this piece, otherwise unlink the piece).
//   The piece itself is never deleted.
// Returns the Goal record (created/updated/deleted) or null when nothing changed.
export async function syncEventForPiece(piece, goals, { name, date }) {
  const isEventGoal = piece.goal === 'Recital' || piece.goal === 'Competition';
  const linked = (goals || []).find(
    (g) => g.piece_id === piece.id || (Array.isArray(g.piece_ids) && g.piece_ids.includes(piece.id)),
  );

  if (isEventGoal && name && name.trim() && date) {
    const type = PIECE_GOAL_TO_EVENT_TYPE[piece.goal];
    if (linked) {
      return base44.entities.Goal.update(linked.id, {
        title: name.trim(),
        type,
        target_date: date,
        piece_id: piece.id,
        piece_ids: [piece.id],
      });
    }
    return base44.entities.Goal.create({
      title: name.trim(),
      type,
      target_date: date,
      piece_id: piece.id,
      piece_ids: [piece.id],
      status: 'active',
    });
  }

  // Goal is no longer Recital/Competition (or name/date missing): remove/unlink.
  if (linked) {
    const allIds = Array.isArray(linked.piece_ids) && linked.piece_ids.length
      ? linked.piece_ids
      : (linked.piece_id ? [linked.piece_id] : []);
    const otherPieces = allIds.filter((id) => id !== piece.id);
    if (otherPieces.length === 0) {
      return base44.entities.Goal.delete(linked.id);
    }
    return base44.entities.Goal.update(linked.id, {
      piece_id: otherPieces[0] || null,
      piece_ids: otherPieces,
    });
  }
  return null;
}

// Set of piece IDs linked to at least one Goal event (via piece_id or piece_ids).
// Used to suppress duplicate "piece events" in getUpcomingEvents.
export function linkedPieceIds(goals) {
  const ids = new Set();
  for (const g of goals || []) {
    if (g.piece_id) ids.add(g.piece_id);
    if (Array.isArray(g.piece_ids)) g.piece_ids.forEach((id) => ids.add(id));
  }
  return ids;
}

// Returns the piece objects associated with an event (by piece_ids / piece_id).
export function eventPieces(event, pieces) {
  const ids = new Set([
    ...(Array.isArray(event?.piece_ids) ? event.piece_ids : []),
    ...(event?.piece_id ? [event.piece_id] : []),
  ]);
  return (pieces || []).filter((p) => ids.has(p.id));
}