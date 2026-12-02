import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X } from 'lucide-react';

export default function CertificateScanner({ onResult }) {
  const scannerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => { scannerRef.current?.stop().catch(() => {}); }, []);

  const close = async () => {
    if (scannerRef.current) await scannerRef.current.stop().catch(() => {});
    scannerRef.current = null;
    setOpen(false);
  };

  const start = async () => {
    setError('');
    setOpen(true);
    try {
      const scanner = new Html5Qrcode('certificate-qr-reader');
      scannerRef.current = scanner;
      await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 220, height: 220 } }, async (decodedText) => {
        await close();
        onResult(decodedText);
      }, () => {});
    } catch (scanError) {
      setError(scanError.message || 'Camera access is unavailable.');
    }
  };

  return <>
    <button type="button" onClick={start} className="inline-flex items-center gap-2 rounded-md border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700"><Camera size={15} /> Scan QR Certificate</button>
    {open && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"><div className="w-full max-w-md rounded-xl bg-white p-4 shadow-xl"><div className="flex items-center justify-between"><h2 className="font-bold text-slate-900">Scan Certificate QR</h2><button type="button" onClick={close} aria-label="Close scanner"><X size={18} /></button></div><div id="certificate-qr-reader" className="mt-4 overflow-hidden rounded-lg" />{error && <p className="mt-3 text-xs text-rose-600">{error}</p>}<p className="mt-3 text-xs text-slate-500">Allow camera access and point it at the certificate QR code.</p></div></div>}
  </>;
}
