import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

interface Props {
  onScan: (decodedText: string) => void;
  onClose: () => void;
}

const ELEMENT_ID = 'qr-reader';

export function QrScanner({ onScan, onClose }: Props) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const scanner = new Html5Qrcode(ELEMENT_ID);
    scannerRef.current = scanner;
    let stopped = false;

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: 220 },
        (decodedText) => {
          if (stopped) return;
          stopped = true;
          scanner.stop().then(() => onScan(decodedText));
        },
        undefined,
      )
      .catch(() => setError('Could not access camera — check camera permissions for this site'));

    return () => {
      stopped = true;
      if (scanner.isScanning) {
        scanner.stop().catch(() => {});
      }
    };
  }, [onScan]);

  return (
    <div className="card">
      <h2>Scan QR code</h2>
      {error && <p className="error">{error}</p>}
      <div id={ELEMENT_ID} style={{ width: '100%', borderRadius: 10, overflow: 'hidden' }} />
      <button type="button" className="secondary" onClick={onClose} style={{ marginTop: 12 }}>
        Cancel
      </button>
    </div>
  );
}
