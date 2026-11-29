import { requireOwner } from "@/lib/auth";
import { logout } from "../actions";
import { AdminTabs } from "./AdminTabs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireOwner();
  return (
    <div className="container">
      <div className="row" style={{ marginBottom: 12 }}>
        <h1 style={{ margin: 0, fontSize: "1.8rem" }}>Admin</h1>
        <span className="spacer" />
        <form action={logout}>
          <button className="btn ghost sm">Sign out</button>
        </form>
      </div>
      <AdminTabs />
      {children}
    </div>
  );
}
