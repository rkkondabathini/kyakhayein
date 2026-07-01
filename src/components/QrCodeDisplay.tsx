import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrCodeDisplay({ value }: { value: string }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, { width: 220, margin: 1 }).then((url) => {
      if (!cancelled) setDataUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [value]);

  if (!dataUrl) return null;

  return (
    <div className="qr-wrap">
      <img src={dataUrl} alt="Session QR code" width={220} height={220} />
      <p className="muted">Scan to join</p>
    </div>
  );
}
