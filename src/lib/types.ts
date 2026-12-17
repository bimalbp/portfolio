export type SiteSettings = {
  name: string;
  tagline: string;
  /** Markdown shown on the home page. */
  intro: string;
  heroImage?: string;
  location?: string;
  links: { label: string; url: string }[];
};

export type ResumeEntry = {
  role: string;
  org: string;
  location?: string;
  start: string;
  end?: string;
  bullets: string[];
};

export type Resume = {
  name: string;
  headline: string;
  email?: string;
  location?: string;
  summary: string;
  experience: ResumeEntry[];
  education: { school: string; degree: string; year?: string }[];
  skills: { group: string; items: string[] }[];
  /** Other sections, e.g. Projects, Certifications, Awards. */
  extras?: { title: string; items: string[] }[];
  /** Private notes the chat agent may use (e.g. availability, work preferences). Never shown on the page. */
  agentNotes: string;
};

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  /** Markdown body. */
  body: string;
  coverImage?: string;
  tags: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Pic = {
  id: string;
  url: string;
  caption: string;
  createdAt: string;
};

export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export type Availability = {
  /** IANA zone the weekly hours are expressed in. */
  timezone: string;
  slotMinutes: number;
  bookingWindowDays: number;
  minNoticeHours: number;
  weekly: Record<Weekday, { start: string; end: string }[]>;
};

export type Booking = {
  id: string;
  /** ISO UTC */
  start: string;
  /** ISO UTC */
  end: string;
  /** "booking" = a visitor reserved it, "block" = owner blocked it. */
  kind: "booking" | "block";
  name: string;
  email?: string;
  topic?: string;
  notes?: string;
  createdAt: string;
};

/** What the public sees for a taken slot: nothing but the time. */
export type BusyRange = { start: string; end: string };

/**
 * Who may see a knowledge-base entry through the gated resume view (/view).
 * public: any valid link. trusted: only links issued at the trusted tier.
 * private: notes to self; never sent to the model.
 */
export type Visibility = "public" | "trusted" | "private";
export type LinkTier = "public" | "trusted";

/** One fact or answer the recruiter agent may use. Written and approved by the owner. */
export type KbEntry = {
  id: string;
  topic: string;
  /** Optional role this entry is about, e.g. "Senior Engineer · Acme". Empty = general. */
  role: string;
  /** Markdown. */
  body: string;
  visibility: Visibility;
  createdAt: string;
  updatedAt: string;
};

/** A signed, expiring link to /view that the owner sends to one recruiter or company. */
export type ShareLink = {
  id: string;
  /** Who it was sent to, e.g. "Jane at Initech". Owner only. */
  label: string;
  tier: LinkTier;
  /** ISO UTC */
  expiresAt: string;
  /** ISO UTC; set when the owner revokes the link. */
  revokedAt?: string;
  createdAt: string;
  firstOpenedAt?: string;
  lastOpenedAt?: string;
  openCount: number;
};

/** One question asked through a share link, with the answer given. Owner only. */
export type LinkChatLog = {
  id: string;
  linkId: string;
  /** ISO UTC */
  at: string;
  question: string;
  answer: string;
};
