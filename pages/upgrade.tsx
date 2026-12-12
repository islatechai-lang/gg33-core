import UpgradePage from "@/pages/upgrade";
import { ProtectedRoute } from "@/components/ProtectedRoute";

export default function Upgrade() {
  return (
    <ProtectedRoute>
      <UpgradePage />
    </ProtectedRoute>
  );
}
