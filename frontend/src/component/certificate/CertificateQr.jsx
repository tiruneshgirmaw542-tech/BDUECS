import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export default function CertificateQr({ certificateId, certificateNo }) {
  const [src, setSrc] = useState('');

  useEffect(() => {
    let active = true;
    if (!certificateId) return undefined;
    const verificationUrl = `${window.location.origin}/certificate/verify/${certificateId}`;
    QRCode.toDataURL(verificationUrl, { width: 180, margin: 1, errorCorrectionLevel: 'M' })
      .then((dataUrl) => { if (active) setSrc(dataUrl); })
      .catch(() => { if (active) setSrc(''); });
    return () => { active = false; };
  }, [certificateId]);

  if (!src) return <div className="flex h-28 w-28 items-center justify-center border border-slate-200 text-center text-[10px] text-slate-400">QR unavailable</div>;
  return <div className="inline-flex flex-col items-center gap-1 bg-white p-1"><img src={src} alt={`QR code for certificate ${certificateNo || ''}`} className="h-28 w-28" /><span className="font-mono text-[9px] text-slate-500">Scan to verify</span></div>;
}
