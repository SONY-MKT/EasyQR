import React, { useState, useEffect } from 'react';
import { X, Clock, Palette, Trash2, CheckCircle2, ChevronRight, Download, QrCode } from 'lucide-react';
import { getHistory, getPresets, clearHistory, deletePreset, HistoryItem, PresetItem } from '../lib/storage';
import toast from 'react-hot-toast';
import { cn } from '../lib/utils';
import QRCode from 'qrcode';

interface LibraryModalProps {
  onClose: () => void;
  onApplyPreset: (options: any, logo?: string) => void;
  onApplyHistory: (data: string, type: string, options: any, logo?: string) => void;
}

export default function LibraryModal({ onClose, onApplyPreset, onApplyHistory }: LibraryModalProps) {
  const [tab, setTab] = useState<'history' | 'presets'>('history');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [presets, setPresets] = useState<PresetItem[]>([]);
  const [confirmingClear, setConfirmingClear] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const h = await getHistory();
    const p = await getPresets();
    setHistory(h);
    setPresets(p);
  };

  const handleClearHistory = async () => {
    if (!confirmingClear) {
      setConfirmingClear(true);
      setTimeout(() => setConfirmingClear(false), 3000);
      return;
    }
    await clearHistory();
    setHistory([]);
    setConfirmingClear(false);
    toast.success('បានលុបប្រវត្តិ (History cleared)');
  };

  const handleDeletePreset = async (id: string) => {
    await deletePreset(id);
    setPresets(presets.filter(p => p.id !== id));
    toast.success('បានលុបរចនា (Preset deleted)');
  };

  const renderHistory = () => {
    if (history.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-20 text-neutral-500">
          <Clock className="w-12 h-12 mb-4 opacity-20" />
          <p className="text-sm font-medium">មិនមានប្រវត្តិទេ (No history found)</p>
        </div>
      );
    }
    return (
      <div className="space-y-3 p-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
        {history.map((item) => (
          <div key={item.id} className="flex items-center justify-between p-4 bg-[#141414] border border-neutral-800/80 rounded-2xl hover:border-cyan-500/30 hover:shadow-[0_0_20px_-5px_rgba(34,211,238,0.2)] transition-all cursor-pointer group" onClick={() => {
            onApplyHistory(item.data, item.type, item.qrOptions, item.appLogo);
            onClose();
            toast.success('បានផ្ទុក (Loaded from history)');
          }}>
            <div className="flex items-center gap-4 overflow-hidden">
               {item.previewUrl ? (
                 <img src={item.previewUrl} alt="" className="w-12 h-12 rounded-xl object-cover bg-white shrink-0 shadow-md p-1" />
               ) : (
                 <div className="w-12 h-12 rounded-xl bg-neutral-800/50 border border-neutral-800 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-neutral-400 group-hover:text-cyan-400 transition-colors" />
                 </div>
               )}
               <div className="flex-1 min-w-0 flex flex-col justify-center">
                 <h4 className="text-sm font-bold text-slate-200 truncate">{item.data || 'Empty Data'}</h4>
                 <div className="flex items-center gap-2 mt-1">
                   <span className="text-[10px] font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-md uppercase">{item.type}</span>
                   <span className="text-[10px] text-neutral-500">{new Date(item.timestamp).toLocaleString()}</span>
                 </div>
               </div>
            </div>
            <div className="pl-4 pr-1 text-neutral-600 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all">
               <ChevronRight className="w-5 h-5" />
            </div>
          </div>
        ))}
        <button onClick={handleClearHistory} className="w-full mt-6 py-4 bg-red-500/5 hover:bg-red-500/10 text-red-500 text-sm font-bold rounded-2xl transition-colors flex items-center justify-center gap-2 border border-red-500/20">
           <Trash2 className="w-4 h-4" /> {confirmingClear ? 'តើអ្នកប្រាកដទេ? (Click again to confirm)' : 'លុបប្រវត្តិទាំងអស់ (Clear All)'}
        </button>
      </div>
    );
  };

  const renderPresets = () => {
    if (presets.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-20 text-neutral-500">
          <Palette className="w-12 h-12 mb-4 opacity-20" />
          <p className="text-sm font-medium">មិនមានការរចនាទេ (No presets found)</p>
        </div>
      );
    }
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
        {presets.map((item) => (
          <div key={item.id} className="bg-[#141414] border border-neutral-800/80 rounded-2xl overflow-hidden group hover:border-cyan-500/30 hover:shadow-[0_0_20px_-5px_rgba(34,211,238,0.2)] transition-all flex flex-col relative duration-300">
            <div className="flex p-4 items-center gap-4">
              {item.previewUrl ? (
                <img src={item.previewUrl} alt="" className="w-14 h-14 rounded-xl object-cover bg-white shrink-0 shadow-md p-1" />
              ) : (
                <div 
                  className="w-14 h-14 rounded-xl border border-neutral-800 flex items-center justify-center shrink-0 relative overflow-hidden shadow-inner"
                  style={{ backgroundColor: item.qrOptions?.backgroundColor || '#0c0c0c' }}
                >
                   <QrCode className="w-8 h-8" style={{ color: item.qrOptions?.dotsColor || '#ffffff' }} />
                   {item.appLogo && (
                     <div className="absolute inset-0 m-auto w-4 h-4 bg-white rounded-[4px] p-0.5 flex items-center justify-center">
                        <img src={item.appLogo} alt="" className="w-full h-full object-contain rounded-sm" />
                     </div>
                   )}
                </div>
              )}
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                 <h4 className="text-sm font-bold text-slate-200 truncate">{item.name}</h4>
                 <p className="text-[10px] text-neutral-500 uppercase mt-1">{new Date(item.timestamp).toLocaleDateString()}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 border-t border-neutral-800/50 mt-auto">
              <button 
                className="flex items-center justify-center gap-2 py-3 text-xs font-bold text-cyan-400 hover:bg-cyan-500/10 transition-colors"
                onClick={() => {
                  onApplyPreset(item.qrOptions, item.appLogo);
                  onClose();
                  toast.success('បានប្រើប្រាស់ការរចនា (Preset applied)');
                }}
              >
                <CheckCircle2 className="w-4 h-4" /> ប្រើប្រាស់ (Apply)
              </button>
              <button 
                className="flex items-center justify-center gap-2 py-3 text-xs font-bold text-red-500/70 hover:bg-red-500/10 hover:text-red-500 transition-colors border-l border-neutral-800/50"
                onClick={(e) => { e.stopPropagation(); handleDeletePreset(item.id); }}
              >
                <Trash2 className="w-4 h-4" /> លុប (Delete)
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6">
      <div className="bg-[#0c0c0c] border border-neutral-800 rounded-3xl w-full max-w-2xl overflow-hidden flex flex-col shadow-[0_0_50px_-12px_rgba(34,211,238,0.15)] relative max-h-[85vh] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-neutral-800/80 shrink-0 bg-[#0c0c0c] relative z-10">
          <div className="flex gap-1 sm:gap-4 p-1 bg-neutral-900/50 rounded-xl p-1.5 border border-neutral-800/50">
            <button 
              onClick={() => setTab('history')} 
              className={cn("text-xs sm:text-sm font-bold px-4 py-2 sm:px-6 sm:py-2.5 rounded-lg transition-all flex items-center gap-2", tab === 'history' ? "bg-[#141414] text-cyan-400 shadow-sm border border-neutral-800" : "text-neutral-500 hover:text-slate-300 border border-transparent")}
            >
              <Clock className="w-4 h-4" /> ប្រវត្តិ (History)
            </button>
            <button 
              onClick={() => setTab('presets')} 
              className={cn("text-xs sm:text-sm font-bold px-4 py-2 sm:px-6 sm:py-2.5 rounded-lg transition-all flex items-center gap-2", tab === 'presets' ? "bg-[#141414] text-cyan-400 shadow-sm border border-neutral-800" : "text-neutral-500 hover:text-slate-300 border border-transparent")}
            >
              <Palette className="w-4 h-4" /> ការរចនា (Presets)
            </button>
          </div>
          <button onClick={onClose} className="p-2 sm:p-3 bg-neutral-900 rounded-xl hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors ml-4 shrink-0 shadow-sm border border-neutral-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#0c0c0c]">
          {tab === 'history' ? renderHistory() : renderPresets()}
        </div>
      </div>
    </div>
  );
}
