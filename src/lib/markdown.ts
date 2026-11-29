import { marked } from "marked";

/** Markdown -> HTML. Content is owner-authored; raw HTML in it is stripped. */
export function md(src: string): string {
  const html = marked.parse(src ?? "", { async: false, gfm: true, breaks: false }) as string;
  return html.replace(/<(script|iframe|object|embed|style)[\s\S]*?<\/\1>/gi, "").replace(/\son\w+="[^"]*"/gi, "");
}
