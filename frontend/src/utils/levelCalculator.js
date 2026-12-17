export const getLevelFromPoints = (points) => {
  if (points >= 150) return 'PRO';
  if (points >= 50) return 'MODERATE';
  return 'BEGINNER';
};