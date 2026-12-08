
export interface SocialLink {
  platform: string;
  url: string;
  handle: string;
}

export interface NavLink {
  id?: string;
  path: string;
  label: string;
  en?: string;
}

export interface Profile {
  name: string;
  role: string;
  bio: string;
  avatarUrl: string;
  logoUrl?: string; // New field for custom logo
  location: string;
  tags?: string[];
  navLinks?: NavLink[];
  socials: SocialLink[];
}

export interface PhotoGroup {
  id: string;
  slug?: string;
  title: string;
  location: string;
  count: number;
  coverUrl: string;
  shootingYears?: number[];
  date: string;
  lastEditedTime?: string;
  ticketNumber: string;
  homeCaption?: string;
  description?: string;
  images?: string[];
  featured?: boolean; // New: Controls visibility on Home
}

export interface Thought {
  id: string;
  content: string;
  date: string;
  time: string;
  tags: string[];
  featured?: boolean; // New: Controls visibility on Home
}

export interface BlogPost {
  id: string;
  slug?: string;
  title: string;
  excerpt: string;
  date: string;
  lastEditedTime?: string;
  readTime: string;
  category: string;
  tags?: string[];
  relatedPostIds?: string[];
  imageUrl?: string;
  content?: string[];
  featured?: boolean; // New: Controls visibility on Home
}
