export interface AchievementIcon {
	class: string;
	name: string;
}

export interface Achievement {
	icon: AchievementIcon;
	name: string;
	date: string;
}

export interface Experience {
	icon: AchievementIcon;
	company: string;
	role: string;
	location?: string;
	date: string;
	highlights: string[];
	stack?: string[];
}

export interface Publication {
	title: string;
	/** Short label, e.g. "Published paper" or "Thesis". */
	type: string;
	description: string;
	venue?: string;
	year?: string;
	link?: string;
}

export interface Skill {
	/** Font class for the icon, e.g. "fab fa-js" or "material-icons-round". */
	icon: string;
	/** Ligature text, for icon fonts that render a glyph from their content. */
	glyph?: string;
	/** Grouping label for the skills section; chips stay individually toggleable. */
	category?: string;
	/** Also the canonical key a work's skills are matched against. */
	name: string;
}

export interface Work {
	title: string;
	description: string;
	image: string;
	/** Canonical skill names, shared with the skills section. */
	skills?: string[];
	link?: string;
}
