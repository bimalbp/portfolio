import { getResume } from "@/lib/db";
import { ResumeEditor } from "./ResumeEditor";

export default async function ResumeAdmin() {
  return <ResumeEditor initial={await getResume()} />;
}
