

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Layout({ children }: { activePage: string; pageTitle: string; children: React.ReactNode }) {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    try {
      const user = storedUser ? JSON.parse(storedUser) : null;
      if (user?.role !== "admin") {
        router.replace(user?.role === "volunteer" ? "/volunteerdb/dashboard" : "/userdb/dashboard");
        return;
      }
      window.setTimeout(() => setIsChecking(false), 0);
    } catch {
      router.replace("/login");
    }
  }, [router]);

  if (isChecking) return <div className="min-h-screen bg-slate-50" />;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">

          <main className="flex-1 bg-slate-100 p-6 lg:p-8">{children}</main>

    </div>
  );
}