import React, { useRef, useState, useEffect, useCallback } from 'react';
import jsQR from 'jsqr';
import { Camera, X, Upload, Copy, Link as LinkIcon, RefreshCcw } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ScannerModal({ onClose, onResult }: { onClose: () => void, onResult?: (text: string) => void }) {
  const [result, setResult] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [hasCamera, setHasCamera] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setHasCamera(false);
        setCameraError(true);
        return;
      }
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      } catch (fallbackErr) {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        streamRef.current = stream;
        setIsScanning(true);
        setHasCamera(true);
        setCameraError(false);
        requestAnimationFrame(tick);
      }
    } catch (err) {
      console.warn("Camera not available or access denied");
      setHasCamera(false);
      setCameraError(true);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  };

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const tick = () => {
    if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA && isScanning) {
      const canvasElement = canvasRef.current;
      const canvas = canvasElement?.getContext('2d');
      if (canvasElement && canvas) {
        canvasElement.height = videoRef.current.videoHeight;
        canvasElement.width = videoRef.current.videoWidth;
        canvas.drawImage(videoRef.current, 0, 0, canvasElement.width, canvasElement.height);
        const imageData = canvas.getImageData(0, 0, canvasElement.width, canvasElement.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });
        
        if (code) {
          setResult(code.data);
          stopCamera();
        } else {
          requestAnimationFrame(tick);
        }
      }
    } else {
      if (isScanning) {
        requestAnimationFrame(tick);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, img.width, img.height);
          const imageData = ctx.getImageData(0, 0, img.width, img.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "dontInvert",
          });
          if (code) {
            setResult(code.data);
            stopCamera();
          } else {
            toast.error('មិនអាចស្វែងរក QR ក្នុងរូបភាពនេះ (No QR code found in image)');
          }
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const copyResult = () => {
    if (result) {
      navigator.clipboard.writeText(result);
      toast.success('បានចម្លង! (Copied)');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6">
      <div className="bg-[#0c0c0c] border border-neutral-800 rounded-3xl w-full max-w-md overflow-hidden flex flex-col shadow-[0_0_50px_-12px_rgba(34,211,238,0.15)] relative animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-neutral-800/80 shrink-0 bg-[#0c0c0c] relative z-10">
          <h2 className="text-white font-bold text-lg flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20 shadow-inner">
              <Camera className="w-5 h-5 text-cyan-400" />
            </div>
            ម៉ាស៊ីនស្កេន (Scanner)
          </h2>
          <button onClick={onClose} className="p-2 sm:p-3 bg-neutral-900 rounded-xl hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors shrink-0 shadow-sm border border-neutral-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 flex-1 flex flex-col items-center bg-[#0c0c0c]">
          {!result ? (
            <div className="w-full flex md:flex-col flex-col gap-4">
              <div className="relative w-full aspect-square bg-[#141414] rounded-2xl overflow-hidden border border-neutral-800/80 flex items-center justify-center shadow-inner">
                <video ref={videoRef} className="w-full h-full object-cover" playsInline />
                <canvas ref={canvasRef} className="hidden" />
                
                {isScanning && hasCamera && (
                  <div className="absolute inset-0 pointer-events-none">
                     <div className="absolute top-0 left-0 w-full h-0.5 bg-cyan-500 shadow-[0_0_20px_rgba(34,211,238,1)] animate-scan" />
                     <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 border-2 border-cyan-500/50 rounded-3xl" />
                     {/* Corner marks */}
                     <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56">
                       <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-cyan-400 rounded-tl-2xl"></div>
                       <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-cyan-400 rounded-tr-2xl"></div>
                       <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-cyan-400 rounded-bl-2xl"></div>
                       <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-cyan-400 rounded-br-2xl"></div>
                     </div>
                  </div>
                )}
                
                {!hasCamera && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-500 p-6 text-center bg-[#141414]">
                    <div className="w-16 h-16 rounded-2xl bg-neutral-900 flex items-center justify-center mb-4 border border-neutral-800">
                      <Camera className="w-8 h-8 opacity-50" />
                    </div>
                    {cameraError ? (
                      <span className="text-sm font-medium">មិនមានកាមេរ៉ា សូមផ្ទុករូបភាព<br/><span className="text-xs opacity-70">(Camera unavailable, scan from image)</span></span>
                    ) : (
                      <span className="text-sm font-medium">កំពុងភ្ជាប់កាមេរ៉ា...<br/><span className="text-xs opacity-70">(Connecting camera...)</span></span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-2">
                 <button onClick={startCamera} className="flex-1 bg-[#141414] hover:bg-[#1a1a1a] border border-neutral-800/80 hover:border-cyan-500/30 text-white font-bold text-xs sm:text-sm py-4 rounded-2xl transition-all duration-300 flex items-center justify-center gap-2 hover:shadow-[0_0_20px_-5px_rgba(34,211,238,0.15)] group">
                  <RefreshCcw className="w-4 h-4 text-cyan-500 group-hover:rotate-180 transition-transform duration-500" /> បើកកាមេរ៉ា (Restart)
                 </button>
                 <label className="flex-1 bg-[#141414] hover:bg-[#1a1a1a] border border-neutral-800/80 hover:border-cyan-500/30 text-white font-bold text-xs sm:text-sm py-4 rounded-2xl transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 hover:shadow-[0_0_20px_-5px_rgba(34,211,238,0.15)] group">
                  <Upload className="w-4 h-4 text-cyan-500 group-hover:-translate-y-1 transition-transform duration-300" /> ផ្ទុករូបភាព (Upload)
                  <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                 </label>
              </div>
            </div>
          ) : (
             <div className="w-full flex md:flex-col flex-col gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="p-5 bg-green-500/10 border border-green-500/20 rounded-2xl flex items-start gap-4 shadow-inner relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 blur-[40px]"></div>
                  <div className="bg-green-500/20 p-3 rounded-xl text-green-400 shrink-0 border border-green-500/30 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div className="relative z-10 flex-1 min-w-0">
                    <h3 className="text-green-400 font-bold mb-1.5 text-sm">ស្កេនជោគជ័យ (Scan Success)</h3>
                    <p className="text-sm text-slate-200 break-all font-mono bg-black/40 p-3 rounded-xl border border-green-500/10">{result}</p>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <button onClick={copyResult} className="flex-1 bg-[#141414] hover:bg-[#1a1a1a] border border-neutral-800/80 hover:border-neutral-700 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all duration-300 shadow-sm group text-xs sm:text-sm">
                    <Copy className="w-4 h-4 text-neutral-400 group-hover:text-white transition-colors" /> ចម្លង (Copy)
                  </button>
                  {onResult ? (
                    <button onClick={() => { onResult(result); onClose(); }} className="flex-1 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all duration-300 shadow-lg shadow-cyan-500/20 text-xs sm:text-sm">
                      <LinkIcon className="w-4 h-4" /> ប្រើប្រាស់ (Use)
                    </button>
                  ) : result.startsWith('http') ? (
                    <a href={result} target="_blank" rel="noopener noreferrer" className="flex-1 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all duration-300 shadow-lg shadow-cyan-500/20 text-xs sm:text-sm">
                      <LinkIcon className="w-4 h-4" /> បើក (Open Link)
                    </a>
                  ) : null}
                </div>
                
                <button onClick={() => { setResult(null); startCamera(); }} className="w-full bg-[#141414] border border-neutral-800/50 hover:bg-[#1a1a1a] text-neutral-400 hover:text-white py-4 rounded-2xl font-bold mt-2 transition-all duration-300 flex justify-center items-center gap-2 shadow-sm text-xs sm:text-sm">
                  <RefreshCcw className="w-4 h-4" /> ស្កេនម្ដងទៀត (Scan Again)
                </button>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
