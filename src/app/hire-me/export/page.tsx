import { ResumeView } from "@/components/ResumeView";
import { getResume } from "@/lib/db";
import { ExportTools } from "./ExportTools";

export const dynamic = "force-dynamic";
export const metadata = { title: "Resume export", robots: { index: false } };

export default async function ExportPage() {
  const resume = await getResume();
  const { agentNotes: _private, ...publicResume } = resume;
  return (
    <div className="container narrow">
      <div className="card">
        <ResumeView resume={resume} />
        <ExportTools resume={publicResume} />
      </div>
    </div>
  );
}
