import { JudgeAccessGate } from "@/app/components/judge-access-gate";
import { DashboardContent } from "@/app/components/dashboard-content";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <JudgeAccessGate>
      <DashboardContent />
    </JudgeAccessGate>
  );
}
