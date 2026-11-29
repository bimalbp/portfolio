import { ResumeView } from "@/components/ResumeView";
import { getResume } from "@/lib/db";
import { ResumeChat } from "./ResumeChat";

export const dynamic = "force-dynamic";
export const metadata = { title: "Hire me" };

export default async function HireMe() {
  const resume = await getResume();
  const firstName = resume.name.split(" ")[0];
  return (
    <div className="container">
      <div className="hire-layout">
        <section className="card">
          <ResumeView resume={resume} />
        </section>
        <aside className="chat-wrap">
          <ResumeChat firstName={firstName} />
        </aside>
      </div>
    </div>
  );
}
