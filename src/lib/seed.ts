import type { Availability, Post, Resume, SiteSettings } from "./types";

// Starter content. Everything here is editable from /admin once the site runs.

export const defaultSettings: SiteSettings = {
  name: "Bimal Paul",
  tagline: "Builder of things. Occasional rambler.",
  intro:
    "Hi, I'm **Bimal**. This is my corner of the internet: what I've worked on, what I'm thinking about, and a few pictures that make me smile.\n\nIf you're hiring, the **Hire me** page has my resume and an assistant that can answer questions about it.",
  location: "",
  links: [
    { label: "LinkedIn", url: "https://www.linkedin.com/" },
    { label: "GitHub", url: "https://github.com/" },
  ],
};

export const defaultResume: Resume = {
  name: "Bimal Paul",
  headline: "Replace this with your headline",
  email: "",
  location: "",
  summary:
    "Placeholder summary. Sign in at /admin and paste your real resume content here.",
  experience: [
    {
      role: "Your Role",
      org: "Company",
      location: "City",
      start: "2022",
      end: "Present",
      bullets: ["What you did and the impact it had.", "Another accomplishment."],
    },
  ],
  education: [{ school: "University", degree: "Degree", year: "2015" }],
  skills: [
    { group: "Languages", items: ["TypeScript", "Python"] },
    { group: "Cloud", items: ["AWS"] },
  ],
  agentNotes:
    "Notes only the chat assistant sees, e.g. 'Open to remote roles. Earliest start date: two weeks after offer.'",
};

export const defaultAvailability: Availability = {
  timezone: "America/New_York",
  slotMinutes: 30,
  bookingWindowDays: 21,
  minNoticeHours: 12,
  weekly: {
    mon: [{ start: "09:00", end: "17:00" }],
    tue: [{ start: "09:00", end: "17:00" }],
    wed: [{ start: "09:00", end: "17:00" }],
    thu: [{ start: "09:00", end: "17:00" }],
    fri: [{ start: "09:00", end: "15:00" }],
    sat: [],
    sun: [],
  },
};

export function defaultPosts(): Post[] {
  const now = new Date().toISOString();
  return [
    {
      id: "welcome",
      slug: "hello-world",
      title: "Hello, world",
      excerpt: "The first rambling. Many more to come.",
      body: "This is the first post on **Ramblings**.\n\nWrite new posts from the admin page. They're Markdown, so you can use *emphasis*, lists, links and code:\n\n```js\nconsole.log('hi');\n```",
      tags: ["meta"],
      published: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}
