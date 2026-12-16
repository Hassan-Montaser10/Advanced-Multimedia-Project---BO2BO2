import { useEffect, useState } from "react";
import { toPng } from "html-to-image";
import { analyzeImage, captureFromCamera, fetchNormalReferenceData } from "../utils/analyze.jsx";
import { ACCEPTED_TYPES, MAX_FILE_MB, REFERENCE } from "../utils/config.jsx";

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export default function useAnalyze(captureRef) {
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState("idle"); // idle | analyzing | done
  const [capturing, setCapturing] = useState(false);
  const [result, setResult] = useState(null);
  const [reference, setReference] = useState(REFERENCE);

  useEffect(() => {
    let active = true;
    fetchNormalReferenceData().then((data) => {
      if (active && data) setReference(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const reset = () => {
    setPhase("idle");
    setResult(null);
  };

  const handleSelect = async (f) => {
    if (!f) return;
    if (!ACCEPTED_TYPES.includes(f.type)) return setError("الصيغة غير مدعومة. اختر صورة PNG أو JPG.");
    if (f.size > MAX_FILE_MB * 1024 * 1024) return setError(`حجم الصورة أكبر من ${MAX_FILE_MB} ميجابايت.`);
    setError("");
    reset();
    setFile(f);
    try {
      const dataUrl = await fileToDataUrl(f);
      setPreview(dataUrl);
    } catch {
      setError("معرفناش نقرأ الصورة. جرّب تاني.");
    }
  };

  const handleClear = () => {
    setFile(null);
    setPreview(null);
    setError("");
    reset();
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setPhase("analyzing");
    setError("");
    try {
      const [res] = await Promise.all([
        analyzeImage(file),
        new Promise((r) => setTimeout(r, 900)),
      ]);
      setResult(res);
      setPhase("done");
    } catch (err) {
      const serverMsg = err?.response?.data?.error;
      setError(serverMsg || "حصلت مشكلة أثناء التحليل. جرّب تاني.");
      setPhase("idle");
    }
  };

  const handleDownload = async () => {
    if (!captureRef.current) return;
    setError("");
    try {
      const url = await toPng(captureRef.current, {
        pixelRatio: 2,
        cacheBust: false,
        backgroundColor: "#006194",
        style: {
          margin: "0",
          marginLeft: "0",
          marginRight: "0",
        },
      });
      const a = document.createElement("a");
      a.href = url;
      a.download = "buobuo-result.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      setError("معرفناش نحمّل النتيجة كصورة. جرّب تاني.");
    }
  };

  const handleOpenCamera = async () => {
    if (capturing || phase === "analyzing") return;
    setCapturing(true);
    setError("");
    try {
      const capturedFile = await captureFromCamera();
      if (capturedFile) await handleSelect(capturedFile);
    } catch (err) {
      if (err?.response?.status === 503) {
        setError("تعذّر فتح الكاميرا. تأكد من توصيل الكاميرا والسماح بالوصول لها.");
      } else {
        setError("حصلت مشكلة أثناء فتح الكاميرا. جرّب تاني.");
      }
    } finally {
      setCapturing(false);
    }
  };

  return { preview, error, phase, capturing, result, reference, handleSelect, handleClear, handleAnalyze, handleDownload, handleOpenCamera };
}
