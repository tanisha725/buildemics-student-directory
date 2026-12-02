// Fixed vocabularies keep filters consistent across AI-generated and edited profiles.

export const SUBJECTS = [
  "Artificial Intelligence & Machine Learning",
  "Computer Science",
  "Climate & Environment",
  "Robotics & Engineering",
  "Biology & Biotechnology",
  "Medicine & Health",
  "Physics",
  "Chemistry",
  "Mathematics",
  "Economics",
  "Social Sciences",
  "Psychology",
  "Humanities",
] as const;

export type Subject = (typeof SUBJECTS)[number];

export const ACADEMIC_LEVELS = [
  "GRADE_6",
  "GRADE_7",
  "GRADE_8",
  "GRADE_9",
  "GRADE_10",
  "GRADE_11",
  "GRADE_12",
  "UNDERGRADUATE",
  "OTHER",
] as const;

export type AcademicLevelValue = (typeof ACADEMIC_LEVELS)[number];

export const ACADEMIC_LEVEL_LABELS: Record<AcademicLevelValue, string> = {
  GRADE_6: "Grade 6",
  GRADE_7: "Grade 7",
  GRADE_8: "Grade 8",
  GRADE_9: "Grade 9",
  GRADE_10: "Grade 10",
  GRADE_11: "Grade 11",
  GRADE_12: "Grade 12",
  UNDERGRADUATE: "Undergraduate",
  OTHER: "Other",
};

export function isSubject(value: string): value is Subject {
  return (SUBJECTS as readonly string[]).includes(value);
}

export function isAcademicLevel(value: string): value is AcademicLevelValue {
  return (ACADEMIC_LEVELS as readonly string[]).includes(value);
}
