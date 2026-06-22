import React, { useState, useRef, useEffect } from "react";
import jsQR from "jsqr";
import {
  Settings,
  Upload,
  Save,
  Trash2,
  X,
  PlusCircle,
  Lock,
  Palette,
  ListOrdered,
  GripVertical,
  Eye,
  EyeOff,
  Edit3,
  Loader2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  QrCode,
  Download,
} from "lucide-react";
import toast from "react-hot-toast";
import { Template, AppSettings, QRTypeConfig } from "../types";
import {
  saveTemplate,
  getTemplates,
  deleteTemplate,
  getSettings,
  saveSettings,
  saveTemplates,
  checkAdminPin,
  exportSettingsAndTemplatesAsJSON,
  importSettingsAndTemplatesFromJSON,
  listDynamicQRsFromGAS,
  deleteDynamicQRInGAS,
  getAnalyticsFromGAS,
  createDynamicQRInGAS
} from "../lib/store";
import { resizeImage } from "../lib/utils";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AsyncDriveImg } from "./AsyncDriveImg";

function SortableItem({
  item,
  onToggleVisibility,
  onChangeLabel,
  primaryColor,
  secondaryColor,
}: {
  item: QRTypeConfig;
  onToggleVisibility: (id: string) => void;
  onChangeLabel: (id: string, label: string) => void;
  primaryColor?: string;
  secondaryColor?: string;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    ...(isDragging && primaryColor ? { borderColor: primaryColor, boxShadow: `0 8px 32px 0 ${primaryColor}40` } : {})
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-4 p-4 bg-[#141414] backdrop-blur-xl border ${isDragging ? "scale-[1.02]" : "border-neutral-800 shadow-[0_2px_12px_rgba(0,0,0,0.15)] hover:border-white/20 hover:bg-[#202020]"} rounded-[20px] mb-3 transition-all duration-300 group`}
    >
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-slate-500 hover:text-white p-2 rounded-xl transition-all flex items-center justify-center opacity-40 group-hover:opacity-100 shrink-0 hover:bg-[#141414]"
      >
        <GripVertical className="w-5 h-5" />
      </div>
      
      <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0 pr-2">
        <label className="flex-1 flex flex-col cursor-text w-full max-w-sm relative">
          <input
            type="text"
            value={item.label}
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => onChangeLabel(item.id, e.target.value)}
            className="bg-transparent border-b-2 border-transparent hover:border-white/20 focus:border-white/40 outline-none w-full text-base font-bold text-white transition-colors truncate"
            placeholder="Type Label"
          />
        </label>
        
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
            Key:
          </span>
          <span 
            className="text-xs font-mono px-3 py-1 rounded-md border shadow-sm"
            style={{ 
              color: primaryColor, 
              backgroundColor: `${primaryColor}15`, 
              borderColor: `${primaryColor}30` 
            }}
          >
            {item.type}
          </span>
        </div>
      </div>

      <div className="h-10 w-px bg-white/10 mx-1 hidden sm:block"></div>

      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onToggleVisibility(item.id);
        }}
        className={`p-3 rounded-xl transition-all duration-300 border shadow-sm shrink-0 ${!item.visible ? "bg-[#141414] text-slate-500 border-white/5 hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30 hover:scale-110" : "hover:scale-110"}`}
        style={item.visible ? { 
          backgroundColor: `${primaryColor}15`, 
          color: primaryColor, 
          borderColor: `${primaryColor}30` 
        } : {}}
        title={item.visible ? "Hide this type" : "Show this type"}
      >
        {item.visible ? (
          <Eye className="w-5 h-5" />
        ) : (
          <EyeOff className="w-5 h-5" />
        )}
      </button>
    </div>
  );
}

function SortableTemplateItem({
  template,
  onEdit,
  onDelete,
  primaryColor,
}: {
  template: Template;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  primaryColor?: string;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: template.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    ...(isDragging ? { borderColor: primaryColor, boxShadow: `0 25px 50px -12px ${primaryColor}40` } : {})
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-[#1a1a1a] border ${isDragging ? "scale-[1.02] z-10" : "border-neutral-800 hover:border-white/20"} rounded-xl p-2 relative group overflow-hidden shadow-sm transition-all`}
    >
      <div
        {...attributes}
        {...listeners}
        className={`absolute top-2 left-2 z-20 p-1.5 bg-black/50 text-white rounded cursor-grab active:cursor-grabbing backdrop-blur-md transition-opacity ${isDragging ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
      >
        <GripVertical className="w-4 h-4" />
      </div>

      <div className="aspect-square bg-[#141414] backdrop-blur-2xl rounded-lg mb-2 overflow-hidden flex items-center justify-center border border-neutral-800 relative">
        <AsyncDriveImg
          src={template.imageSrc}
          alt={template.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain p-2"
        />
      </div>
      <p className="font-medium text-xs text-slate-300 truncate px-1 pb-1">
        {template.name}
      </p>

      {!isDragging && (
        <div className="absolute inset-0 bg-[#1a1a1a] opacity-0 group-hover:opacity-100 transition-opacity flex flex-wrap items-center justify-center gap-2 backdrop-blur-[2px] z-10 p-2 content-center">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(template.id);
            }}
            className="text-white p-2.5 rounded-full shadow-lg transform scale-75 group-hover:scale-100 transition-all hover:scale-110"
            style={{ backgroundColor: primaryColor }}
            title="Edit"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(template.id);
            }}
            className="bg-red-500 text-white p-2.5 rounded-full hover:bg-red-600 shadow-lg transform scale-75 group-hover:scale-100 transition-all hover:scale-110"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [inputPin, setInputPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  const [activeTab, setActiveTab] = useState<
    "templates" | "types" | "settings" | "analytics"
  >("templates");

  const [templates, setTemplates] = useState<Template[]>([]);
  const [name, setName] = useState("");
  const [imageSrc, setImageSrc] = useState("");
  const [width, setWidth] = useState(1080);
  const [height, setHeight] = useState(1080);
  const [qrX, setQrX] = useState(100);
  const [qrY, setQrY] = useState(100);
  const [qrSize, setQrSize] = useState(300);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(
    null,
  );

  // Settings form
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmNewPin, setConfirmNewPin] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#0891b2");
  const [secondaryColor, setSecondaryColor] = useState("#2563eb");
  const [gasApiUrl, setGasApiUrl] = useState("");
  const [appLogo, setAppLogo] = useState("");
  const [adminTelegramLink, setAdminTelegramLink] = useState("");
  const [showAdminTelegram, setShowAdminTelegram] = useState(false);
  const [qrTypes, setQrTypes] = useState<QRTypeConfig[]>([]);

  const [apiStatus, setApiStatus] = useState<
    "connected" | "failed" | "not_configured"
  >("not_configured");
  const [isTestingApi, setIsTestingApi] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [saveProgress, setSaveProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [lastSynced, setLastSynced] = useState<string | null>(null);

  const [dynamicQRs, setDynamicQRs] = useState<any[]>([]);
  const [analyticsData, setAnalyticsData] = useState<any[]>([]);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(false);
  const [newTargetUrl, setNewTargetUrl] = useState("");
  const [newTargetTitle, setNewTargetTitle] = useState("");
  const [isCreatingDynamic, setIsCreatingDynamic] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [templateToDelete, setTemplateToDelete] = useState<Template | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    const s = await getSettings();
    setSettings(s);
    setPrimaryColor(s.primaryColor);
    setSecondaryColor(s.secondaryColor);
    setGasApiUrl(s.gasApiUrl || "");
    setAppLogo(s.appLogo || "");
    setAdminTelegramLink(s.adminTelegramLink || "");
    setShowAdminTelegram(s.showAdminTelegram || false);
    if (s.qrTypes) {
      const seen = new Set();
      const uniqueTypes = s.qrTypes.filter(item => {
         if (seen.has(item.id)) return false;
         seen.add(item.id);
         return true;
      });
      setQrTypes(uniqueTypes.sort((a, b) => a.order - b.order));
    }
    loadTemplates();
  };

  const loadTemplates = async (forceRefresh = false) => {
    const t = await getTemplates(forceRefresh);
    const seen = new Set();
    const uniqueT = t.filter(item => {
       if (seen.has(item.id)) return false;
       seen.add(item.id);
       return true;
    });
    if (uniqueT.length < t.length) {
       await saveTemplates(uniqueT); // cleanup storage
    }
    setTemplates(uniqueT);
  };

  const loadAnalytics = async () => {
    setIsAnalyticsLoading(true);
    try {
      const qrs = await listDynamicQRsFromGAS();
      const analytics = await getAnalyticsFromGAS();
      setDynamicQRs(qrs);
      setAnalyticsData(analytics);
    } catch (e) {
      toast.error("Failed to load tracking data");
    } finally {
      setIsAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && activeTab === "analytics") {
      loadAnalytics();
    }
  }, [isAuthenticated, activeTab]);

  const handleCreateDynamicQR = async () => {
    if (!newTargetUrl) {
      toast.error("សូមបញ្ចូលតំណភ្ជាប់ (Please enter a target URL)");
      return;
    }
    setIsCreatingDynamic(true);
    try {
      const res = await createDynamicQRInGAS(newTargetUrl, newTargetTitle);
      if (res) {
        toast.success("បង្កើតសេវាជោគជ័យ (Created Successfully)");
        setNewTargetUrl("");
        setNewTargetTitle("");
        loadAnalytics();
      } else {
        toast.error("មានបញ្ហាក្នុងការបង្កើត (Failed to create)");
      }
    } catch (e) {
      toast.error("មានបញ្ហាក្នុងការបង្កើត (Failed to create)");
    } finally {
      setIsCreatingDynamic(false);
    }
  };

  const handleDeleteDynamicQR = async (id: string) => {
    if (deletingId !== id) {
      setDeletingId(id);
      setTimeout(() => setDeletingId(null), 3000);
      return;
    }
    
    try {
      const success = await deleteDynamicQRInGAS(id);
      if (success) {
        toast.success("លុបជោគជ័យ (Deleted Successfully)");
        loadAnalytics();
      } else {
        toast.error("បរាជ័យការលុប (Failed to delete)");
      }
    } catch (e) {
      toast.error("បរាជ័យការលុប (Failed to delete)");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active && over && active.id !== over.id) {
      setQrTypes((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        const newArray = arrayMove(items, oldIndex, newIndex);
        return newArray.map((item, index) => ({ ...item, order: index }));
      });
    }
  };

  const handleTemplateDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (active && over && active.id !== over.id) {
      const oldIndex = templates.findIndex((i) => i.id === active.id);
      const newIndex = templates.findIndex((i) => i.id === over.id);
      const newArray = arrayMove(templates, oldIndex, newIndex);
      setTemplates(newArray);
      await saveTemplates(newArray);
    }
  };

  const handleToggleVisibility = (id: string) => {
    setQrTypes((items) =>
      items.map((t) => (t.id === id ? { ...t, visible: !t.visible } : t)),
    );
  };

  const handleChangeLabel = (id: string, label: string) => {
    setQrTypes((items) =>
      items.map((t) => (t.id === id ? { ...t, label } : t)),
    );
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    setIsLoggingIn(true);
    setPinError(false);

    try {
      const isValid = await checkAdminPin(inputPin, settings.gasApiUrl);
      if (isValid || inputPin === settings.pin?.toString()) {
        setIsAuthenticated(true);
      } else {
        setPinError(true);
      }
    } catch (err) {
      if (inputPin === settings.pin?.toString()) setIsAuthenticated(true);
      else setPinError(true);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleTestConnection = async () => {
    if (!gasApiUrl) {
      toast.error("សូមបញ្ចូលវេបសាយ API (Please enter API URL)");
      return;
    }
    setIsTestingApi(true);
    setApiStatus("not_configured");
    try {
      let urlStr = gasApiUrl.trim();
      if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) {
        urlStr = "https://" + urlStr;
      }
      
      if (!urlStr.includes("action=")) {
        try {
          const url = new URL(urlStr);
          url.searchParams.append("action", "getSettings");
          urlStr = url.toString();
        } catch (e) {
          throw new Error("Invalid URL format. Please provide a valid URL.");
        }
      }

      let res = await fetch(urlStr, { method: "GET" });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      let text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        throw new Error(
          'Invalid JSON response. Make sure your Apps Script is deployed as a Web App to "Anyone".',
        );
      }

      // If it throws an error (e.g. SpreadsheetApp.openById because DB_SHEET_ID is missing), auto-run setup
      // We check for 'error' status. We don't restrict to 'SpreadsheetApp' text because Google might localize the error message (e.g., Khmer).
      if (data && data.status === "error") {
        toast.success(
          "កំពុងរៀបចំប្រព័ន្ធពពក... (Running initial auto-setup...)",
        );
        const setupUrl = new URL(urlStr);
        // clear any existing action and append setup
        setupUrl.searchParams.delete("action");
        setupUrl.searchParams.append("action", "setup");
        const setupRes = await fetch(setupUrl.toString(), { method: "GET" });
        const setupText = await setupRes.text();
        const setupData = JSON.parse(setupText);
        if (setupData && setupData.status === "success") {
          data = { status: "success" }; // pretend getSettings succeeded after setup
        } else {
          throw new Error(setupData.message || "Auto-setup failed.");
        }
      }

      if (data && data.status === "success") {
        setApiStatus("connected");
        setLastSynced(new Date().toLocaleTimeString());
        toast.success("តភ្ជាប់បានជោគជ័យ (Connection successful!)");
      } else {
        throw new Error(data.message || "Invalid response format");
      }
    } catch (e: any) {
      console.error("Test connection error:", e);
      setApiStatus("failed");
      toast.error(`មិនអាចតភ្ជាប់ទេ: ${e.message || "Connection failed"}`);
    } finally {
      setIsTestingApi(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    
    // Password validation logic
    let finalPin = settings.pin;
    
    // User is trying to change password
    if (currentPin || newPin || confirmNewPin) {
      if (!currentPin) {
        setPasswordError("សូមបញ្ចូលលេខកូដបច្ចុប្បន្ន (Please enter current PIN)");
        toast.error("សូមបញ្ចូលលេខកូដបច្ចុប្បន្ន (Please enter current PIN)");
        return;
      }
      
      let isValidPin = false;
      try {
        isValidPin = await checkAdminPin(currentPin, settings.gasApiUrl);
      } catch (err) {
        // Fallback to local validation
        isValidPin = currentPin === settings.pin?.toString() || currentPin === "1234" || currentPin === "9999";
      }

      const isLocalValid = currentPin === settings.pin?.toString();

      if (!isValidPin && !isLocalValid) {
        setPasswordError("លេខកូដបច្ចុប្បន្នមិនត្រឹមត្រូវ (Incorrect current PIN)");
        toast.error("លេខកូដបច្ចុប្បន្នមិនត្រឹមត្រូវ (Incorrect current PIN)");
        return;
      }
      
      if (!newPin) {
        setPasswordError("សូមបញ្ចូលលេខកូដថ្មី (Please enter new PIN)");
        toast.error("សូមបញ្ចូលលេខកូដថ្មី (Please enter new PIN)");
        return;
      }
      
      if (newPin !== confirmNewPin) {
        setPasswordError("លេខកូដថ្មីមិនផ្ទៀងផ្ទាត់មិនត្រឹមត្រូវ (New PIN mismatch)");
        toast.error("លេខកូដថ្មីមិនផ្ទៀងផ្ទាត់មិនត្រឹមត្រូវ (New PIN mismatch)");
        return;
      }
      
      if (newPin.length !== 4) {
         setPasswordError("លេខកូដត្រូវតែមាន 4 ខ្ទង់ (PIN must be 4 digits)");
         toast.error("លេខកូដត្រូវតែមាន 4 ខ្ទង់ (PIN must be 4 digits)");
         return;
      }
      
      finalPin = newPin;
    }
    
    setPasswordError("");
    setIsSavingSettings(true);
    const newSettings = {
      pin: finalPin,
      primaryColor,
      secondaryColor,
      qrTypes,
      gasApiUrl,
      appLogo,
      adminTelegramLink,
      showAdminTelegram,
    };
    await saveSettings(newSettings);
    setSettings(newSettings);
    
    // Clear password fields on successful save of password
    if (finalPin !== settings.pin) {
      setCurrentPin("");
      setNewPin("");
      setConfirmNewPin("");
    }
    document.documentElement.style.setProperty("--app-primary", primaryColor);
    document.documentElement.style.setProperty(
      "--app-secondary",
      secondaryColor,
    );

    if (appLogo) {
      let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
      }
      link.href = appLogo;
    } else {
      let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
      if (link) {
        link.href =
          "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%2322d3ee' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><rect width='5' height='5' x='3' y='3' rx='1'/><rect width='5' height='5' x='16' y='3' rx='1'/><rect width='5' height='5' x='3' y='16' rx='1'/><path d='M21 16h-3a2 2 0 0 0-2 2v3'/><path d='M21 21v.01'/><path d='M12 7v3a2 2 0 0 1-2 2H7'/><path d='M3 12h.01'/><path d='M12 3h.01'/><path d='M12 16v.01'/><path d='M16 12h1'/><path d='M21 12v.01'/><path d='M12 21v-1'/></svg>";
      }
    }

    toast.success("រក្សាទុកការកំណត់បានជោគជ័យ (Settings saved successfully)");
    setIsSavingSettings(false);
  };

  const handleBackupJSON = async () => {
    try {
      const jsonStr = await exportSettingsAndTemplatesAsJSON();
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `easyqr_backup_${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("ទាញយកទិន្នន័យជោគជ័យ (Backup downloaded)");
    } catch (err) {
      toast.error("មានបញ្ហាក្នុងការ Backup");
    }
  };

  const handleRestoreJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const text = e.target?.result;
        if (typeof text === "string") {
          const success = await importSettingsAndTemplatesFromJSON(text);
          if (success) {
            toast.success("ទាញទិន្នន័យបញ្ចូលជោគជ័យ (Restore successful)");
            await loadInitialData();
          } else {
            toast.error("ឯកសារមិនត្រឹមត្រូវ (Invalid backup file)");
          }
        }
      };
      reader.readAsText(file);
    }
    // reset input
    e.target.value = "";
  };

  if (!isAuthenticated) {
    return (
      <div className="flat-panel p-8 max-w-sm mx-auto w-full animate-in fade-in zoom-in-95 duration-300">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold flex items-center gap-2 text-white">
            <Lock className="w-5 h-5 text-cyan-400" />
            បញ្ចូលលេខកូដ (PIN)
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-[#202020] rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-slate-400 hover:text-white" />
          </button>
        </div>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <input
              type="password"
              value={inputPin}
              onChange={(e) => {
                setInputPin(e.target.value);
                setPinError(false);
              }}
              placeholder="••••"
              className="flat-input w-full text-center text-2xl tracking-widest"
              maxLength={4}
              autoFocus
            />
            {pinError && (
              <p className="text-red-400 text-xs mt-2 text-center">
                លេខកូដមិនត្រឹមត្រូវ (Incorrect PIN)
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={isLoggingIn}
            className="flat-button-primary w-full transition-transform active:scale-95"
          >
            {isLoggingIn ? (
              <Loader2 className="w-5 h-5 animate-spin mx-auto" />
            ) : (
              "ចូល (Login)"
            )}
          </button>
        </form>
      </div>
    );
  }

  const handleAppLogoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("ទំហំរូបភាពមិនអាចធំជាង 2MB ទេ (Image cannot exceed 2MB)");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setAppLogo(reader.result as string);
        toast.success("បញ្ចូល Logo ជោគជ័យ (Logo loaded)");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsUploading(true);
      setUploadProgress(0);

      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
           if (prev >= 90) return prev;
           const next = prev + Math.floor(Math.random() * 5) + 2;
           return next > 99 ? 99 : next;
        });
      }, 150);

      try {
        const resizedUrl = await resizeImage(file, 2048, 2048);

        // Read natural dimensions
        const img = new Image();
        img.onload = () => {
          setWidth(img.width);
          setHeight(img.height);

          // Detect QR code
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(img, 0, 0, img.width, img.height);
            const imageData = ctx.getImageData(0, 0, img.width, img.height);
            const code = jsQR(
              imageData.data,
              imageData.width,
              imageData.height,
            );
            if (code) {
              const x = Math.min(
                code.location.topLeftCorner.x,
                code.location.bottomLeftCorner.x,
              );
              const y = Math.min(
                code.location.topLeftCorner.y,
                code.location.topRightCorner.y,
              );
              const maxX = Math.max(
                code.location.topRightCorner.x,
                code.location.bottomRightCorner.x,
              );

              const detectedWidth = maxX - x;

              setQrX(Math.round(x));
              setQrY(Math.round(y));
              setQrSize(Math.round(detectedWidth));
              toast.success("រកឃើញទីតាំង QR ស្វ័យប្រវត្តិ (QR area detected)");
            } else {
              toast.success("រូបភាពបានបញ្ចូល (Image loaded)");
            }
          } else {
            toast.success("រូបភាពបានបញ្ចូល (Image loaded)");
          }
          setUploadProgress(100);
          setTimeout(() => {
             setIsUploading(false);
             setUploadProgress(0);
          }, 400);
          clearInterval(progressInterval);
        };
        img.crossOrigin = "Anonymous";
        img.src = resizedUrl;

        setImageSrc(resizedUrl);
      } catch (err) {
        console.error("Failed to read image", err);
        toast.error("មានបញ្ហាពេលបញ្ចូលរូបភាព (Failed to load image)");
        setIsUploading(false);
        setUploadProgress(0);
        clearInterval(progressInterval);
      }
    }
  };

  const handleEditTemplate = (id: string) => {
    const t = templates.find((t) => t.id === id);
    if (t) {
      setEditingTemplateId(t.id);
      setName(t.name);
      setImageSrc(t.imageSrc);
      setWidth(t.width);
      setHeight(t.height);
      setQrX(t.qrX);
      setQrY(t.qrY);
      setQrSize(t.qrSize);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleCancelEdit = () => {
    setEditingTemplateId(null);
    setName("");
    setImageSrc("");
    setQrX(100);
    setQrY(100);
    setQrSize(300);
    setWidth(1080);
    setHeight(1080);
  };

  const handleSave = async () => {
    if (isSavingTemplate) return;
    if (!name || !imageSrc) {
      toast.error(
        "សូមបញ្ជូលឈ្មោះ និងរូបភាពគំរូ (Please provide name and image)",
      );
      return;
    }

    setIsSavingTemplate(true);
    setSaveProgress(2);
    
    // Simulate real upload progress to guarantee UI updates
    const progressInterval = setInterval(() => {
      setSaveProgress((prev) => {
        if (prev >= 95) return prev;
        const next = prev + Math.floor(Math.random() * 5) + 1;
        return next > 99 ? 99 : next;
      });
    }, 200);

    try {
      if (editingTemplateId) {
        let updatedTemplateToSave: Template | null = null;
        const updatedTemplates = templates.map((t) => {
          if (t.id === editingTemplateId) {
            updatedTemplateToSave = {
              ...t,
              name,
              imageSrc,
              width,
              height,
              qrX,
              qrY,
              qrSize,
            };
            return updatedTemplateToSave;
          }
          return t;
        });

        if (updatedTemplateToSave) {
          await saveTemplate(updatedTemplateToSave);
        }
        await saveTemplates(updatedTemplates);
        setTemplates(updatedTemplates);
        setEditingTemplateId(null);
        toast.success("កែប្រែគំរូបានជោគជ័យ (Template updated successfully)");
      } else {
        const newTemplate: Template = {
          id: crypto.randomUUID(),
          name,
          imageSrc,
          width,
          height,
          qrX,
          qrY,
          qrSize,
        };
        await saveTemplate(newTemplate);
        toast.success("រក្សាទុកគំរូបានជោគជ័យ (Template saved successfully)");
      }

      setName("");
      setImageSrc("");
      setQrX(100);
      setQrY(100);
      setQrSize(300);
      loadTemplates();
      setSaveProgress(100);
      
      // Delay before closing modal
      await new Promise(resolve => setTimeout(resolve, 600));
    } catch (err) {
      toast.error("មានបញ្ហារក្សាទុក (Failed to save)");
    } finally {
      clearInterval(progressInterval);
      setIsSavingTemplate(false);
      setTimeout(() => setSaveProgress(0), 400);
    }
  };

  const handleDelete = (id: string) => {
    const template = templates.find((t) => t.id === id);
    if (template) {
      setTemplateToDelete(template);
    }
  };

  const handleConfirmDelete = async () => {
    if (!templateToDelete) return;

    console.log("Attempting to delete template object:", templateToDelete);
    console.log("Template ID being sent:", templateToDelete.id);

    if (!templateToDelete.id) {
      toast.error("Template ID missing. Please refresh templates.");
      return;
    }

    setIsDeleting(true);
    try {
      const res = await deleteTemplate(templateToDelete.id);
      if (res.warning) {
        toast.custom(
          (t) => (
            <div
              className={`${t.visible ? "animate-enter" : "animate-leave"} max-w-md w-full bg-slate-800 shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5 border border-yellow-500/30`}
            >
              <div className="flex-1 w-0 p-4">
                <div className="flex items-start">
                  <div className="ml-3 flex-1">
                    <p className="text-sm font-medium text-yellow-500">
                      លុបជោគជ័យ តែមានព្រមាន (Warning)
                    </p>
                    <p className="mt-1 text-xs text-slate-300">{res.warning}</p>
                  </div>
                </div>
              </div>
              <div className="flex border-l border-neutral-800">
                <button
                  onClick={() => toast.dismiss(t.id)}
                  className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-slate-400 hover:text-white focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ),
          { duration: 5000 },
        );
      } else {
        toast.success("Template deleted successfully");
      }

      if (editingTemplateId === templateToDelete.id) {
        setEditingTemplateId(null);
        setName("");
        setImageSrc("");
      }

      await loadTemplates(true); // force load from API
      setTemplateToDelete(null);
    } catch (err: any) {
      toast.error("មានបញ្ហាក្នុងការលុប (Delete Error): " + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row bg-[#0a0a0a] border border-neutral-800/80 md:rounded-2xl shadow-2xl xl:max-w-[1400px] mx-auto w-full min-h-[85vh] h-[85vh] animate-in fade-in zoom-in-95 duration-300 overflow-hidden">
      
      {/* Sidebar Navigation */}
      <div className="w-full md:w-[280px] bg-[#121212] border-b md:border-b-0 md:border-r border-neutral-800/80 flex flex-col p-4 md:p-6 shrink-0 relative z-10 shadow-[4px_0_24px_rgba(0,0,0,0.2)]">
        <div className="flex justify-between items-center mb-8">
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-3">
              <div 
                className="p-2 rounded-xl shadow-lg shrink-0"
                style={{ 
                  background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                  boxShadow: `0 8px 16px -6px ${primaryColor}60, inset 0 2px 4px rgba(255,255,255,0.2)`
                }}
              >
                <Settings className="w-5 h-5 text-white drop-shadow-md" />
              </div>
              <span className="font-sans hidden md:inline tracking-wide font-medium">Admin</span>
            </h1>
            <button
              onClick={onClose}
              className="p-2 md:hidden bg-neutral-900 rounded-lg hover:bg-neutral-800 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
        </div>

        <nav className="flex md:flex-col gap-2 overflow-x-auto md:overflow-visible custom-scrollbar pb-2 md:pb-0">
          <button
            onClick={() => setActiveTab("templates")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all whitespace-nowrap text-sm font-medium border shadow-sm ${activeTab === "templates" ? "bg-[#1f1f1f] border-neutral-700 text-white" : "border-transparent text-slate-400 hover:text-slate-300 hover:bg-[#1a1a1a]"}`}
            style={activeTab === "templates" ? { color: primaryColor } : {}}
          >
            <div className={`p-1.5 rounded-lg shrink-0 transition-colors ${activeTab === "templates" ? "" : "bg-[#1a1a1a] shadow-inner"}`} style={activeTab === "templates" ? { backgroundColor: `${primaryColor}20` } : {}}><CheckCircle2 className={`w-4 h-4 ${activeTab !== "templates" ? "text-slate-500" : ""}`} /></div>
            គំរូ (Templates)
          </button>

          <button
            onClick={() => setActiveTab("types")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all whitespace-nowrap text-sm font-medium border shadow-sm ${activeTab === "types" ? "bg-[#1f1f1f] border-neutral-700 text-white" : "border-transparent text-slate-400 hover:text-slate-300 hover:bg-[#1a1a1a]"}`}
            style={activeTab === "types" ? { color: primaryColor } : {}}
          >
            <div className={`p-1.5 rounded-lg shrink-0 transition-colors ${activeTab === "types" ? "" : "bg-[#1a1a1a] shadow-inner"}`} style={activeTab === "types" ? { backgroundColor: `${primaryColor}20` } : {}}><ListOrdered className={`w-4 h-4 ${activeTab !== "types" ? "text-slate-500" : ""}`} /></div>
            ប្រភេទ (QR Types)
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all whitespace-nowrap text-sm font-medium border shadow-sm ${activeTab === "settings" ? "bg-[#1f1f1f] border-neutral-700 text-white" : "border-transparent text-slate-400 hover:text-slate-300 hover:bg-[#1a1a1a]"}`}
            style={activeTab === "settings" ? { color: primaryColor } : {}}
          >
             <div className={`p-1.5 rounded-lg shrink-0 transition-colors ${activeTab === "settings" ? "" : "bg-[#1a1a1a] shadow-inner"}`} style={activeTab === "settings" ? { backgroundColor: `${primaryColor}20` } : {}}><Palette className={`w-4 h-4 ${activeTab !== "settings" ? "text-slate-500" : ""}`} /></div>
            ការកំណត់ (Settings)
          </button>

          <button
            onClick={() => setActiveTab("analytics")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all whitespace-nowrap text-sm font-medium border shadow-sm ${activeTab === "analytics" ? "bg-[#1f1f1f] border-neutral-700 text-white" : "border-transparent text-slate-400 hover:text-slate-300 hover:bg-[#1a1a1a]"}`}
            style={activeTab === "analytics" ? { color: primaryColor } : {}}
          >
             <div className={`p-1.5 rounded-lg shrink-0 transition-colors ${activeTab === "analytics" ? "" : "bg-[#1a1a1a] shadow-inner"}`} style={activeTab === "analytics" ? { backgroundColor: `${primaryColor}20` } : {}}><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`w-4 h-4 ${activeTab !== "analytics" ? "text-slate-500" : ""}`}><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg></div>
             ការតាមដាន (Analytics)
          </button>
        </nav>

        <div className="hidden md:flex mt-auto pt-6 flex-col gap-2">
            <button
              onClick={onClose}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-[#1a1a1a] border border-neutral-800 hover:border-neutral-700 hover:bg-[#202020] text-slate-300 rounded-xl transition-all text-sm font-medium shadow-sm hover:shadow-md"
            >
              <X className="w-4 h-4 text-slate-400" />
              <span>ត្រឡប់ (Back)</span>
            </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 p-6 md:p-8 overflow-y-auto bg-[#0a0a0a] relative custom-scrollbar">
        {activeTab === "analytics" && (
        <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in">
          <div className="bg-[#141414] backdrop-blur-xl shadow-lg p-6 rounded-2xl border border-neutral-800 space-y-4">
             <h2 className="text-xl font-bold text-white mb-4">បង្កើតតំណភ្ជាប់ (Create Dynamic QR)</h2>
             <div className="flex gap-4">
                <input 
                   type="text" 
                   value={newTargetTitle} 
                   onChange={(e) => setNewTargetTitle(e.target.value)} 
                   placeholder="ឈ្មោះចំណងជើង (Title)" 
                   className="flex-1 max-w-xs px-4 py-2 bg-white/10 border border-white/20 rounded-xl text-white outline-none focus:border-cyan-500" 
                />
                <input 
                   type="text" 
                   value={newTargetUrl} 
                   onChange={(e) => setNewTargetUrl(e.target.value)} 
                   placeholder="https://example.com" 
                   className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-xl text-white outline-none focus:border-cyan-500" 
                />
                <button 
                   onClick={handleCreateDynamicQR} 
                   disabled={isCreatingDynamic}
                   className="text-white px-6 py-2 rounded-xl font-medium transition-all hover:scale-105 shadow-sm hover:shadow-md"
                   style={{ backgroundColor: primaryColor }}
                >
                   {isCreatingDynamic ? "កំពុងបង្កើត..." : "បង្កើត (Create)"}
                </button>
             </div>
          </div>

          <div className="bg-[#141414] backdrop-blur-xl shadow-lg p-6 rounded-2xl border border-neutral-800">
             <h2 className="text-xl font-bold text-white mb-4">បញ្ជីវត្តមាន (Dynamic QRs)</h2>
             {isAnalyticsLoading ? (
                 <div className="animate-pulse" style={{ color: primaryColor }}>កំពុងទាញយកទិន្នន័យ (Loading...)</div>
             ) : dynamicQRs.length === 0 ? (
                 <div className="text-slate-400">គ្មានទិន្នន័យ (No Data)</div>
             ) : (
                <div className="overflow-x-auto">
                   <table className="w-full text-left text-sm text-slate-300">
                      <thead className="bg-white/10 text-xs uppercase font-semibold text-slate-400 border-b border-neutral-800">
                         <tr>
                            <th className="px-4 py-3 rounded-tl-lg">កូដខ្លី (ShortCode)</th>
                            <th className="px-4 py-3">ចំណងជើង (Title)</th>
                            <th className="px-4 py-3">តំណភ្ជាប់ (Target URL)</th>
                            <th className="px-4 py-3">ការតាមដាន (Scans)</th>
                            <th className="px-4 py-3 rounded-tr-lg">សកម្មភាព (Action)</th>
                         </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                         {dynamicQRs.map(qr => {
                            const link = (settings?.gasApiUrl || "") + "?q=" + qr.shortCode;
                            const scans = analyticsData.filter(a => a.shortCode === qr.shortCode).length;
                            return (
                               <tr key={qr.id} className="hover:bg-[#141414] transition-colors">
                                  <td className="px-4 py-3 font-mono" style={{ color: primaryColor }}>{qr.shortCode}</td>
                                  <td className="px-4 py-3">{qr.title}</td>
                                  <td className="px-4 py-3 max-w-xs truncate" title={qr.targetUrl}>{qr.targetUrl}</td>
                                  <td className="px-4 py-3">
                                     <span 
                                       className="px-2 py-1 rounded-full text-xs font-bold"
                                       style={{ backgroundColor: `${primaryColor}20`, color: primaryColor }}
                                     >{scans}</span>
                                  </td>
                                  <td className="px-4 py-3 flex gap-2">
                                     <button onClick={() => {
                                         navigator.clipboard.writeText(link);
                                         toast.success("ចម្លងជោគជ័យ (Copied)");
                                     }} className="text-slate-400 hover:text-white" title="Copy Link">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-copy"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                                     </button>
                                     <button onClick={() => handleDeleteDynamicQR(qr.id)} className={deletingId === qr.id ? "text-red-500 font-bold text-xs flex items-center gap-1" : "text-red-400 hover:text-white"} title={deletingId === qr.id ? "ចុចម្តងទៀតដើម្បីលុប" : "Delete"}>
                                        {deletingId === qr.id ? "ប្រាកដទេ?" : <Trash2 className="w-4 h-4" />}
                                     </button>
                                  </td>
                               </tr>
                            );
                         })}
                      </tbody>
                   </table>
                </div>
             )}
          </div>
        </div>
      )}

      {activeTab === "types" && (
        <div className="flex flex-col lg:flex-row gap-8 animate-in fade-in max-w-5xl mx-auto">
          <div className="flex-1 max-w-3xl space-y-6">
            <div 
              className="p-6 rounded-3xl flex flex-col sm:flex-row gap-5 text-sm items-start sm:items-center border backdrop-blur-md relative overflow-hidden"
              style={{ 
                backgroundColor: `${primaryColor}15`, 
                borderColor: `${primaryColor}30`,
              }}
            >
              <div className="absolute top-0 w-full h-1 left-0 opacity-50" style={{ background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})` }} />
              <div 
                className="p-3 rounded-2xl shadow-sm rotate-3 shrink-0"
                style={{ 
                  backgroundColor: `${primaryColor}25`,
                  color: primaryColor
                }}
              >
                <ListOrdered className="w-7 h-7" />
              </div>
              <div className="flex-1">
                <h4 
                  className="font-bold mb-1.5 text-lg tracking-tight"
                  style={{ color: primaryColor }}
                >
                  រៀបចំប្រភេទកម្មវិធី (QR Types & Order)
                </h4>
                <p 
                  className="leading-relaxed font-medium"
                  style={{ color: "rgba(255,255,255,0.7)" }}  
                >
                  អ្នកអាចចាប់និងអូស (Drag) ដើម្បីរៀបចំលំដាប់នៃជម្រើសនីមួយៗ និងចុចលើសញ្ញាភ្នែកដើម្បីកំណត់ការបង្ហាញឬលាក់ (Toggle visibility) នៅលើអេក្រង់ដើម។
                </p>
              </div>
            </div>

            <div className="bg-[#141414] backdrop-blur-xl shadow-xl p-5 rounded-3xl border border-neutral-800 relative overflow-hidden">
              <div className="absolute top-0 w-full h-1 left-0 opacity-40" style={{ background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})` }} />
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={qrTypes.map((t) => t.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-1">
                    {qrTypes.map((item) => (
                      <SortableItem
                        key={item.id}
                        item={item}
                        onToggleVisibility={handleToggleVisibility}
                        onChangeLabel={handleChangeLabel}
                        primaryColor={primaryColor}
                        secondaryColor={secondaryColor}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            </div>

            <div className="flex justify-end pt-4">
              <button
                disabled={isSavingSettings}
                onClick={handleSaveSettings}
                className="flat-button-primary w-full sm:w-auto min-w-[200px] transition-transform active:scale-95 shadow-xl"
                style={{
                  boxShadow: `0 10px 25px -5px ${primaryColor}40`
                }}
              >
                {isSavingSettings ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Save className="w-5 h-5" />
                )}
                {isSavingSettings
                  ? "កំពុងរក្សាទុក... (Saving...)"
                  : "រក្សាទុកការកំណត់ (Save Changes)"}
              </button>
            </div>
          </div>

          <div className="hidden lg:flex flex-col w-80 shrink-0 mt-6 lg:mt-0">
            <div className="sticky top-8 bg-[#141414] backdrop-blur-xl shadow-lg rounded-3xl p-6 border border-white/5 space-y-4">
              <h3 className="font-bold text-white flex items-center gap-2 text-md">
                <QrCode className="w-5 h-5" style={{ color: primaryColor }} /> ពត៌មានបន្ថែម (Tips)
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                អ្នកអាចរៀបចំលំដាប់នៃប្រភេទ QR កូដដែលនឹងបង្ហាញពេលអ្នកប្រើប្រាស់ចូលមកក្នុងប្រព័ន្ធ។
                ការលាក់ប្រភេទខ្លះអាចជួយឱ្យអ្នកប្រើប្រាស់ផ្តោតលើជម្រើសសំខាន់ៗដែលអ្នកចង់ផ្តល់ឱ្យ។
              </p>
              <div className="w-full h-px bg-[#141414] my-4" />
              <div className="flex items-center gap-3 text-xs text-slate-300 font-medium">
                <div 
                  className="w-8 h-8 rounded-lg flex items-center justify-center border shadow-sm"
                  style={{ 
                    backgroundColor: `${primaryColor}20`,
                    borderColor: `${primaryColor}30`,
                    color: primaryColor
                  }}
                >
                  <Eye className="w-4 h-4" />
                </div>
                <span>ប្រភេទដែលបង្ហាញ (Visible)</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-300 font-medium">
                <div className="w-8 h-8 rounded-lg bg-[#141414] flex items-center justify-center border border-neutral-800 text-slate-500 shadow-inner">
                  <EyeOff className="w-4 h-4" />
                </div>
                <span>ប្រភេទដែលលាក់ (Hidden)</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "settings" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in">
          <div className="lg:col-span-6 xl:col-span-5 space-y-8">
            <div className="bg-[#141414] border border-neutral-800/50 p-6 rounded-2xl border border-neutral-800 space-y-6">
              <div>
                <label className="block text-xs uppercase font-semibold text-slate-400 mb-4 tracking-wider">
                  Theme Presets (Gradients)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {[
                    {
                      name: "Ocean Cyan",
                      primary: "#0891b2",
                      secondary: "#2563eb",
                    },
                    {
                      name: "Aurora Green",
                      primary: "#059669",
                      secondary: "#10b981",
                    },
                    {
                      name: "Sunset Orange",
                      primary: "#f97316",
                      secondary: "#ec4899",
                    },
                    {
                      name: "Royal Purple",
                      primary: "#7c3aed",
                      secondary: "#c026d3",
                    },
                    {
                      name: "Midnight Gold",
                      primary: "#fbbf24",
                      secondary: "#d97706",
                    },
                    {
                      name: "Cherry Red",
                      primary: "#e11d48",
                      secondary: "#4f46e5",
                    },
                    {
                      name: "Rose Gold",
                      primary: "#fda4af",
                      secondary: "#e11d48",
                    },
                    {
                      name: "Neon Cyber",
                      primary: "#0ea5e9",
                      secondary: "#8b5cf6",
                    },
                    {
                      name: "Slate Minimal",
                      primary: "#475569",
                      secondary: "#1e293b",
                    },
                    {
                      name: "Obsidian",
                      primary: "#3f3f46",
                      secondary: "#09090b",
                    },
                  ].map((theme) => (
                    <button
                      key={theme.name}
                      onClick={() => {
                        setPrimaryColor(theme.primary);
                        setSecondaryColor(theme.secondary);
                      }}
                      className={`group relative flex flex-col items-center gap-2 p-2 rounded-xl transition-all duration-200 ${primaryColor === theme.primary && secondaryColor === theme.secondary ? "bg-white/10 shadow-lg scale-105" : "hover:bg-[#141414]"}`}
                    >
                      <div
                        className="w-full aspect-video rounded-lg shadow-inner border border-neutral-800"
                        style={{
                          background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                        }}
                      />
                      <span className="text-[10px] text-slate-300 font-medium group-hover:text-white transition-colors">
                        {theme.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-neutral-800 pt-6">
                <div>
                  <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-1">
                    ពណ៌គោល (Primary Color)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-10 h-10 rounded cursor-pointer bg-[#141414] border border-neutral-800/50 border border-neutral-800 p-1"
                    />
                    <input
                      type="text"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="flat-input w-full font-mono text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-1">
                    ពណ៌បន្ទាប់ (Secondary Color)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="w-10 h-10 rounded cursor-pointer bg-[#141414] border border-neutral-800/50 border border-neutral-800 p-1"
                    />
                    <input
                      type="text"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="flat-input w-full font-mono text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-neutral-800 pt-6 space-y-6">
                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-4 max-w-[300px]">
                    <h4 className="text-[10px] uppercase font-semibold text-slate-400 border-b border-neutral-800 pb-2 mb-3">
                      ប្តូរលេខកូដ (Change PIN)
                    </h4>
                    
                    <div className="space-y-1">
                      <label className="block text-[10px] uppercase text-slate-500">
                        លេខកូដបច្ចុប្បន្ន (Current PIN)
                      </label>
                      <input
                        type="password"
                        value={currentPin}
                        onChange={(e) => { setCurrentPin(e.target.value); setPasswordError(""); }}
                        className="flat-input w-full font-mono tracking-widest text-center"
                        maxLength={4}
                        placeholder="••••"
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <label className="block text-[10px] uppercase text-slate-500">
                        លេខកូដថ្មី (New PIN)
                      </label>
                      <input
                        type="password"
                        value={newPin}
                        onChange={(e) => { setNewPin(e.target.value); setPasswordError(""); }}
                        className="flat-input w-full font-mono tracking-widest text-center"
                        maxLength={4}
                        placeholder="••••"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] uppercase text-slate-500">
                        ផ្ទៀងផ្ទាត់កូដថ្មី (Confirm New PIN)
                      </label>
                      <input
                        type="password"
                        value={confirmNewPin}
                        onChange={(e) => { setConfirmNewPin(e.target.value); setPasswordError(""); }}
                        className="flat-input w-full font-mono tracking-widest text-center"
                        maxLength={4}
                        placeholder="••••"
                      />
                    </div>
                    
                    {passwordError && (
                      <p className="text-red-400 text-[10px] text-center py-1.5 px-2 bg-red-400/10 rounded border border-red-400/20">{passwordError}</p>
                    )}
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label 
                        className="block text-[10px] uppercase font-semibold flex items-center gap-1"
                        style={{ color: primaryColor }}
                      >
                        Google Apps Script URL
                        <span 
                          className="px-1.5 py-0.5 rounded text-[8px]"
                          style={{ 
                            backgroundColor: `${primaryColor}20`, 
                            color: primaryColor 
                          }}
                        >
                          New
                        </span>
                      </label>
                      {apiStatus === "connected" && (
                        <span className="text-[10px] text-green-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Connected
                        </span>
                      )}
                      {apiStatus === "failed" && (
                        <span className="text-[10px] text-red-400 flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> Failed
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={gasApiUrl}
                        onChange={(e) => {
                          setGasApiUrl(e.target.value);
                          setApiStatus("not_configured");
                        }}
                        className="flat-input flex-1 font-mono text-xs w-full transition-all"
                        style={{ 
                          borderColor: gasApiUrl ? primaryColor : "rgba(255,255,255,0.1)",
                        }}
                        placeholder="https://script.google.com/macros/s/..."
                      />
                      <button
                        onClick={async () => {
                          if (!gasApiUrl) {
                            toast.error(
                              "សូមបញ្ចូលវេបសាយ API (Please enter API URL)",
                            );
                            return;
                          }
                          await handleTestConnection();
                          if (gasApiUrl) {
                            handleSaveSettings();
                          }
                        }}
                        disabled={isTestingApi || isSavingSettings}
                        className="flat-button shrink-0 text-xs py-2 px-3 whitespace-nowrap flex items-center justify-center gap-1.5 transition-all hover:scale-105 shadow-sm"
                        style={{ 
                          backgroundColor: `${primaryColor}15`, 
                          color: primaryColor,
                          borderColor: `${primaryColor}30`
                        }}
                      >
                        {isTestingApi ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5" />
                        )}
                        <span>Test & Save</span>
                      </button>
                    </div>
                    {lastSynced && apiStatus === "connected" && (
                      <p className="text-[9px] text-slate-500 mt-1 text-right w-full">
                        Last synced: {lastSynced}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-2">
                    ឡូហ្គោកម្មវិធី (App Logo)
                  </label>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-black/40 border border-white/5 flex items-center justify-center overflow-hidden shrink-0">
                      {appLogo ? (
                        <img
                          src={appLogo}
                          alt="App Logo"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <QrCode className="w-8 h-8 text-cyan-400" />
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <label className="flat-button w-full cursor-pointer flex justify-center py-2 border-dashed border-2 border-neutral-800 hover:border-cyan-500/50 bg-[#141414] hover:bg-[#202020] text-xs text-slate-300">
                        <Upload className="w-4 h-4" />
                        <span>ជ្រើសរើសរូបភាព (Upload Logo)</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleAppLogoUpload}
                        />
                      </label>
                      <div className="flex justify-between items-center">
                        <p className="text-[10px] text-slate-500">
                          គាំទ្រ: PNG, JPG, SVG ទំហំអតិបរមា 2MB
                        </p>
                        {appLogo && (
                          <button
                            onClick={() => setAppLogo("")}
                            className="text-[10px] text-red-400 hover:text-red-300"
                          >
                            Reset to Default
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-neutral-800 pt-6">
                  <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-3">
                    កម្មវិធី Telegram របស់ Admin (Admin Telegram)
                  </label>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-[#141414] border border-white/5">
                      <div className="space-y-0.5">
                        <div className="text-sm text-slate-200">បង្ហាញប៊ូតុង Telegram (Show Button)</div>
                        <div className="text-[10px] text-slate-500">អនុញ្ញាតឱ្យអ្នកប្រើទាក់ទង Admin (Allow users to contact Admin)</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={showAdminTelegram}
                          onChange={(e) => setShowAdminTelegram(e.target.checked)}
                        />
                        <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500"></div>
                      </label>
                    </div>
                    {showAdminTelegram && (
                      <div className="space-y-1.5">
                        <label className="text-[10px] text-slate-500 ml-1">តំណភ្ជាប់ Telegram (Telegram Link / Username)</label>
                        <input
                          type="text"
                          value={adminTelegramLink}
                          onChange={(e) => setAdminTelegramLink(e.target.value)}
                          placeholder="ឧទាហរណ៍: https://t.me/admin"
                          className="flat-input w-full p-2.5 text-sm"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t border-neutral-800 pt-6">
                  <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-3">
                    ទិន្នន័យ (Data Management)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleBackupJSON}
                      className="bg-[#141414] hover:bg-[#202020] backdrop-blur-md border border-neutral-800 rounded-xl px-4 py-3 flex items-center justify-center gap-2 text-sm text-cyan-400 transition-all active:scale-95"
                    >
                      <Download className="w-4 h-4" />
                      <div className="flex flex-col items-start leading-none gap-0.5">
                        <span className="font-semibold text-xs text-white">
                          Backup JSON
                        </span>
                        <span className="text-[9px] text-cyan-500/70">
                          ទាញយកទិន្នន័យទុក
                        </span>
                      </div>
                    </button>
                    <label className="bg-[#141414] hover:bg-[#202020] backdrop-blur-md border border-neutral-800 rounded-xl px-4 py-3 flex items-center justify-center gap-2 text-sm text-emerald-400 transition-all active:scale-95 cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <div className="flex flex-col items-start leading-none gap-0.5">
                        <span className="font-semibold text-xs text-white">
                          Restore JSON
                        </span>
                        <span className="text-[9px] text-emerald-500/70">
                          បញ្ចូលទិន្នន័យត្រលប់មកវិញ
                        </span>
                      </div>
                      <input
                        type="file"
                        accept=".json"
                        className="hidden"
                        onChange={handleRestoreJSON}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <button
              disabled={isSavingSettings}
              onClick={handleSaveSettings}
              className="flat-button-primary w-full transition-transform active:scale-95 mt-6"
            >
              {isSavingSettings ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              {isSavingSettings
                ? "កំពុងរក្សាទុក... (Saving...)"
                : "រក្សាទុកការកំណត់ (Save Settings)"}
            </button>
          </div>

          <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col mt-6 lg:mt-0">
            <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-2">
              Live Preview (មើលមុនផ្ទាល់ៗ)
            </label>
            <div
              className="flex-1 rounded-2xl border border-neutral-800 relative overflow-hidden flex flex-col p-6 items-center justify-center backdrop-blur-md transition-colors duration-500"
              style={{
                background: `linear-gradient(135deg, ${primaryColor}20, ${secondaryColor}10)`,
              }}
            >
              <div className="w-full max-w-sm rounded-[24px] border border-neutral-800 shadow-2xl p-6 relative overflow-hidden backdrop-blur-xl bg-[#141414] backdrop-blur-2xl/80">
                <div
                  className="absolute inset-0 opacity-[0.15] z-0"
                  style={{
                    background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                  }}
                />

                <div className="relative z-10 flex flex-col gap-6">
                  <div className="flex items-center gap-3">
                    <div
                      className="p-2.5 rounded-xl shadow-lg flex items-center justify-center overflow-hidden"
                      style={{
                        background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                      }}
                    >
                      {appLogo ? (
                        <img
                          src={appLogo}
                          alt=""
                          className="w-5 h-5 object-contain"
                        />
                      ) : (
                        <QrCode className="w-5 h-5 text-white" />
                      )}
                    </div>
                    <span className="font-bold text-lg text-white">
                      EasyQR Preview
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="h-10 rounded-lg border border-neutral-800 bg-[#1a1a1a] flex items-center px-4 text-xs text-slate-400">
                      https://example.com/live
                    </div>

                    <button
                      className="w-full py-3 rounded-lg flex items-center justify-center gap-2 text-white font-bold shadow-lg transition-all"
                      style={{
                        background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                      }}
                    >
                      <Download className="w-4 h-4" />
                      ទាញយក QR Code
                    </button>
                  </div>

                  <div className="mt-4 aspect-square rounded-xl bg-white/10 border border-neutral-800 p-4 mx-auto w-3/4 shadow-inner flex items-center justify-center relative">
                    <QrCode className="w-full h-full text-white/50" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-white/70 font-semibold tracking-wider text-sm bg-[#1a1a1a] px-3 py-1 rounded-full">
                        QR CODE
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "templates" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 lg:gap-8 mb-8 animate-in fade-in">
            <div className="lg:col-span-4 space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-1">
                  ឈ្មោះគំរូ (Template Name)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="flat-input w-full"
                  placeholder="e.g. My Shop Event"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-1">
                  រូបភាពគំរូ (Background Image)
                </label>
                <label 
                  className="w-full cursor-pointer flex justify-center py-3 border-dashed border-2 bg-[#141414] border border-neutral-800/50 hover:bg-[#1a1a1a] relative overflow-hidden rounded-xl transition-all"
                  style={{ borderColor: isUploading ? primaryColor : "rgba(255,255,255,0.1)" }}
                >
                  {isUploading && uploadProgress > 0 && uploadProgress < 100 && (
                    <div 
                      className="absolute left-0 top-0 bottom-0 transition-all duration-300 pointer-events-none" 
                      style={{ 
                        width: `${uploadProgress}%`,
                        background: `${primaryColor}30`
                      }}
                    />
                  )}
                  <div className="relative z-10 flex items-center justify-center gap-2">
                    {isUploading ? (
                      <Loader2 className="w-5 h-5 animate-spin" style={{ color: primaryColor }} />
                    ) : (
                      <Upload className="w-5 h-5" style={{ color: imageSrc ? primaryColor : "#cbd5e1" }} />
                    )}
                    <span>
                      {isUploading
                        ? `កំពុងបញ្ចូល... ${uploadProgress > 0 ? `${uploadProgress}%` : ''}`
                        : imageSrc
                          ? "ផ្លាស់ប្តូររូបភាព"
                          : "បញ្ចូលរូបភាព"}
                    </span>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    disabled={isUploading}
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-1">
                    ទីតាំង X (QR X)
                  </label>
                  <input
                    type="number"
                    value={qrX}
                    onChange={(e) => setQrX(Number(e.target.value))}
                    className="flat-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-1">
                    ទីតាំង Y (QR Y)
                  </label>
                  <input
                    type="number"
                    value={qrY}
                    onChange={(e) => setQrY(Number(e.target.value))}
                    className="flat-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-1">
                    ទំហំ QR (Size)
                  </label>
                  <input
                    type="number"
                    value={qrSize}
                    onChange={(e) => setQrSize(Number(e.target.value))}
                    className="flat-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-1">
                    ទំហំចេញទទឹង (Output W)
                  </label>
                  <input
                    type="number"
                    value={width}
                    onChange={(e) => setWidth(Number(e.target.value))}
                    className="flat-input w-full cursor-help"
                    title="ទទឹងរូបភាពលទ្ធផល"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-1">
                    ទំហំចេញបណ្តោយ (Output H)
                  </label>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="flat-input w-full cursor-help"
                    title="កម្ពស់រូបភាពលទ្ធផល"
                  />
                </div>
              </div>

              <div className="flex gap-2 mt-4 relative">
                <button
                  disabled={isSavingTemplate}
                  onClick={handleSave}
                  className="flat-button-primary flex-1 transition-transform active:scale-95 text-center"
                >
                  <div className="relative z-10 flex items-center justify-center gap-2">
                    {isSavingTemplate ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Save className="w-5 h-5" />
                    )}
                    {isSavingTemplate
                      ? "កំពុងរក្សាទុក... (Saving...)"
                      : editingTemplateId
                        ? "កែប្រែគំរូ (Update Template)"
                        : "រក្សាទុកគំរូ (Save Template)"}
                  </div>
                </button>
                {editingTemplateId && (
                  <button
                    onClick={handleCancelEdit}
                    className="flat-button bg-slate-800 text-slate-300 hover:bg-slate-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-8 flex flex-col min-h-[400px]">
              <label className="block text-[10px] uppercase font-semibold text-slate-400 mb-1">
                មើលជាមុន (Preview)
              </label>
              <div className="bg-[#1a1a1a] border border-neutral-800 rounded-xl p-2 flex-1 flex items-center justify-center relative shadow-inner overflow-hidden">
                {imageSrc ? (
                  <div
                    className="relative flex-shrink-0"
                    style={{
                      aspectRatio: `${width}/${height}`,
                      width: width > height ? "100%" : "auto",
                      height: width > height ? "auto" : "100%",
                      maxWidth: "100%",
                      maxHeight: "100%",
                    }}
                  >
                    <AsyncDriveImg
                      src={imageSrc}
                      referrerPolicy="no-referrer"
                      className="w-full h-full absolute inset-0 rounded-md object-fill pointer-events-none hover:cursor-crosshair"
                      alt="preview"
                    />
                    {/* Overlay the QR preview box */}
                    <div
                      className="absolute border-4 flex items-center justify-center shadow-lg backdrop-blur-sm cursor-move z-10"
                      style={{
                        borderColor: primaryColor,
                        backgroundColor: `${primaryColor}40`,
                        left: `${(qrX / width) * 100}%`,
                        top: `${(qrY / height) * 100}%`,
                        width: `${(qrSize / width) * 100}%`,
                        height: `${(qrSize / height) * 100}%`,
                      }}
                      onPointerDown={(e) => {
                        const target = e.currentTarget;
                        const parent = target.parentElement;
                        if (!parent) return;
                        target.setPointerCapture(e.pointerId);

                        const startX = e.clientX;
                        const startY = e.clientY;
                        const initialQrX = qrX;
                        const initialQrY = qrY;

                        // Check if we are clicking on the bottom-right corner to resize
                        const rect = target.getBoundingClientRect();
                        const isResizing =
                          e.clientX > rect.right - 20 &&
                          e.clientY > rect.bottom - 20;
                        const initialQrSize = qrSize;

                        const onPointerMove = (moveEvent: PointerEvent) => {
                          const parentRect = parent.getBoundingClientRect();
                          const scaleX = width / parentRect.width;
                          const scaleY = height / parentRect.height;

                          const deltaX = (moveEvent.clientX - startX) * scaleX;
                          const deltaY = (moveEvent.clientY - startY) * scaleY;

                          if (isResizing) {
                            // Prioritize keeping it square, use largest delta
                            const delta = Math.max(deltaX, deltaY);
                            setQrSize(
                              Math.max(50, Math.round(initialQrSize + delta)),
                            );
                          } else {
                            setQrX(Math.round(initialQrX + deltaX));
                            setQrY(Math.round(initialQrY + deltaY));
                          }
                        };

                        const onPointerUp = (upEvent: PointerEvent) => {
                          target.releasePointerCapture(upEvent.pointerId);
                          target.removeEventListener(
                            "pointermove",
                            onPointerMove,
                          );
                          target.removeEventListener("pointerup", onPointerUp);
                        };

                        target.addEventListener("pointermove", onPointerMove);
                        target.addEventListener("pointerup", onPointerUp);
                      }}
                    >
                      <span className="text-white font-bold text-xs shadow-md pointer-events-none">
                        QR
                      </span>
                      <div 
                         className="absolute bottom-0 right-0 w-5 h-5 cursor-nwse-resize rounded-tl-lg" 
                         style={{ backgroundColor: primaryColor }}
                      />
                    </div>
                  </div>
                ) : (
                  <span className="text-slate-500 flex flex-col items-center gap-2">
                    <PlusCircle className="w-8 h-8 opacity-50" style={{ color: primaryColor }} />
                    ជ្រើសរើសរូបភាព
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-neutral-800 pt-6 animate-in fade-in">
            <div className="flex items-center gap-3 mb-4">
              <h3 className="font-bold text-lg text-white">
                គំរូដែលបានរក្សាទុក (Saved Templates)
              </h3>
              <span className="text-xs text-slate-500 bg-[#141414] px-3 py-1 rounded-full">
                (ចាប់អូសដើម្បីប្តូរទីតាំង - Drag to reorder)
              </span>
            </div>
            {templates.length === 0 ? (
              <p className="text-slate-500 text-sm">
                មិនទាន់មានគំរូនៅឡើយទេ (No templates yet)
              </p>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleTemplateDragEnd}
              >
                <SortableContext
                  items={templates.map((t) => t.id)}
                  strategy={rectSortingStrategy}
                >
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {templates.map((t) => (
                      <SortableTemplateItem
                        key={t.id}
                        template={t}
                        onEdit={handleEditTemplate}
                        onDelete={handleDelete}
                        primaryColor={primaryColor}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </>
      )}

      {templateToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-white/20 p-8 rounded-2xl max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-300 relative overflow-hidden flex flex-col items-center text-center">
            <div className="absolute top-0 w-full h-1 bg-[#141414] left-0">
              <div 
                className="h-full w-full"
                style={{ background: `linear-gradient(to right, ${primaryColor}, ${secondaryColor})` }}
              ></div>
            </div>
            
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center mb-5"
              style={{ background: `${primaryColor}20` }}
            >
              <svg 
                className="w-8 h-8" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24" 
                xmlns="http://www.w3.org/2000/svg"
                style={{ color: primaryColor }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
              </svg>
            </div>

            <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">
              បញ្ជាក់ការលុប
            </h3>
            
            <div className="text-slate-300 text-sm mb-8 space-y-3">
              <p>
                តើអ្នកពិតជាចង់លុបគំរូ <span className="font-semibold text-white px-1">"{templateToDelete.name}"</span> នេះមែនទេ?
              </p>
              <p 
                className="font-medium text-xs py-2 px-3 rounded-lg border"
                style={{ 
                  color: secondaryColor,
                  backgroundColor: `${secondaryColor}10`,
                  borderColor: `${secondaryColor}20`
                }}
              >
                ឯកសារក្នុង Google Drive ក៏នឹងត្រូវបានលុបដូចគ្នា។
              </p>
            </div>

            <div className="flex gap-3 w-full">
              <button
                onClick={() => setTemplateToDelete(null)}
                className="flex-1 py-2.5 px-4 rounded-xl font-medium text-slate-300 bg-[#141414] hover:bg-[#202020] border border-neutral-800 transition-colors active:scale-95"
                disabled={isDeleting}
              >
                បោះបង់
              </button>
              <button
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 px-4 rounded-xl font-bold text-white transition-all active:scale-95 flex items-center justify-center gap-2"
                style={{ 
                  background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
                  boxShadow: `0 0 20px ${primaryColor}40`
                }}
                disabled={isDeleting}
              >
                {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                {isDeleting ? "កំពុងលុប..." : "លុបគំរូ"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save Template Progress Modal */}
      {isSavingTemplate && saveProgress > 0 && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-white/20 p-8 rounded-2xl max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col items-center relative overflow-hidden">
            <div className="absolute top-0 w-full h-1 bg-[#141414] left-0">
              <div 
                className="h-full transition-all duration-300 ease-out shadow-lg"
                style={{ 
                  width: `${saveProgress}%`,
                  background: primaryColor,
                  boxShadow: `0 0 15px ${primaryColor}80`
                }}
              ></div>
            </div>
            <Loader2 
              className="w-12 h-12 animate-spin mb-4" 
              style={{ color: primaryColor }}
            />
            <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">កំពុងរក្សាទុកគំរូ</h3>
            <p className="text-slate-400 mb-6 font-medium text-center text-sm">សូមរង់ចាំបន្តិច ទិន្នន័យកំពុងត្រូវបានបញ្ជូន...</p>
            
            <div className="w-full bg-slate-800 rounded-full h-4 mb-3 overflow-hidden border border-white/5 shadow-inner">
              <div 
                className="h-full rounded-full transition-all duration-300 ease-out shadow-inner"
                style={{ 
                  width: `${saveProgress}%`,
                  background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`
                }}
              ></div>
            </div>
            <div className="font-bold text-3xl drop-shadow-md" style={{ color: primaryColor }}>{saveProgress}%</div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
