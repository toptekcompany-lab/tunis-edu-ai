export type UnitType = "mm" | "cm" | "m";

/**
 * Internal world unit is centimeters (1 Three.js unit = 1 cm).
 * All exported STL/OBJ and UI numeric fields convert deterministically.
 */
const FACTOR_FROM_CM: Record<UnitType, number> = {
  cm: 1,
  mm: 10,
  m: 0.01,
};

export function cmToUnit(valueCm: number, unit: UnitType): number {
  const scaled = valueCm * FACTOR_FROM_CM[unit];
  return Math.round(scaled * 1000) / 1000;
}

export function unitToCm(valueInUnit: number, unit: UnitType): number {
  if (!Number.isFinite(valueInUnit)) return 0;
  return valueInUnit / FACTOR_FROM_CM[unit];
}

export function volumeCm3ToUnit(volumeCm3: number, unit: UnitType): number {
  const factor = FACTOR_FROM_CM[unit];
  const converted = volumeCm3 * factor * factor * factor;
  return Math.round(converted * 1000) / 1000;
}

export function defaultGridStepCm(unit: UnitType): number {
  if (unit === "mm") return 0.5; // 5 mm
  if (unit === "m") return 50; // 0.5 m
  return 1; // 1 cm
}

export function snapValueCm(valueCm: number, stepCm: number, enabled: boolean): number {
  if (!enabled || !Number.isFinite(stepCm) || stepCm <= 0) {
    return Math.round(valueCm * 1000) / 1000;
  }
  return Math.round(Math.round(valueCm / stepCm) * stepCm * 1000) / 1000;
}

export function formatLength(valueCm: number, unit: UnitType): string {
  const val = cmToUnit(valueCm, unit);
  return `${val} ${unit}`;
}

export function formatVolume(volumeCm3: number, unit: UnitType): string {
  const val = volumeCm3ToUnit(volumeCm3, unit);
  return `${val} ${unit}³`;
}
