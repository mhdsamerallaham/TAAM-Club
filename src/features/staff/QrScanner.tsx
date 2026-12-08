import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, X, AlertTriangle } from 'lucide-react';

interface QrScannerProps {
  actionLabel: string;
  onDetected: (qrData: string) => void;
  onClose: () => void;
}

export default function QrScanner({ actionLabel, onDetected, onClose }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const detectedRef = useRef(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    let active = true;

    function stopCamera() {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
    }

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErrorMsg(
          'Tarayıcınız kamera erişimini desteklemiyor veya sayfa güvenli bağlantı (HTTPS) üzerinden açılmamış.',
        );
        setStarting(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStarting(false);

        const tick = () => {
          if (!active || detectedRef.current) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
            const w = video.videoWidth;
            const h = video.videoHeight;
            if (w > 0 && h > 0) {
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(video, 0, 0, w, h);
                const imgData = ctx.getImageData(0, 0, w, h);
                const decoded = jsQR(imgData.data, w, h, { inversionAttempts: 'dontInvert' });
                if (decoded?.data) {
                  detectedRef.current = true;
                  stopCamera(); // Okuma anında kamerayı HEMEN kapat
                  onDetected(decoded.data);
                  return;
                }
              }
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };

        rafRef.current = requestAnimationFrame(tick);
      } catch (err) {
        if (!active) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorMsg(
            'Kamera izni reddedildi. Tarayıcı adres çubuğundaki kilit/site ayarları simgesinden Kamera iznini "İzin Ver" yapıp sayfayı yenileyin.',
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setErrorMsg('Cihazınızda kullanılabilir bir arka kamera bulunamadı.');
        } else {
          setErrorMsg('Kamera açılamadı. Başka bir uygulama kamerayı kullanıyor olabilir; kapatıp tekrar deneyin.');
        }
        setStarting(false);
      }
    }

    startCamera();
    return () => {
      active = false;
      stopCamera();
    };
  }, [onDetected]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="QR Kod Tarayıcı"
    >
      <div className="w-full max-w-md bg-white rounded-2xl overflow-hidden shadow-2xl">
        <div className="bg-taam-blue text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Camera size={20} />
            <span className="font-accent font-semibold text-sm">{actionLabel} — QR Okut</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            aria-label="Kamerayı kapat"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5">
          {errorMsg ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm font-accent text-red-800 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
                <p>{errorMsg}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-taam-blue text-white font-semibold text-sm"
              >
                Kapat
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative rounded-xl overflow-hidden bg-black aspect-square">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <canvas ref={canvasRef} className="hidden" />
                {/* Hedef çerçevesi */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-56 h-56 border-2 border-white/90 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
                </div>
                {starting && (
                  <div className="absolute inset-0 bg-black/70 flex items-center justify-center text-white text-sm font-accent">
                    Arka kamera başlatılıyor...
                  </div>
                )}
              </div>
              <p className="text-center font-accent text-xs text-taam-gray">
                İşletme kiosk ekranındaki QR kodunu çerçevenin içine tutun. Okuma yapıldığında kamera otomatik kapanır.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
