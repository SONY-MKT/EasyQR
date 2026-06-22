export interface Template {
  id: string;
  name: string;
  imageSrc: string;
  width: number;
  height: number;
  qrX: number;
  qrY: number;
  qrSize: number;
  status?: 'active' | 'hidden' | 'deleted';
}

export interface QRTypeConfig {
  id: string; // The internal identifier e.g., 'url', 'text'
  label: string; // Display name
  type: 'url' | 'text' | 'wifi' | 'phone' | 'email' | 'sms' | 'vcard' | 'crypto' | 'location' | 'event' | 'whatsapp' | 'telegram' | 'facebook' | 'youtube' | 'instagram' | 'appstore' | 'bulk' | 'aba_pay' | 'mecard' | 'barcode' | 'tiktok' | 'linkedin' | 'x_twitter' | 'spotify' | 'google_review' | 'paypal' | 'zoom' | 'discord' | 'ai_prompt';
  visible: boolean;
  order: number;
}

export interface AppSettings {
  pin: string;
  primaryColor: string;
  secondaryColor: string;
  qrTypes?: QRTypeConfig[];
  gasApiUrl?: string; // Google Apps Script URL
  appLogo?: string;
  adminTelegramLink?: string;
  showAdminTelegram?: boolean;
}

export interface DynamicQR {
  id: string;
  shortCode: string;
  targetUrl: string;
  title: string;
  createdAt: string;
  status: string;
}

export interface ScanAnalytics {
  id: string;
  shortCode: string;
  timestamp: string;
  userAgent: string;
}

