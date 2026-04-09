export function calculatePercentage(marks: number, totalMarks: number): number {
  if (totalMarks <= 0) {
    return 0;
  }

  return Math.round((marks / totalMarks) * 1000) / 10;
}

export function calculateGpa(percentages: number[]): number | null {
  if (!percentages.length) {
    return null;
  }

  const average = percentages.reduce((sum, value) => sum + value, 0) / percentages.length;
  const gpa = (average / 100) * 4;
  return Math.max(0, Math.min(4, Math.round(gpa * 100) / 100));
}

export function calculateFinalGrade(percent: number): string {
  if (percent >= 90) return "A";
  if (percent >= 80) return "B";
  if (percent >= 70) return "C";
  if (percent >= 60) return "D";
  return "F";
}
