import { useEffect, useRef, useState } from "react";
import Card from "../components/Card";
import Button from "../components/Button";

const API_BASE = import.meta.env.VITE_API_URL || "";

/** Pull a bearer token (works with either token or accessToken) */
function getToken() {
  try {
    const auth = JSON.parse(localStorage.getItem("authUser") || "null");
    return auth?.token || auth?.accessToken || null;
  } catch {
    return null;
  }
}

export default function BiometricPage() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [active, setActive] = useState(false);       // camera active?
  const [captured, setCaptured] = useState(null);    // { blob, dataUrl, width, height, ts }
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    // Stop camera on unmount
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  async function startCamera() {
    setMsg("");
    try {
      // Prefer the user/selfie camera when available
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 720 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      setActive(true);
    } catch {
      setMsg(
        "Could not access the camera. Please allow camera permission or try a different device."
      );
      setActive(false);
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setActive(false);
  }

  /** Capture a frame → canvas → Blob (jpeg) + dataURL for preview */
  async function captureFrame() {
    setMsg("");
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    // Make a square crop (center) from the video frame for a neat portrait
    const vw = video.videoWidth || 720;
    const vh = video.videoHeight || 720;
    const size = Math.min(vw, vh);
    const sx = (vw - size) / 2;
    const sy = (vh - size) / 2;

    canvas.width = 720;
    canvas.height = 720;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, sx, sy, size, size, 0, 0, 720, 720);

    // Convert canvas -> Blob (JPEG) and also a preview dataURL
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const blob = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.92)
    );

    setCaptured({
      blob,
      dataUrl,
      width: 720,
      height: 720,
      ts: Date.now(),
    });
  }

  function retake() {
    setCaptured(null);
    setMsg("");
    if (!active) startCamera();
  }

  /** Prepare FormData so it’s ready to save to DB (and optionally POST it) */
  async function saveBiometric() {
    if (!captured?.blob) {
      setMsg("No image captured. Please capture a face photo first.");
      return;
    }

    setSaving(true);
    setMsg("");

    try {
      // Create a File from the Blob (gives it a filename & mimetype)
      const fileName = `face-${captured.ts}.jpg`;
      const file = new File([captured.blob], fileName, { type: "image/jpeg" });

      // Build multipart/form-data
      const fd = new FormData();
      fd.append("type", "face");           // server can use this if you also support fingerprints later
      fd.append("image", file);            // <-- main picture file
      // Optional extras (if your API accepts them)
      // fd.append("appointmentId", someId);
      // fd.append("applicationId", someId);

      // If you want to POST to your backend right now:
      const token = getToken();
      const res = await fetch(`${API_BASE}/api/biometrics`, {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          // DO NOT set Content-Type here; the browser will set the multipart boundary for FormData
        },
        body: fd,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || `Upload failed (${res.status})`);
      }

      const data = await res.json().catch(() => ({}));
      setMsg(`✅ Face image prepared & sent. Ref: ${data?.id || "saved"}`);

      // You can also stash a local pointer for Track Status or later re-try
      const saved = JSON.parse(localStorage.getItem("biometrics") || "[]");
      saved.unshift({
        id: data?.id || fileName,
        type: "face",
        at: new Date().toISOString(),
        // Store preview for quick local display (safe—already compressed)
        preview: captured.dataUrl,
      });
      localStorage.setItem("biometrics", JSON.stringify(saved));
    } catch (e) {
      setMsg(`❌ ${e.message || "Failed to save image"}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-12">
      <Card className="p-6">
        <div className="mb-4">
          <h1 className="text-2xl font-bold">Verify Biometric Capture</h1>
          <p className="text-sm text-slate-600">
            Face Capture (front camera) — prepare and save your image securely.
          </p>
        </div>

        {/* Video / Preview area (unchanged layout) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl overflow-hidden ring-1 ring-slate-200 bg-black/5 aspect-square grid place-items-center">
            {!captured ? (
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src={captured.dataUrl}
                alt="Captured face"
                className="h-full w-full object-cover"
              />
            )}
          </div>

          <div className="rounded-xl ring-1 ring-slate-200 p-4 space-y-3">
            <div className="text-sm text-slate-700">
              Make sure your face is centered, well-lit, and clearly visible.
            </div>

            <div className="flex flex-wrap gap-2">
              {!active ? (
                <Button
                  className="bg-indigo-600 hover:bg-indigo-700"
                  onClick={startCamera}
                >
                  Start Camera
                </Button>
              ) : (
                <Button
                  className="bg-indigo-600 hover:bg-indigo-700"
                  onClick={stopCamera}
                >
                  Stop Camera
                </Button>
              )}

              <Button
                className="bg-indigo-600 hover:bg-indigo-700"
                onClick={captureFrame}
                disabled={!active}
              >
                Capture
              </Button>

              {captured && (
                <Button
                  className="bg-indigo-600 hover:bg-indigo-700"
                  onClick={retake}
                >
                  Retake
                </Button>
              )}

              <Button
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={saveBiometric}
                disabled={!captured || saving}
              >
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>

            {msg && (
              <div
                className={`text-sm ${
                  msg.startsWith("❌")
                    ? "text-rose-700"
                    : msg.startsWith("✅")
                    ? "text-emerald-700"
                    : "text-slate-700"
                }`}
              >
                {msg}
              </div>
            )}
          </div>
        </div>

        {/* Hidden canvas used for capture/encoding */}
        <canvas ref={canvasRef} className="hidden" />
      </Card>
    </section>
  );
}
