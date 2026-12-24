export interface SkillCategory {
  id: string;
  name: string;
  iconName: string;
  skills: string[];
  description?: string;
}

export interface SocialLink {
  name: string;
  url: string;
  icon: string;
  badgeUrl: string;
  label: string;
}
