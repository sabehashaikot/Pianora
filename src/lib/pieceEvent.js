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