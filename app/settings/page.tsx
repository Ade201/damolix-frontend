import { Suspense } from "react";
import SettingsCenter from "@/components/SettingsCenter";

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SettingsCenter />
    </Suspense>
  );
}