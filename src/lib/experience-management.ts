export type ExperienceAction = 'hide' | 'show' | 'delete';

export function canDeleteExperience(bookingCount: number): boolean {
  return bookingCount === 0;
}

export function isExperienceBookable(experience: { is_hidden: boolean } | null, available = true): boolean {
  return available && experience !== null && !experience.is_hidden;
}