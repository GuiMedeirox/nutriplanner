export interface ApiError {
  error: {
    code: string;
    message: string;
    details: unknown;
  };
}

export interface ApiResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
}

export interface User {
  id: string;
  email: string;
  createdAt?: string;
}

export interface ActivityLevel {
  id: string;
  name: string;
  multiplier: number;
}

export interface EstimateResult {
  bmr: number;
  tdee: number;
  targetKcal: number;
  explanation: string;
}

export interface Profile {
  displayName: string;
  sex: "male" | "female" | "other" | null;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevelId: string | null;
  activityLevelName: string | null;
  activityMultiplier: number | null;
  goalAdjustmentKcal: number;
  language: string;
  weightUnit: "kg" | "lb";
  heightUnit: "cm" | "ft+in";
  updatedAt: string;
}

export interface MealItem {
  id?: string;
  foodName: string;
  qty: number;
  unit: "g" | "ml" | "unidade";
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface Meal {
  id: string;
  name: string;
  time: string | null;
  items: MealItem[];
}

export interface DaySummary {
  consumedKcal: number;
  targetKcal: number | null;
  remainingKcal: number | null;
  adherence: number | null;
}

export interface DayData {
  date: string;
  meals: Meal[];
  summary: DaySummary;
}

export interface WeightPoint {
  id: string;
  date: string;
  weightKg: number;
}
