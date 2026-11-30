import achievementsJson from './achievements.json';
import skillsJson from './skills.json';
import worksJson from './works.json';
import type { Achievement, Skill, Work } from './types';

export const achievements = achievementsJson as Achievement[];
export const skills = skillsJson as Skill[];
export const works = worksJson as Work[];
