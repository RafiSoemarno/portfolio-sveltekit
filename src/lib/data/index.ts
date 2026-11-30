import achievementsJson from './achievements.json';
import experienceJson from './experience.json';
import publicationsJson from './publications.json';
import skillsJson from './skills.json';
import worksJson from './works.json';
import type { Achievement, Experience, Publication, Skill, Work } from './types';

export const achievements = achievementsJson as Achievement[];
export const experiences = experienceJson as Experience[];
export const publications = publicationsJson as Publication[];
export const skills = skillsJson as Skill[];
export const works = worksJson as Work[];
