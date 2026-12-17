import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResumeChat } from "@/app/hire-me/ResumeChat";
import { ResumeView } from "@/components/ResumeView";
import { getResume } from "@/lib/db";
import { currentViewerLink } from "@/lib/links";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Resume",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

// Gated resume view: only reachable after opening a valid /r/<token> link.
export default async function View() {
  const link = await currentViewerLink();
  if (!link) notFound();
  const resume = await getResume();
  const firstName = resume.name.split(" ")[0];
  return (
    <div className="container">
      <div className="hire-layout">
        <section className="card">
          <ResumeView resume={resume} />
          {resume.email && (
            <p style={{ marginTop: 20 }}>
              <a className="btn" href={`mailto:${resume.email}`}>
                Email {firstName}
              </a>
            </p>
          )}
        </section>
        <aside className="chat-wrap">
          <ResumeChat
            firstName={firstName}
            endpoint="/api/view/chat"
            storageKey={`view-chat:${link.id}`}
            subtitle={`An AI assistant (Claude) that answers only from notes ${firstName} approved`}
            notice={`Questions you ask here are saved and visible to ${firstName}.`}
            showExport={false}
          />
        </aside>
      </div>
    </div>
  );
}
