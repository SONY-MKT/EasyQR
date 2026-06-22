import localforage from 'localforage';
import { QRTypeConfig } from '../types';

export interface HistoryItem {
  id: string;
  data: string;
  type: string;
  timestamp: number;
  qrOptions: any;
  appLogo?: string;
  previewUrl?: string; // a base64 tiny preview if possible
}

export interface PresetItem {
  id: string;
  name: string;
  qrOptions: any;
  appLogo?: string;
  previewUrl?: string;
  timestamp: number;
}

export const saveHistory = async (item: Omit<HistoryItem, 'id' | 'timestamp'>) => {
  try {
    let history: HistoryItem[] = (await localforage.getItem('qr_history')) || [];
    const newItem = {
      ...item,
      id: Math.random().toString(36).substring(7),
      timestamp: Date.now()
    };
    // prepend and keep last 50
    history = [newItem, ...history].slice(0, 50);
    await localforage.setItem('qr_history', history);
  } catch (e) {
    console.error('Failed to save history', e);
  }
};

export const getHistory = async (): Promise<HistoryItem[]> => {
  const h = await localforage.getItem<HistoryItem[]>('qr_history');
  return h || [];
};

export const clearHistory = async () => {
  await localforage.removeItem('qr_history');
};

export const savePreset = async (item: Omit<PresetItem, 'id' | 'timestamp'>) => {
  try {
    let presets: PresetItem[] = (await localforage.getItem('qr_presets')) || [];
    const newItem = {
      ...item,
      id: Math.random().toString(36).substring(7),
      timestamp: Date.now()
    };
    presets = [newItem, ...presets];
    await localforage.setItem('qr_presets', presets);
  } catch (e) {
    console.error('Failed to save preset', e);
  }
};

export const getPresets = async (): Promise<PresetItem[]> => {
  const p = await localforage.getItem<PresetItem[]>('qr_presets');
  return p || [];
};

export const deletePreset = async (id: string) => {
  try {
    let presets: PresetItem[] = (await localforage.getItem('qr_presets')) || [];
    presets = presets.filter(p => p.id !== id);
    await localforage.setItem('qr_presets', presets);
  } catch(e) {}
};
