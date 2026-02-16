export type BiologicalSex = "male" | "female" | "other";

export interface BmrInput {
  sex: BiologicalSex;
  age: number;
  heightCm: number;
  weightKg: number;
}

export interface EstimateInput extends BmrInput {
  activityMultiplier: number;
  goalAdjustmentKcal: number;
}

export interface EstimateResult {
  bmr: number;
  tdee: number;
  targetKcal: number;
  explanation: string;
}

function roundKcal(value: number): number {
  return Math.round(value);
}

export function calculateBmr(input: BmrInput): number {
  const { sex, age, heightCm, weightKg } = input;
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;

  if (sex === "male") return roundKcal(base + 5);
  if (sex === "female") return roundKcal(base - 161);

  // Fallback neutro quando sexo não se enquadra nas variantes clássicas da fórmula.
  return roundKcal(base - 78);
}

export function estimateCalories(input: EstimateInput): EstimateResult {
  const bmr = calculateBmr(input);
  const tdee = roundKcal(bmr * input.activityMultiplier);
  const targetKcal = roundKcal(tdee + input.goalAdjustmentKcal);

  const explanation = `BMR calculado por Mifflin-St Jeor e ajustado por atividade (${input.activityMultiplier}). Meta diária = TDEE (${tdee}) + ajuste (${input.goalAdjustmentKcal}).`;

  return { bmr, tdee, targetKcal, explanation };
}
