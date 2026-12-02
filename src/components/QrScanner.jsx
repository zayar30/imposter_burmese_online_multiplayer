import { useEffect, useRef, useState } from "react";
import QrScannerEngine from "qr-scanner";

export default function QrScanner({ onScan, onCancel, copy }) {
  const videoRef = useRef(null);
  const [error, setError] = useState("");
  const onScanRef = useRef(onScan);
  const copyRef = useRef(copy);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);
  useEffect(() => {
    copyRef.current = copy;
  }, [copy]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    let active = true;
    const scanner = new QrScannerEngine(
      video,
      ({ data }) => {
        if (!active) return;
        active = false;
        scanner.stop();
        onScanRef.current(data);
      },
      {
        preferredCamera: "environment",
        maxScansPerSecond: 25,
        highlightScanRegion: true,
        returnDetailedScanResult: true,
      },
    );
    scanner.start().catch(() => {
      if (active) setError(copyRef.current.camera);
    });
    return () => {
      active = false;
      scanner.destroy();
    };
  }, []);

  return (
    <div className="qr-scanner-backdrop">
      <section className="qr-scanner card" role="dialog" aria-modal="true" aria-label="Scan room QR code">
        <h2>{copy.scanTitle}</h2>
        <div className="qr-camera-wrap">
          <video ref={videoRef} autoPlay playsInline muted />
        </div>
        {error && <p className="multiplayer-error">{error}</p>}
        <button className="secondary-button" onClick={onCancel}>{copy.close}</button>
      </section>
    </div>
  );
}
