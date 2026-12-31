export const DRAFT_SECONDARY_TRACKS = [
  { id: "eco", name: "اقتصاد وتصرف" },
  { id: "info", name: "علوم الإعلامية" },
  { id: "let", name: "آداب" },
  { id: "math", name: "رياضيات" },
  { id: "scexp", name: "علوم تجريبية" },
  { id: "sport", name: "رياضة" },
  { id: "tech", name: "علوم تقنية" },
] as const;

const DRAFT_TRACK_ONLY_SUBJECTS: Record<string, Record<string, string[]>> = {
  "3-secondary": {
    eco: ["review_eco", "management"],
    info: ["review_algo", "review_sti"],
    sport: ["biology"],
    tech: ["technology"],
  },
  baccalaureate: {
    eco: ["review_eco", "management"],
    info: ["review_algo", "review_sti"],
    let: ["islamic"],
    sport: ["biology", "geography", "history", "review_sportspec"],
    tech: ["technology"],
  },
};

export function getDraftTrackSubjects<T extends { id: string }>(
  gradeId: string, subjects: T[], trackId: string,
): T[] {
  const mapping = DRAFT_TRACK_ONLY_SUBJECTS[gradeId];
  if (!mapping) return subjects;
  return subjects.filter(subject =>
    subject.id.endsWith(`__${trackId}`) || mapping[trackId]?.includes(subject.id)
  );
}

export function getDraftTrackOptions(gradeId: string, subjects: Array<{ id: string }>) {
  if (!DRAFT_TRACK_ONLY_SUBJECTS[gradeId]) return [];
  return DRAFT_SECONDARY_TRACKS.filter(track =>
    getDraftTrackSubjects(gradeId, subjects, track.id).length > 0
  );
}
