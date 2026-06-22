import localforage from "localforage";
import { Template, AppSettings, QRTypeConfig } from "../types";

function getValidUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  let urlStr = url.trim();
  if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) {
    urlStr = "https://" + urlStr;
  }
  return urlStr;
}

const TEMPLATES_KEY = "easyqr_templates";
const SETTINGS_KEY = "easyqr_settings";

export const DEFAULT_QR_TYPES: QRTypeConfig[] = [
  { id: "url", label: "Link", type: "url", visible: true, order: 0 },
  { id: "wifi", label: "Wifi", type: "wifi", visible: true, order: 1 },
  { id: "phone", label: "លេខទូរស័ព្ទ", type: "phone", visible: true, order: 2 },
  { id: "email", label: "អ៊ីមែល", type: "email", visible: true, order: 3 },
  { id: "sms", label: "សារ (SMS)", type: "sms", visible: true, order: 4 },
  {
    id: "contact",
    label: "គណនី (Contact)",
    type: "vcard",
    visible: true,
    order: 5,
  },
  { id: "text", label: "អត្ថបទ", type: "text", visible: true, order: 6 },
  {
    id: "whatsapp",
    label: "WhatsApp",
    type: "whatsapp",
    visible: true,
    order: 7,
  },
  {
    id: "telegram",
    label: "Telegram",
    type: "telegram",
    visible: true,
    order: 8,
  },
  {
    id: "facebook",
    label: "Facebook",
    type: "facebook",
    visible: true,
    order: 9,
  },
  {
    id: "youtube",
    label: "YouTube",
    type: "youtube",
    visible: true,
    order: 10,
  },
  {
    id: "aba_pay",
    label: "KHQR (គ្រប់ធនាគារ)",
    type: "aba_pay",
    visible: true,
    order: 11,
  },
  {
    id: "instagram",
    label: "Instagram",
    type: "instagram",
    visible: true,
    order: 12,
  },
  {
    id: "appstore",
    label: "App Store",
    type: "appstore",
    visible: false,
    order: 13,
  },
  { id: "crypto", label: "Crypto", type: "crypto", visible: false, order: 14 },
  {
    id: "location",
    label: "ទីតាំង",
    type: "location",
    visible: false,
    order: 15,
  },
  {
    id: "event",
    label: "ព្រឹត្តិការណ៍",
    type: "event",
    visible: false,
    order: 16,
  },
  {
    id: "bulk",
    label: "បង្កើតច្រើន (Bulk)",
    type: "bulk",
    visible: true,
    order: 17,
  },
  {
    id: "mecard",
    label: "Lite Contact (MECARD)",
    type: "mecard",
    visible: true,
    order: 18,
  },
  {
    id: "barcode",
    label: "Barcode",
    type: "barcode",
    visible: true,
    order: 19,
  },
  {
    id: "tiktok",
    label: "TikTok",
    type: "tiktok",
    visible: true,
    order: 20,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    type: "linkedin",
    visible: true,
    order: 21,
  },
  {
    id: "x_twitter",
    label: "X (Twitter)",
    type: "x_twitter",
    visible: true,
    order: 22,
  },
  {
    id: "spotify",
    label: "Spotify",
    type: "spotify",
    visible: true,
    order: 23,
  },
  {
    id: "google_review",
    label: "Google Review",
    type: "google_review",
    visible: true,
    order: 24,
  },
  {
    id: "paypal",
    label: "PayPal",
    type: "paypal",
    visible: true,
    order: 25,
  },
  {
    id: "zoom",
    label: "Zoom / Meet",
    type: "zoom",
    visible: true,
    order: 26,
  },
  {
    id: "discord",
    label: "Discord",
    type: "discord",
    visible: true,
    order: 27,
  },
  {
    id: "ai_prompt",
    label: "AI Prompt",
    type: "ai_prompt",
    visible: true,
    order: 28,
  },
];

export async function getTemplates(
  forceRefresh: boolean = false,
): Promise<Template[]> {
  const templates = await localforage.getItem<Template[]>(TEMPLATES_KEY);
  const cacheExists = Array.isArray(templates) && templates.length > 0;

  if (!forceRefresh && cacheExists) {
    // Background sync to GAS to keep data fresh without blocking, or just return cache
    // Let's just return cache for fast loading, but maybe fetch in background
    syncTemplatesInBackground().catch(() => {});
    return templates;
  }

  return await fetchTemplatesFromGAS();
}

export async function fetchDriveFileBase64(fileId: string): Promise<string | null> {
  const cacheKey = `drive_img_${fileId}`;
  const cached = await localforage.getItem<string>(cacheKey);
  if (cached) {
    return cached;
  }

  // Fast proxies for fetching the image as a blob
  const proxies = [
    `https://wsrv.nl/?url=https://drive.google.com/uc?id=${fileId}`,
    `https://corsproxy.io/?https://drive.google.com/uc?id=${fileId}`
  ];

  for (const proxy of proxies) {
    try {
      const res = await fetch(proxy);
      if (res.ok) {
        const blob = await res.blob();
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        await localforage.setItem(cacheKey, base64);
        return base64;
      }
    } catch (e) {
      console.warn("Proxy failed", proxy, e);
    }
  }

  // Fallback to GAS (Slow but reliable)
  const settings = await getSettings();
  if (settings.gasApiUrl) {
    try {
      let urlStr = settings.gasApiUrl.trim();
      if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) {
        urlStr = "https://" + urlStr;
      }
      
      const res = await fetch(urlStr, { 
        method: "POST",
        body: JSON.stringify({ action: "getDriveFile", payload: { fileId } }),
        headers: { "Content-Type": "text/plain" }
      });
      const data = await res.json();
      if (data.status === "success" && data.data?.base64) {
        const result = `data:${data.data.mimeType};base64,${data.data.base64}`;
        await localforage.setItem(cacheKey, result);
        return result;
      }
    } catch (e) {
      console.error("Failed to fetch drive file base64 via GAS", e);
    }
  }
  return null;
}

async function fetchTemplatesFromGAS(): Promise<Template[]> {
  const settings = await getSettings();
  if (settings.gasApiUrl) {
    try {
      let urlStr = settings.gasApiUrl.trim();
      if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) {
        urlStr = "https://" + urlStr;
      }
      if (!urlStr.includes("action=")) {
        try {
          const url = new URL(urlStr);
          url.searchParams.append("action", "listTemplates");
          urlStr = url.toString();
        } catch (e) {
          // invalid url
        }
      }
      const res = await fetch(urlStr, {
        method: "GET",
      });
      const data = await res.json();
      if (data.status === "success") {
        const tArr = Array.isArray(data.data) ? data.data : [];
        await localforage.setItem(TEMPLATES_KEY, tArr); // sync local
        return tArr;
      }
    } catch (e) {
      console.warn("GAS listTemplates issue, using local.");
    }
  }
  const t = await localforage.getItem<Template[]>(TEMPLATES_KEY);
  return Array.isArray(t) ? t : [];
}

async function syncTemplatesInBackground() {
  const tArr = await fetchTemplatesFromGAS();
  // The background fetch updates localforage inside fetchTemplatesFromGAS
}

export async function saveTemplates(templates: Template[]): Promise<void> {
  await localforage.setItem(TEMPLATES_KEY, templates);
}

export async function saveTemplate(template: Template, onProgress?: (progress: number) => void): Promise<void> {
  const settings = await getSettings();
  if (settings.gasApiUrl) {
    try {
      if (template.imageSrc.startsWith("data:image")) {
        // New upload
        const [meta, base64Data] = template.imageSrc.split(",");
        const mimeType = meta.split(":")[1].split(";")[0];

        const payload = JSON.stringify({
          action: "uploadTemplate",
          payload: {
            base64: base64Data,
            fileName: template.name,
            mimeType: mimeType,
            metadata: {
              id: template.id,
              name: template.name,
              qrX: template.qrX,
              qrY: template.qrY,
              qrWidth: template.qrSize,
              qrHeight: template.qrSize,
              outputWidth: template.width,
              outputHeight: template.height,
            },
          },
        });

        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("POST", getValidUrl(settings.gasApiUrl)!);
          xhr.setRequestHeader("Content-Type", "text/plain");
          
          if (onProgress) {
            xhr.upload.onprogress = (event) => {
               if (event.lengthComputable) {
                 const percent = Math.round((event.loaded / event.total) * 100);
                 onProgress(percent);
               } else {
                 // fallback fake progress if length isn't perfectly computable
                 onProgress(Math.floor(Math.random() * 90) + 10);
               }
            };
          }

          xhr.onload = () => resolve();
          xhr.onerror = () => reject();
          xhr.send(payload);
        });
      } else {
        // Update metadata
        await fetch(getValidUrl(settings.gasApiUrl)!, {
          method: "POST",
          body: JSON.stringify({
            action: "updateTemplate",
            payload: {
              id: template.id,
              data: {
                name: template.name,
                qrX: template.qrX,
                qrY: template.qrY,
                qrWidth: template.qrSize,
                qrHeight: template.qrSize,
                outputWidth: template.width,
                outputHeight: template.height,
              },
            },
          }),
          headers: { "Content-Type": "text/plain" },
        });
      }
    } catch (e) {
      console.warn("GAS saveTemplate issue.");
    }
  }

  const templates = await getTemplates();
  const index = templates.findIndex((t) => t.id === template.id);
  if (index >= 0) templates[index] = template;
  else templates.push(template);
  await localforage.setItem(TEMPLATES_KEY, templates);
}

export async function deleteTemplate(
  id: string,
): Promise<{ success: boolean; warning?: string }> {
  const settings = await getSettings();
  let warningMessage: string | undefined = undefined;

  if (settings.gasApiUrl) {
    try {
      const res = await fetch(getValidUrl(settings.gasApiUrl)!, {
        method: "POST",
        body: JSON.stringify({ action: "deleteTemplate", payload: { id } }),
        headers: { "Content-Type": "text/plain" },
      });
      const data = await res.json();
      if (data.status === "error") {
        throw new Error(data.message);
      }
      if (data.data && data.data.warning) {
        warningMessage = data.data.warning;
      }
    } catch (e: any) {
      console.error("GAS deleteTemplate issue:", e);
      throw e;
    }
  }
  const templates = await getTemplates();
  await localforage.setItem(
    TEMPLATES_KEY,
    templates.filter((t) => t.id !== id),
  );
  return { success: true, warning: warningMessage };
}

export async function toggleTemplateStatus(
  id: string,
  isVisible: boolean,
): Promise<void> {
  const settings = await getSettings();
  const newStatus = isVisible ? "active" : "hidden";
  if (settings.gasApiUrl) {
    try {
      await fetch(getValidUrl(settings.gasApiUrl)!, {
        method: "POST",
        body: JSON.stringify({
          action: "toggleTemplateStatus",
          payload: { id, status: newStatus },
        }),
        headers: { "Content-Type": "text/plain" },
      });
    } catch (e) {
      console.warn("GAS toggleTemplateStatus issue.");
    }
  }
  // Not natively supported in current Template type but backend has status
}

export async function getSettings(): Promise<AppSettings> {
  const localSettings = await localforage.getItem<AppSettings>(SETTINGS_KEY);
  let gasSettings: any = null;
  const envGasApiUrl = (import.meta as any).env.VITE_GAS_API_URL;
  const gasApiUrl = envGasApiUrl || (localSettings && localSettings.gasApiUrl) || "";

  if (gasApiUrl) {
    try {
      let urlStr = gasApiUrl.trim();
      if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) {
        urlStr = "https://" + urlStr;
      }
      // Make sure it includes action=getSettings
      if (!urlStr.includes("action=")) {
        try {
          const url = new URL(urlStr);
          url.searchParams.append("action", "getSettings");
          urlStr = url.toString();
        } catch (e) {
          // invalid url
        }
      }
      const res = await fetch(urlStr, {
        method: "GET",
      });
      const data = await res.json();
      if (data.status === "success" && data.data) {
        gasSettings = data.data;
        // Parse JSON objects from strings if needed
        if (typeof gasSettings.qrTypes === "string") {
          try {
            gasSettings.qrTypes = JSON.parse(gasSettings.qrTypes);
          } catch (e) {}
        }
      }
    } catch (e) {
      console.warn("GAS getSettings issue, using local.");
    }
  }

  const defaultSettings = {
    pin: "1234",
    primaryColor: "#22d3ee",
    secondaryColor: "#06b6d4",
    qrTypes: DEFAULT_QR_TYPES,
    adminTelegramLink: "",
    showAdminTelegram: false,
  };

  const mergedSettings = {
    ...defaultSettings,
    ...(localSettings || {}),
    ...(gasSettings || {}),
  };
  
  // Set gasApiUrl to env var if available, else whatever we had
  mergedSettings.gasApiUrl = envGasApiUrl || mergedSettings.gasApiUrl || "";

  if (!mergedSettings.pin) {
    mergedSettings.pin = "1234";
  }

  if (
    !Array.isArray(mergedSettings.qrTypes) ||
    mergedSettings.qrTypes.length === 0
  ) {
    mergedSettings.qrTypes = DEFAULT_QR_TYPES;
  } else {
    // Map outdated ABA Pay Link label to KHQR (គ្រប់ធនាគារ)
    mergedSettings.qrTypes = mergedSettings.qrTypes.map((t: QRTypeConfig) => {
      if (t.id === "aba_pay" && t.label === "ABA Pay Link") {
        return { ...t, label: "KHQR (គ្រប់ធនាគារ)" };
      }
      return t;
    });

    const existingIds = new Set(
      mergedSettings.qrTypes.map((t: QRTypeConfig) => t.id),
    );
    const newTypes = DEFAULT_QR_TYPES.filter((t) => !existingIds.has(t.id));
    if (newTypes.length > 0) {
      const maxOrder = Math.max(
        ...mergedSettings.qrTypes.map((t: QRTypeConfig) => t.order),
        -1,
      );
      const typesToAdd = newTypes.map((t, index) => ({
        ...t,
        order: maxOrder + 1 + index,
      }));
      mergedSettings.qrTypes = [...mergedSettings.qrTypes, ...typesToAdd];
    }
  }

  return mergedSettings;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await localforage.setItem(SETTINGS_KEY, settings);
  const envGasApiUrl = (import.meta as any).env.VITE_GAS_API_URL;
  const gasApiUrl = settings.gasApiUrl || envGasApiUrl || "";
  
  if (gasApiUrl) {
    try {
      let urlStr = gasApiUrl.trim();
      if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) {
        urlStr = "https://" + urlStr;
      }
      // we avoid sending gasApiUrl to the gasSettings endpoint if we wish, but sending it is fine
      const dataToSend = { ...settings };
      await fetch(urlStr, {
        method: "POST",
        body: JSON.stringify({ action: "updateSettings", payload: dataToSend }),
        headers: { "Content-Type": "text/plain" },
      });
    } catch (e) {
      console.warn("GAS updateSettings issue.");
    }
  }
}

export async function exportSettingsAndTemplatesAsJSON(): Promise<string> {
  const templates =
    (await localforage.getItem<Template[]>(TEMPLATES_KEY)) || [];
  const settings = (await localforage.getItem<AppSettings>(SETTINGS_KEY)) || {};
  return JSON.stringify({ templates, settings }, null, 2);
}

export async function importSettingsAndTemplatesFromJSON(
  jsonStr: string,
): Promise<boolean> {
  try {
    const data = JSON.parse(jsonStr);
    if (data.templates && Array.isArray(data.templates)) {
      await localforage.setItem(TEMPLATES_KEY, data.templates);
    }
    if (data.settings && typeof data.settings === "object") {
      await localforage.setItem(SETTINGS_KEY, data.settings);
    }
    return true;
  } catch (error) {
    console.error("Failed to parse JSON", error);
    return false;
  }
}

export async function checkAdminPin(
  pin: string,
  gasApiUrl?: string,
): Promise<boolean> {
  if (gasApiUrl) {
    try {
      let urlStr = gasApiUrl.trim();
      if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) {
        urlStr = "https://" + urlStr;
      }
      const res = await fetch(urlStr, {
        method: "POST",
        body: JSON.stringify({ action: "checkAdminPin", payload: { pin } }),
        headers: { "Content-Type": "text/plain" },
      });
      const data = await res.json();
      if (data && data.status === "success") {
        return data.data === true;
      }
      // Fallback to local if GAS doesn't explicitly return successful response
    } catch (e) {
      console.warn("GAS checkAdminPin issue.");
    }
  }
  const settings = await getSettings();
  return settings.pin?.toString() === pin?.toString();
}

export async function createDynamicQRInGAS(targetUrl: string, title: string): Promise<{ shortCode: string, targetUrl: string } | null> {
  const settings = await getSettings();
  if (settings.gasApiUrl) {
    try {
      let urlStr = settings.gasApiUrl.trim();
      if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) urlStr = "https://" + urlStr;
      
      const res = await fetch(urlStr, {
        method: "POST",
        body: JSON.stringify({ action: "createDynamicQR", payload: { targetUrl, title } }),
        headers: { "Content-Type": "text/plain" },
      });
      const json = await res.json();
      if (json.status === "success") {
        return json.data;
      }
    } catch (e) {
      console.error(e);
    }
  }
  return null;
}

export async function listDynamicQRsFromGAS(): Promise<any[]> {
  const settings = await getSettings();
  if (settings.gasApiUrl) {
    try {
      let urlStr = settings.gasApiUrl.trim();
      if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) urlStr = "https://" + urlStr;
      
      const res = await fetch(urlStr, {
        method: "POST",
        body: JSON.stringify({ action: "listDynamicQRs" }),
        headers: { "Content-Type": "text/plain" },
      });
      const json = await res.json();
      if (json.status === "success") {
        return json.data;
      }
    } catch (e) {
      console.error(e);
    }
  }
  return [];
}

export async function deleteDynamicQRInGAS(id: string): Promise<boolean> {
  const settings = await getSettings();
  if (settings.gasApiUrl) {
    try {
      let urlStr = settings.gasApiUrl.trim();
      if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) urlStr = "https://" + urlStr;
      
      const res = await fetch(urlStr, {
        method: "POST",
        body: JSON.stringify({ action: "deleteDynamicQR", payload: { id } }),
        headers: { "Content-Type": "text/plain" },
      });
      const json = await res.json();
      return json.status === "success";
    } catch (e) {
      console.error(e);
    }
  }
  return false;
}

export async function getAnalyticsFromGAS(): Promise<any[]> {
  const settings = await getSettings();
  if (settings.gasApiUrl) {
    try {
      let urlStr = settings.gasApiUrl.trim();
      if (!urlStr.startsWith("http://") && !urlStr.startsWith("https://")) urlStr = "https://" + urlStr;
      
      const res = await fetch(urlStr, {
        method: "POST",
        body: JSON.stringify({ action: "getAnalytics" }),
        headers: { "Content-Type": "text/plain" },
      });
      const json = await res.json();
      if (json.status === "success") {
        return json.data;
      }
    } catch (e) {
      console.error(e);
    }
  }
  return [];
}
