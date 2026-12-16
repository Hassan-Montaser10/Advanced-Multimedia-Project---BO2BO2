import { useRef } from "react";

import Snackbar from "../../Components/Snackbar.jsx";
import useAnalyze from "../../Hooks/UseAnalyze.jsx";
import {
  UploadCard,
  ReferenceEyeCard,
  ReferenceChartCard,
  UserDistributionCard,
} from "./HomeComponents.jsx";

export default function Home() {
  const captureRef = useRef(null);
  const {
    preview,
    error,
    phase,
    capturing,
    result,
    reference,
    handleSelect,
    handleClear,
    handleAnalyze,
    handleDownload,
    handleOpenCamera,
  } = useAnalyze(captureRef);

  return (
    <main ref={captureRef} className="mx-auto max-w-[1024px] bg-page p-6">
      <Snackbar level={phase === "done" ? result?.level : "idle"} />
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-y-16">
        <UploadCard
          preview={preview}
          error={error}
          phase={phase}
          capturing={capturing}
          onSelect={handleSelect}
          onClear={handleClear}
          onAnalyze={handleAnalyze}
          onDownload={handleDownload}
          onOpenCamera={handleOpenCamera}
        />
        <ReferenceEyeCard reference={reference} />
        <UserDistributionCard result={phase === "done" ? result : null} />
        <ReferenceChartCard reference={reference} />
      </div>
      <p className="mt-8 text-center text-[13px] text-[#8fb9d3]">
        لا يغني هذا الفحص الأولي عن استشارة طبيب العيون المختص.
      </p>
    </main>
  );
}