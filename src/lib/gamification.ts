"use client";

import { useEffect, useState, useCallback } from "react";

export interface GamificationState {
  stars: number;
  solvedExercises: number;
  lessonProgress: Record<string, number>; // lessonId -> 0..100
  badges: string[];
}

const STORAGE_KEY = "rafiqi_tunisia_gamification_v1";

const DEFAULT_STATE: GamificationState = {
  stars: 20, // نجوم ترحيبية للتلميذ
  solvedExercises: 0,
  lessonProgress: {},
  badges: ["بداية موفقة"],
};

function computeBadges(stars: number, solved: number): string[] {
  const badges = ["بداية موفقة"];
  if (solved >= 1) badges.push("أول تمرين محلول");
  if (stars >= 50) badges.push("نجم مثابر");
  if (stars >= 120) badges.push("بطل المراجعة");
  if (solved >= 10) badges.push("عبقري التمارين");
  return badges;
}

export function loadGamificationState(): GamificationState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<GamificationState>;
    return {
      stars: typeof parsed.stars === "number" ? parsed.stars : DEFAULT_STATE.stars,
      solvedExercises:
        typeof parsed.solvedExercises === "number"
          ? parsed.solvedExercises
          : DEFAULT_STATE.solvedExercises,
      lessonProgress: parsed.lessonProgress ?? {},
      badges: Array.isArray(parsed.badges) ? parsed.badges : DEFAULT_STATE.badges,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveGamificationState(state: GamificationState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    queueMicrotask(() => {
      window.dispatchEvent(new Event("gamification-updated"));
    });
  } catch {
    // ignore quota errors
  }
}

export function useGamification() {
  const [state, setState] = useState<GamificationState>(DEFAULT_STATE);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setState(loadGamificationState());
    setMounted(true);

    const handleSync = () => {
      setState(loadGamificationState());
    };
    window.addEventListener("gamification-updated", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("gamification-updated", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const awardExerciseSuccess = useCallback(
    (lessonId: string, starsEarned = 10, progressIncrement = 25) => {
      setState((prev) => {
        const currentProgress = prev.lessonProgress[lessonId] ?? 0;
        const nextProgress = Math.min(100, currentProgress + progressIncrement);
        const nextStars = prev.stars + starsEarned;
        const nextSolved = prev.solvedExercises + 1;
        const nextState: GamificationState = {
          stars: nextStars,
          solvedExercises: nextSolved,
          lessonProgress: {
            ...prev.lessonProgress,
            [lessonId]: nextProgress,
          },
          badges: computeBadges(nextStars, nextSolved),
        };
        saveGamificationState(nextState);
        return nextState;
      });
    },
    []
  );

  const advanceLessonReading = useCallback(
    (lessonId: string, minProgress = 15) => {
      setState((prev) => {
        const current = prev.lessonProgress[lessonId] ?? 0;
        if (current >= minProgress) return prev;
        const nextState: GamificationState = {
          ...prev,
          lessonProgress: {
            ...prev.lessonProgress,
            [lessonId]: minProgress,
          },
        };
        saveGamificationState(nextState);
        return nextState;
      });
    },
    []
  );

  const getLessonProgress = useCallback(
    (lessonId: string) => state.lessonProgress[lessonId] ?? 0,
    [state.lessonProgress]
  );

  return {
    state,
    mounted,
    awardExerciseSuccess,
    advanceLessonReading,
    getLessonProgress,
  };
}
