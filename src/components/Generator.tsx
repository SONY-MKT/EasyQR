import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { X, Share2, History, Download, QrCode, Image as ImageIcon, Settings, Palette, Link, FileText, Wifi, Phone, Mail, MessageSquare, Contact, Copy, MapPin, Calendar, Bitcoin, MessageCircle, Send, Facebook, Youtube, Instagram, Store, Search, Navigation, Banknote, Loader2, ChevronDown, ScanLine, Library, Barcode, Twitter, Linkedin, Music, Star, Headphones, Wallet, Video, Hash, Sparkles, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import JSZip from 'jszip';
import JsBarcode from 'jsbarcode';
import jsPDF from 'jspdf';
import { saveAs } from 'file-saver';
import ScannerModal from './ScannerModal';
import LibraryModal from './LibraryModal';
import { saveHistory, savePreset } from '../lib/storage';
// @ts-ignore
import markerIcon from 'leaflet/dist/images/marker-icon.png';
// @ts-ignore
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { Template, QRTypeConfig } from '../types';

const DefaultIcon = L.icon({
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

function MapController({ center }: { center: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, map.getZoom() < 13 ? 15 : map.getZoom());
    }
  }, [center, map]);
  return null;
}

function LocationPicker({ onLocationSelect }: { onLocationSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}
import { getTemplates, getSettings, fetchDriveFileBase64 } from '../lib/store';
import { cn } from '../lib/utils';
import { AsyncDriveImg } from './AsyncDriveImg';

type QROptions = {
  darkColor: string;
  lightColor: string;
  transparentBg?: boolean;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  bodyStyle: 'square' | 'dots' | 'rounded' | 'diamond' | 'leaf' | 'star' | 'cross';
  eyeFrameStyle: 'square' | 'dots' | 'rounded' | 'leaf';
  eyeBallStyle: 'square' | 'dots' | 'rounded' | 'leaf';
  logoImage?: string;
  logoPadding?: number;
  eyeBallGradient?: boolean;
  eyeBallGradientColor?: string;
  eyeColor?: string;
  shadowIntensity?: number;
  shadowColor?: string;
  darkGradient?: boolean;
  darkGradientColor?: string;
  darkGradientType?: 'linear' | 'radial';
};

const getIconForType = (type: string) => {
  switch (type) {
    case 'url': return <Link className="w-3.5 h-3.5" />;
    case 'text': return <FileText className="w-3.5 h-3.5" />;
    case 'wifi': return <Wifi className="w-3.5 h-3.5" />;
    case 'phone': return <Phone className="w-3.5 h-3.5" />;
    case 'email': return <Mail className="w-3.5 h-3.5" />;
    case 'sms': return <MessageSquare className="w-3.5 h-3.5" />;
    case 'vcard': return <Contact className="w-3.5 h-3.5" />;
    case 'crypto': return <Bitcoin className="w-3.5 h-3.5" />;
    case 'location': return <MapPin className="w-3.5 h-3.5" />;
    case 'event': return <Calendar className="w-3.5 h-3.5" />;
    case 'whatsapp': return <MessageCircle className="w-3.5 h-3.5" />;
    case 'telegram': return <Send className="w-3.5 h-3.5" />;
    case 'facebook': return <Facebook className="w-3.5 h-3.5" />;
    case 'youtube': return <Youtube className="w-3.5 h-3.5" />;
    case 'aba_pay': return <Banknote className="w-3.5 h-3.5 text-red-500" />;
    case 'instagram': return <Instagram className="w-3.5 h-3.5" />;
    case 'appstore': return <Store className="w-3.5 h-3.5" />;
    case 'bulk': return <Copy className="w-3.5 h-3.5" />;
    case 'mecard': return <Contact className="w-3.5 h-3.5" />;
    case 'barcode': return <Barcode className="w-3.5 h-3.5" />;
    case 'tiktok': return <Music className="w-3.5 h-3.5" />;
    case 'linkedin': return <Linkedin className="w-3.5 h-3.5" />;
    case 'x_twitter': return <Twitter className="w-3.5 h-3.5" />;
    case 'spotify': return <Headphones className="w-3.5 h-3.5" />;
    case 'google_review': return <Star className="w-3.5 h-3.5" />;
    case 'paypal': return <Wallet className="w-3.5 h-3.5" />;
    case 'zoom': return <Video className="w-3.5 h-3.5" />;
    case 'discord': return <Hash className="w-3.5 h-3.5" />;
    case 'ai_prompt': return <Sparkles className="w-3.5 h-3.5" />;
    default: return <Link className="w-3.5 h-3.5" />;
  }
};

export default function Generator({ onOpenAdmin }: { onOpenAdmin: () => void }) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [qrData, setQrData] = useState('');
  const [appQrTypes, setAppQrTypes] = useState<QRTypeConfig[]>([]);
  const [appLogo, setAppLogo] = useState<string>('');
  
  const [qrInputType, setQrInputType] = useState<string>('url');
  
  const [adminTelegram, setAdminTelegram] = useState<{link: string, show: boolean}>({link: '', show: false});
  const [urlData, setUrlData] = useState('');
  const [textData, setTextData] = useState('');
  const [bulkText, setBulkText] = useState('');
  
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiEncryption, setWifiEncryption] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);

  const [phoneData, setPhoneData] = useState('');
  
  const [emailAddress, setEmailAddress] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  const [smsPhone, setSmsPhone] = useState('');
  const [smsMessage, setSmsMessage] = useState('');

  const [vcardFirstName, setVcardFirstName] = useState('');
  const [vcardLastName, setVcardLastName] = useState('');
  const [vcardOrg, setVcardOrg] = useState('');
  const [vcardTitle, setVcardTitle] = useState('');
  const [vcardPhone, setVcardPhone] = useState('');
  const [vcardEmail, setVcardEmail] = useState('');
  const [vcardWebsite, setVcardWebsite] = useState('');
  const [vcardAddress, setVcardAddress] = useState('');
  const [vcardNote, setVcardNote] = useState('');

  const [cryptoAddress, setCryptoAddress] = useState('');
  const [cryptoCoin, setCryptoCoin] = useState('bitcoin');
  const [cryptoAmount, setCryptoAmount] = useState('');

  const [barcodeData, setBarcodeData] = useState('');
  const [barcodeFormat, setBarcodeFormat] = useState('CODE128');

  const [locationUrl, setLocationUrl] = useState('');
  const [mapPos, setMapPos] = useState<[number, number] | null>([11.5564, 104.9282]); // Default to Phnom Penh

  const [eventTitle, setEventTitle] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventStart, setEventStart] = useState('');
  const [eventEnd, setEventEnd] = useState('');

  const [waPhone, setWaPhone] = useState('');
  const [waText, setWaText] = useState('');
  const [tgUsername, setTgUsername] = useState('');
  const [fbUrl, setFbUrl] = useState('');
  const [ytUrl, setYtUrl] = useState('');
  const [igUsername, setIgUsername] = useState('');
  const [appStoreUrl, setAppStoreUrl] = useState('');
  const [tiktokUsername, setTiktokUsername] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [xUsername, setXUsername] = useState('');
  const [spotifyUrl, setSpotifyUrl] = useState('');
  const [googleReviewUrl, setGoogleReviewUrl] = useState('');
  const [paypalUsername, setPaypalUsername] = useState('');
  const [paypalAmount, setPaypalAmount] = useState('');
  const [zoomUrl, setZoomUrl] = useState('');
  const [discordUrl, setDiscordUrl] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [showFormatDropdown, setShowFormatDropdown] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);
  type OpenPanel = 'type-data' | 'design' | 'none';
  const [openPanel, setOpenPanel] = useState<OpenPanel>('type-data');
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [qrOptions, setQrOptions] = useState<QROptions>({
    darkColor: '#000000',
    lightColor: '#ffffff',
    transparentBg: false,
    errorCorrectionLevel: 'M',
    bodyStyle: 'square',
    eyeFrameStyle: 'square',
    eyeBallStyle: 'square',
    shadowIntensity: 0,
    shadowColor: '#000000',
    eyeBallGradient: false,
    eyeBallGradientColor: '#0891b2',
    eyeColor: '#000000',
    darkGradient: false,
    darkGradientColor: '#0891b2',
    darkGradientType: 'linear'
  });

  useEffect(() => {
    if (qrInputType === 'url') {
      setQrData(urlData);
    } else if (qrInputType === 'text') {
      setQrData(textData);
    } else if (qrInputType === 'wifi') {
      if (!wifiSsid) {
        setQrData('');
        return;
      }
      let wifiStr = `WIFI:T:${wifiEncryption};S:${wifiSsid};`;
      if (wifiEncryption !== 'nopass') {
        wifiStr += `P:${wifiPassword};`;
      }
      if (wifiHidden) {
        wifiStr += `H:true;`;
      }
      wifiStr += `;`;
      setQrData(wifiStr);
    } else if (qrInputType === 'phone') {
      setQrData(phoneData ? `tel:${phoneData}` : '');
    } else if (qrInputType === 'email') {
      if (!emailAddress) {
        setQrData('');
      } else {
        setQrData(`MATMSG:TO:${emailAddress};SUB:${emailSubject};BODY:${emailBody};;`);
      }
    } else if (qrInputType === 'sms') {
      if (!smsPhone) {
        setQrData('');
      } else {
        setQrData(`smsto:${smsPhone}:${smsMessage}`);
      }
    } else if (qrInputType === 'vcard' || qrInputType === 'contact') {
      if (!vcardFirstName && !vcardLastName && !vcardPhone && !vcardEmail && !vcardOrg) {
        setQrData('');
      } else {
         const parts = ['BEGIN:VCARD', 'VERSION:3.0'];
         parts.push(`N:${vcardLastName};${vcardFirstName};;;`);
         const fn = [vcardFirstName, vcardLastName].filter(Boolean).join(' ');
         if (fn) parts.push(`FN:${fn}`);
         if (vcardOrg) parts.push(`ORG:${vcardOrg}`);
         if (vcardTitle) parts.push(`TITLE:${vcardTitle}`);
         if (vcardPhone) parts.push(`TEL;TYPE=CELL:${vcardPhone}`);
         if (vcardEmail) parts.push(`EMAIL:${vcardEmail}`);
         if (vcardWebsite) parts.push(`URL:${vcardWebsite}`);
         if (vcardAddress) parts.push(`ADR:;;${vcardAddress.replace(/[,\n]+/g, ' ').trim()}`);
         if (vcardNote) parts.push(`NOTE:${vcardNote}`);
         parts.push('END:VCARD');
         setQrData(parts.join('\n'));
      }
    } else if (qrInputType === 'mecard') {
      if (!vcardFirstName && !vcardLastName && !vcardPhone && !vcardEmail) {
        setQrData('');
      } else {
        const fn = [vcardFirstName, vcardLastName].filter(Boolean).join(','); // MECARD typically uses N:LastName,FirstName
        let mecard = `MECARD:N:${fn};`;
        if (vcardPhone) mecard += `TEL:${vcardPhone};`;
        if (vcardEmail) mecard += `EMAIL:${vcardEmail};`;
        if (vcardOrg) mecard += `ORG:${vcardOrg};`;
        if (vcardWebsite) mecard += `URL:${vcardWebsite};`;
        if (vcardNote) mecard += `NOTE:${vcardNote};`;
        mecard += ';';
        setQrData(mecard);
      }
    } else if (qrInputType === 'barcode') {
       setQrData(barcodeData);
    } else if (qrInputType === 'crypto') {
      if (!cryptoAddress) {
        setQrData('');
      } else {
        let uri = `${cryptoCoin}:${cryptoAddress}`;
        if (cryptoAmount) uri += `?amount=${cryptoAmount}`;
        setQrData(uri);
      }
    } else if (qrInputType === 'location') {
      if (!locationUrl) {
        setQrData('');
      } else {
        setQrData(locationUrl);
      }
    } else if (qrInputType === 'event') {
      if (!eventTitle) {
        setQrData('');
      } else {
        const formatDT = (dt: string) => dt.replace(/[-:]/g, "") + "Z";
        let vcal = `BEGIN:VEVENT\nSUMMARY:${eventTitle}\n`;
        if (eventStart) vcal += `DTSTART:${formatDT(eventStart)}\n`;
        if (eventEnd) vcal += `DTEND:${formatDT(eventEnd)}\n`;
        if (eventLocation) vcal += `LOCATION:${eventLocation}\n`;
        vcal += `END:VEVENT`;
        setQrData(vcal);
      }
    } else if (qrInputType === 'whatsapp') {
      if (!waPhone) {
        setQrData('');
      } else {
        let uri = `https://wa.me/${waPhone.replace(/[^0-9]/g, '')}`;
        if (waText) uri += `?text=${encodeURIComponent(waText)}`;
        setQrData(uri);
      }
    } else if (qrInputType === 'telegram') {
      if (!tgUsername) {
        setQrData('');
      } else {
        setQrData(`https://t.me/${tgUsername.replace('@', '')}`);
      }
    } else if (qrInputType === 'facebook') {
      if (!fbUrl) {
        setQrData('');
      } else {
        setQrData(fbUrl);
      }
    } else if (qrInputType === 'youtube') {
      if (!ytUrl) {
        setQrData('');
      } else {
        setQrData(ytUrl);
      }
    } else if (qrInputType === 'instagram') {
      if (!igUsername) {
        setQrData('');
      } else {
        setQrData(`https://instagram.com/${igUsername.replace('@', '')}`);
      }
    } else if (qrInputType === 'aba_pay') {
      setQrData(textData); // reuse textData for ABA link for simplicity
    } else if (qrInputType === 'appstore') {
      if (!appStoreUrl) {
        setQrData('');
      } else {
        setQrData(appStoreUrl);
      }
    } else if (qrInputType === 'tiktok') {
      setQrData(tiktokUsername ? (tiktokUsername.startsWith('http') ? tiktokUsername : `https://www.tiktok.com/@${tiktokUsername.replace('@', '')}`) : '');
    } else if (qrInputType === 'linkedin') {
      setQrData(linkedinUrl);
    } else if (qrInputType === 'x_twitter') {
      setQrData(xUsername ? (xUsername.startsWith('http') ? xUsername : `https://x.com/${xUsername.replace('@', '')}`) : '');
    } else if (qrInputType === 'spotify') {
      setQrData(spotifyUrl);
    } else if (qrInputType === 'google_review') {
      setQrData(googleReviewUrl);
    } else if (qrInputType === 'paypal') {
      let url = `https://paypal.me/${paypalUsername.replace('@', '')}`;
      if (paypalAmount) url += `/${paypalAmount}`;
      setQrData(paypalUsername ? url : '');
    } else if (qrInputType === 'zoom') {
      setQrData(zoomUrl);
    } else if (qrInputType === 'discord') {
      setQrData(discordUrl);
    } else if (qrInputType === 'ai_prompt') {
      setQrData(aiPrompt);
    } else if (qrInputType === 'bulk') {
      const items = bulkText.split('\n').filter(s => s.trim().length > 0);
      setQrData(items.length > 0 ? items[0].trim() : '');
    }
  }, [
    qrInputType, urlData, textData, wifiSsid, wifiPassword, wifiEncryption, wifiHidden,
    phoneData, emailAddress, emailSubject, emailBody, smsPhone, smsMessage,
    vcardFirstName, vcardLastName, vcardOrg, vcardTitle, vcardPhone, vcardEmail, vcardWebsite, vcardAddress, vcardNote,
    cryptoAddress, cryptoCoin, cryptoAmount, locationUrl, barcodeData, barcodeFormat,
    eventTitle, eventLocation, eventStart, eventEnd,
    waPhone, waText, tgUsername, fbUrl, ytUrl, igUsername, appStoreUrl, bulkText,
    tiktokUsername, linkedinUrl, xUsername, spotifyUrl, googleReviewUrl,
    paypalUsername, paypalAmount, zoomUrl, discordUrl, aiPrompt
  ]);

  useEffect(() => {
    loadTemplates();
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    const s = await getSettings();
    setAppLogo(s.appLogo || '');
    setAdminTelegram({
      link: s.adminTelegramLink || '',
      show: s.showAdminTelegram || false
    });
    if (s.qrTypes) {
      const sortedTypes = s.qrTypes.sort((a, b) => a.order - b.order);
      setAppQrTypes(sortedTypes);
      const visibleTypes = sortedTypes.filter(t => t.visible);
      if (visibleTypes.length > 0 && !visibleTypes.find(t => t.id === 'url')) {
        setQrInputType(visibleTypes[0].id);
      }
    }
  };

  useEffect(() => {
    if (!locationUrl) return;
    const match1 = locationUrl.match(/[?&]q=([-+]?\d{1,2}\.\d+),([-+]?\d{1,3}\.\d+)/);
    if (match1) {
      setMapPos([parseFloat(match1[1]), parseFloat(match1[2])]);
      return;
    }
    const match2 = locationUrl.match(/@([-+]?\d{1,2}\.\d+),([-+]?\d{1,3}\.\d+)/);
    if (match2) {
      setMapPos([parseFloat(match2[1]), parseFloat(match2[2])]);
      return;
    }
    const match3 = locationUrl.match(/ll=([-+]?\d{1,2}\.\d+),([-+]?\d{1,3}\.\d+)/);
    if (match3) {
      setMapPos([parseFloat(match3[1]), parseFloat(match3[2])]);
      return;
    }
  }, [locationUrl]);

  useEffect(() => {
    setIsPreviewLoading(true);
    const timer = setTimeout(() => {
      generatePreview().finally(() => setIsPreviewLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [selectedTemplate, qrData, qrOptions]);

  const loadTemplates = async (forceRefresh = false) => {
    setIsLoadingTemplates(true);
    try {
      // passing true to getTemplates to force refresh if specified
      const t = await getTemplates(forceRefresh);
      setTemplates(t.filter(temp => temp.status !== 'hidden'));
    } catch(err) {
       toast.error("Failed to load templates");
    } finally {
      setIsLoadingTemplates(false);
    }
  };

  const drawQRToCanvas = async (qrTargetCanvas: HTMLCanvasElement, targetSize: number, dataStr: string = qrData) => {
    if (qrInputType === 'barcode') {
       try {
         // jsbarcode adjusts canvas size automatically, so we'll wrap it in a container canvas to fit targetSize
         const tempCanvas = document.createElement('canvas');
         JsBarcode(tempCanvas, dataStr, {
           format: barcodeFormat,
           displayValue: true,
           background: qrOptions.lightColor,
           lineColor: qrOptions.darkColor,
           margin: 10
         });
         qrTargetCanvas.width = targetSize;
         qrTargetCanvas.height = targetSize;
         const ctx = qrTargetCanvas.getContext('2d');
         if (!ctx) return false;
         ctx.fillStyle = qrOptions.lightColor;
         ctx.fillRect(0, 0, targetSize, targetSize);
         
         // center barcode
         const scale = Math.min((targetSize - 40) / tempCanvas.width, (targetSize - 40) / tempCanvas.height);
         const w = tempCanvas.width * scale;
         const h = tempCanvas.height * scale;
         const x = (targetSize - w) / 2;
         const y = (targetSize - h) / 2;
         ctx.drawImage(tempCanvas, x, y, w, h);
         return true;
       } catch(e) {
         return false;
       }
    }

    try {
      const qrc = QRCode.create(dataStr, { 
        errorCorrectionLevel: qrOptions.logoImage ? 'H' : qrOptions.errorCorrectionLevel
      });
      const modules = qrc.modules;
      const size = modules.size;
      const margin = 1;
      const totalSize = size + margin * 2;
      const scale = targetSize / totalSize;
      
      qrTargetCanvas.width = targetSize;
      qrTargetCanvas.height = targetSize;
      const qrCtx = qrTargetCanvas.getContext('2d');
      if(!qrCtx) return false;

      if (qrOptions.transparentBg) {
        qrCtx.clearRect(0, 0, targetSize, targetSize);
      } else {
        qrCtx.fillStyle = qrOptions.lightColor;
        qrCtx.fillRect(0, 0, targetSize, targetSize);
      }
      
      let logoImg: HTMLImageElement | null = null;
      let logoBounds = { x: -1, y: -1, w: -1, h: -1 };
      let lx = 0, ly = 0, lw = 0, lh = 0;

      if (qrOptions.logoImage) {
        logoImg = await new Promise((resolve) => {
          const img = new Image();
          img.crossOrigin = "Anonymous";
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = qrOptions.logoImage as string;
        });

        if (logoImg) {
          const logoScale = qrOptions.logoPadding ? qrOptions.logoPadding : 0.25;
          lw = targetSize * logoScale;
          lh = (logoImg.height / logoImg.width) * lw;
          lx = (targetSize - lw) / 2;
          ly = (targetSize - lh) / 2;

          const logoMargin = scale * 1.5;
          logoBounds = {
            x: lx - logoMargin,
            y: ly - logoMargin,
            w: lw + logoMargin * 2,
            h: lh + logoMargin * 2
          };
        }
      }

      let darkFillStyle: string | CanvasGradient = qrOptions.darkColor;
      if (qrOptions.darkGradient && qrOptions.darkGradientColor) {
        let grad;
        if (qrOptions.darkGradientType === 'radial') {
          grad = qrCtx.createRadialGradient(targetSize/2, targetSize/2, 0, targetSize/2, targetSize/2, targetSize/2);
        } else {
          grad = qrCtx.createLinearGradient(0, 0, targetSize, targetSize);
        }
        grad.addColorStop(0, qrOptions.darkColor);
        grad.addColorStop(1, qrOptions.darkGradientColor);
        darkFillStyle = grad;
      }
      qrCtx.fillStyle = darkFillStyle;

      if (qrOptions.shadowIntensity && qrOptions.shadowIntensity > 0) {
        qrCtx.shadowColor = qrOptions.shadowColor || '#000000';
        qrCtx.shadowBlur = (qrOptions.shadowIntensity / 100) * 15;
        qrCtx.shadowOffsetY = (qrOptions.shadowIntensity / 100) * 5;
      }

      const isEye = (x: number, y: number, s: number) => {
        return (x < 7 && y < 7) || (x > s - 8 && y < 7) || (x < 7 && y > s - 8);
      };

      // Draw Body
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
           const isDark = modules.data[row * size + col];
           if (isDark && !isEye(col, row, size)) {
             const x = (col + margin) * scale;
             const y = (row + margin) * scale;
             const w = scale;
             const h = scale;
             const centerX = x + w / 2;
             const centerY = y + h / 2;
             
             if (logoImg && centerX > logoBounds.x && centerX < logoBounds.x + logoBounds.w && centerY > logoBounds.y && centerY < logoBounds.y + logoBounds.h) {
                continue;
             }

             const r = w / 2;
             
             if (qrOptions.bodyStyle === 'dots') {
               qrCtx.beginPath();
               qrCtx.arc(centerX, centerY, r * 0.85, 0, Math.PI * 2);
               qrCtx.fill();
             } else if (qrOptions.bodyStyle === 'rounded') {
               qrCtx.beginPath();
               qrCtx.roundRect(x, y, w, h, w * 0.35);
               qrCtx.fill();
             } else if (qrOptions.bodyStyle === 'diamond') {
               qrCtx.beginPath();
               qrCtx.moveTo(centerX, y);
               qrCtx.lineTo(x + w, centerY);
               qrCtx.lineTo(centerX, y + h);
               qrCtx.lineTo(x, centerY);
               qrCtx.fill();
             } else if (qrOptions.bodyStyle === 'leaf') {
               qrCtx.beginPath();
               qrCtx.moveTo(x + r, y);
               qrCtx.lineTo(x + w, y);
               qrCtx.arcTo(x + w, y + h, x, y + h, r);
               qrCtx.lineTo(x, y + h);
               qrCtx.arcTo(x, y, x + w, y, r);
               qrCtx.closePath();
               qrCtx.fill();
             } else if (qrOptions.bodyStyle === 'star') {
               qrCtx.beginPath();
               const spikes = 4;
               const outerRadius = r;
               const innerRadius = r * 0.35;
               let rot = Math.PI / 2 * 3;
               let step = Math.PI / spikes;
               qrCtx.moveTo(centerX, centerY - outerRadius);
               for (let i = 0; i < spikes; i++) {
                 qrCtx.lineTo(centerX + Math.cos(rot) * outerRadius, centerY + Math.sin(rot) * outerRadius);
                 rot += step;
                 qrCtx.lineTo(centerX + Math.cos(rot) * innerRadius, centerY + Math.sin(rot) * innerRadius);
                 rot += step;
               }
               qrCtx.closePath();
               qrCtx.fill();
             } else if (qrOptions.bodyStyle === 'cross') {
               qrCtx.beginPath();
               qrCtx.roundRect(centerX - w * 0.15, y + h * 0.05, w * 0.3, h * 0.9, w * 0.1);
               qrCtx.roundRect(x + w * 0.05, centerY - h * 0.15, w * 0.9, h * 0.3, h * 0.1);
               qrCtx.fill();
             } else {
               qrCtx.fillRect(x, y, w + 0.5, h + 0.5);
             }
           }
        }
      }

      // Draw Eyes
      const drawEye = (colOffset: number, rowOffset: number) => {
        const x = (colOffset + margin) * scale;
        const y = (rowOffset + margin) * scale;
        const w = 7 * scale;
        const h = 7 * scale;

        // Eye Frame (7x7)
        qrCtx.beginPath();
        if (qrOptions.eyeFrameStyle === 'dots') {
          qrCtx.arc(x + w/2, y + h/2, (w - scale)/2, 0, Math.PI * 2);
        } else if (qrOptions.eyeFrameStyle === 'rounded') {
          qrCtx.roundRect(x + scale/2, y + scale/2, w - scale, h - scale, w * 0.2);
        } else if (qrOptions.eyeFrameStyle === 'leaf') {
           const r = w * 0.4;
           qrCtx.moveTo(x + scale/2 + r, y + scale/2);
           qrCtx.lineTo(x + w - scale/2, y + scale/2);
           qrCtx.arcTo(x + w - scale/2, y + h - scale/2, x + scale/2, y + h - scale/2, r);
           qrCtx.lineTo(x + scale/2, y + h - scale/2);
           qrCtx.arcTo(x + scale/2, y + scale/2, x + w - scale/2, y + scale/2, r);
           qrCtx.closePath();
        } else {
          qrCtx.rect(x + scale/2, y + scale/2, w - scale, h - scale);
        }
        qrCtx.lineWidth = scale;
        qrCtx.strokeStyle = qrOptions.eyeColor || darkFillStyle;
        qrCtx.stroke();
        
        // Eye Ball (3x3 inner)
        const bx = x + 2 * scale;
        const by = y + 2 * scale;
        const bw = 3 * scale;
        const bh = 3 * scale;
        
        qrCtx.beginPath();
        if (qrOptions.eyeBallStyle === 'dots') {
          qrCtx.arc(bx + bw/2, by + bh/2, (bw/2) * 0.9, 0, Math.PI * 2);
        } else if (qrOptions.eyeBallStyle === 'rounded') {
          qrCtx.roundRect(bx, by, bw, bh, bw * 0.25);
        } else if (qrOptions.eyeBallStyle === 'leaf') {
           const r = bw * 0.4;
           qrCtx.moveTo(bx + r, by);
           qrCtx.lineTo(bx + bw, by);
           qrCtx.arcTo(bx + bw, by + bh, bx, by + bh, r);
           qrCtx.lineTo(bx, by + bh);
           qrCtx.arcTo(bx, by, bx + bw, by, r);
           qrCtx.closePath();
        } else {
          qrCtx.rect(bx, by, bw + 0.5, bh + 0.5);
        }

        if (qrOptions.eyeBallGradient) {
           const cx = bx + bw/2;
           const cy = by + bh/2;
           const grad = qrCtx.createRadialGradient(cx, cy, 0, cx, cy, bw/2);
           grad.addColorStop(0, qrOptions.eyeBallGradientColor || '#0891b2');
           grad.addColorStop(1, qrOptions.eyeColor || qrOptions.darkColor);
           qrCtx.fillStyle = grad;
        } else {
           qrCtx.fillStyle = qrOptions.eyeColor || darkFillStyle;
        }
        
        qrCtx.fill();
      };

      drawEye(0, 0); // Top-Left
      drawEye(size - 7, 0); // Top-Right
      drawEye(0, size - 7); // Bottom-Left

      if (logoImg) {
        qrCtx.drawImage(logoImg, lx, ly, lw, lh);
      }

      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const generateCombinedSVG = async (dataStr: string = qrData): Promise<string | null> => {
    if (!dataStr) return null;

    if (qrInputType === 'barcode') {
       // Since the standard svg generation is very qr-centric, we will fallback to rendering jsbarcode to svg
       try {
         const tempSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
         JsBarcode(tempSvg, dataStr, {
           format: barcodeFormat,
           displayValue: true,
           background: qrOptions.lightColor,
           lineColor: qrOptions.darkColor,
           margin: 10
         });
         return new XMLSerializer().serializeToString(tempSvg);
       } catch(e) {
         return null;
       }
    }

    try {
      const qrc = QRCode.create(dataStr, { 
        errorCorrectionLevel: qrOptions.logoImage ? 'H' : qrOptions.errorCorrectionLevel
      });
      const modules = qrc.modules;
      const size = modules.size;
      const margin = 1;
      const totalSize = size + margin * 2;
      
      const targetSize = selectedTemplate ? selectedTemplate.qrSize : 800;
      const scale = targetSize / totalSize;
      
      const outW = selectedTemplate ? selectedTemplate.width : 800;
      const outH = selectedTemplate ? selectedTemplate.height : 800;
      const qrOffsetX = selectedTemplate ? selectedTemplate.qrX : 0;
      const qrOffsetY = selectedTemplate ? selectedTemplate.qrY : 0;
      
      let svgElements = [];
      let defs = [];

      if (qrOptions.shadowIntensity && qrOptions.shadowIntensity > 0) {
        // Drop shadow removed in SVG to prevent rasterization in Illustrator
      }

      if (qrOptions.eyeBallGradient) {
         defs.push(`
          <radialGradient id="eye-grad">
            <stop offset="0%" stop-color="${qrOptions.eyeBallGradientColor || '#0891b2'}" />
            <stop offset="100%" stop-color="${qrOptions.eyeColor || qrOptions.darkColor}" />
          </radialGradient>
         `);
      }

      let darkFillStyleSVG = qrOptions.darkColor;
      if (qrOptions.darkGradient && qrOptions.darkGradientColor) {
        if (qrOptions.darkGradientType === 'radial') {
          defs.push(`
            <radialGradient id="dark-grad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="${qrOptions.darkColor}" />
              <stop offset="100%" stop-color="${qrOptions.darkGradientColor}" />
            </radialGradient>
          `);
        } else {
          defs.push(`
            <linearGradient id="dark-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="${qrOptions.darkColor}" />
              <stop offset="100%" stop-color="${qrOptions.darkGradientColor}" />
            </linearGradient>
          `);
        }
        darkFillStyleSVG = 'url(#dark-grad)';
      }

      let bgHtml = `<rect x="0" y="0" width="${outW}" height="${outH}" fill="${qrOptions.lightColor}" />`;
      if (selectedTemplate) {
        let src = selectedTemplate.imageSrc;
        if (src.includes("drive.google.com/uc?id=")) {
          try {
            const fileId = new URL(src).searchParams.get("id");
            if (fileId) {
              const b64 = await fetchDriveFileBase64(fileId);
              if (b64) src = b64;
            }
          } catch(e) {}
        }
        bgHtml = `<image href="${src}" xlink:href="${src}" width="${outW}" height="${outH}" preserveAspectRatio="xMidYMid slice" />`;
      }
      svgElements.push(bgHtml);

      let qrShapes = [];
      
      let logoImg: HTMLImageElement | null = null;
      let logoBounds = { x: -1, y: -1, w: -1, h: -1 };
      let lx = 0, ly = 0, lw = 0, lh = 0;

      if (qrOptions.logoImage) {
        logoImg = await new Promise((resolve) => {
          const img = new Image();
          img.crossOrigin = "Anonymous";
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = qrOptions.logoImage as string;
        });

        if (logoImg) {
          const logoScale = qrOptions.logoPadding ? qrOptions.logoPadding : 0.25;
          lw = targetSize * logoScale;
          lh = (logoImg.height / logoImg.width) * lw;
          lx = (targetSize - lw) / 2;
          ly = (targetSize - lh) / 2;

          const logoMargin = scale * 1.5;
          logoBounds = {
            x: lx - logoMargin,
            y: ly - logoMargin,
            w: lw + logoMargin * 2,
            h: lh + logoMargin * 2
          };
        }
      }

      const isEye = (x: number, y: number, s: number) => {
        return (x < 7 && y < 7) || (x > s - 8 && y < 7) || (x < 7 && y > s - 8);
      };

      let bodyPaths = [];
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
           const isDark = modules.data[row * size + col];
           if (isDark && !isEye(col, row, size)) {
             const x = (col + margin) * scale;
             const y = (row + margin) * scale;
             const w = scale;
             const h = scale;
             const centerX = x + w / 2;
             const centerY = y + h / 2;
             
             if (logoImg && centerX > logoBounds.x && centerX < logoBounds.x + logoBounds.w && centerY > logoBounds.y && centerY < logoBounds.y + logoBounds.h) {
                continue;
             }

             const r = w / 2;
             
             if (qrOptions.bodyStyle === 'dots') {
               bodyPaths.push(`<circle cx="${centerX}" cy="${centerY}" r="${r * 0.85}" />`);
             } else if (qrOptions.bodyStyle === 'rounded') {
               bodyPaths.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * 0.35}" />`);
             } else if (qrOptions.bodyStyle === 'diamond') {
               bodyPaths.push(`<polygon points="${centerX},${y} ${x+w},${centerY} ${centerX},${y+h} ${x},${centerY}" />`);
             } else if (qrOptions.bodyStyle === 'leaf') {
               bodyPaths.push(`<path d="M ${x+r} ${y} L ${x+w} ${y} L ${x+w} ${y+h-r} A ${r} ${r} 0 0 1 ${x+w-r} ${y+h} L ${x} ${y+h} L ${x} ${y+r} A ${r} ${r} 0 0 1 ${x+r} ${y} Z" />`);
             } else if (qrOptions.bodyStyle === 'star') {
               bodyPaths.push(`<path d="M ${centerX} ${y} L ${x + w * 0.65} ${centerY - h * 0.15} L ${x + w} ${centerY} L ${x + w * 0.65} ${centerY + h * 0.15} L ${centerX} ${y + h} L ${x + w * 0.35} ${centerY + h * 0.15} L ${x} ${centerY} L ${x + w * 0.35} ${centerY - h * 0.15} Z" />`);
             } else if (qrOptions.bodyStyle === 'cross') {
               bodyPaths.push(`<path d="M ${x + w * 0.2} ${y} h ${w * 0.6} v ${h * 0.2} h ${w * 0.2} v ${h * 0.6} h -${w * 0.2} v ${h * 0.2} h -${w * 0.6} v -${h * 0.2} h -${w * 0.2} v -${h * 0.6} h ${w * 0.2} z" />`);
             } else {
               bodyPaths.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" />`);
             }
           }
        }
      }
      qrShapes.push(`<g fill="${darkFillStyleSVG}">${bodyPaths.join('')}</g>`);

      const drawSVGEditEye = (colOffset: number, rowOffset: number) => {
        const x = (colOffset + margin) * scale;
        const y = (rowOffset + margin) * scale;
        const w = 7 * scale;
        const h = 7 * scale;
        const eyeColorSVG = qrOptions.eyeColor || darkFillStyleSVG;
        
        let frameShape = '';
        if (qrOptions.eyeFrameStyle === 'dots') {
           frameShape = `<circle cx="${x + w/2}" cy="${y + h/2}" r="${(w - scale)/2}" fill="none" stroke="${eyeColorSVG}" stroke-width="${scale}" />`;
        } else if (qrOptions.eyeFrameStyle === 'rounded') {
           frameShape = `<rect x="${x + scale/2}" y="${y + scale/2}" width="${w - scale}" height="${h - scale}" rx="${w * 0.2}" fill="none" stroke="${eyeColorSVG}" stroke-width="${scale}" />`;
        } else if (qrOptions.eyeFrameStyle === 'leaf') {
           const r = w * 0.4;
           frameShape = `<path d="M ${x + scale/2 + r} ${y + scale/2} L ${x + w - scale/2} ${y + scale/2} L ${x + w - scale/2} ${y + h - scale/2 - r} A ${r} ${r} 0 0 1 ${x + w - scale/2 - r} ${y + h - scale/2} L ${x + scale/2} ${y + h - scale/2} L ${x + scale/2} ${y + scale/2 + r} A ${r} ${r} 0 0 1 ${x + scale/2 + r} ${y + scale/2} Z" fill="none" stroke="${eyeColorSVG}" stroke-width="${scale}" stroke-linejoin="round" />`;
        } else {
           frameShape = `<rect x="${x + scale/2}" y="${y + scale/2}" width="${w - scale}" height="${h - scale}" fill="none" stroke="${eyeColorSVG}" stroke-width="${scale}" />`;
        }
        qrShapes.push(frameShape);

        const bx = x + 2 * scale;
        const by = y + 2 * scale;
        const bw = 3 * scale;
        const bh = 3 * scale;

        const fillStyle = qrOptions.eyeBallGradient ? `url(#eye-grad)` : eyeColorSVG;

        let ballShape = '';
        if (qrOptions.eyeBallStyle === 'dots') {
          ballShape = `<circle cx="${bx + bw/2}" cy="${by + bh/2}" r="${(bw/2) * 0.9}" fill="${fillStyle}" />`;
        } else if (qrOptions.eyeBallStyle === 'rounded') {
          ballShape = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="${bw * 0.25}" fill="${fillStyle}" />`;
        } else if (qrOptions.eyeBallStyle === 'leaf') {
           const r = bw * 0.4;
           ballShape = `<path d="M ${bx + r} ${by} L ${bx + bw} ${by} L ${bx + bw} ${by + bh - r} A ${r} ${r} 0 0 1 ${bx + bw - r} ${by + bh} L ${bx} ${by + bh} L ${bx} ${by + r} A ${r} ${r} 0 0 1 ${bx + r} ${by} Z" fill="${fillStyle}" />`;
        } else {
          ballShape = `<rect x="${bx}" y="${by}" width="${bw + 0.5}" height="${bh + 0.5}" fill="${fillStyle}" />`;
        }
        qrShapes.push(ballShape);
      };

      drawSVGEditEye(0, 0);
      drawSVGEditEye(size - 7, 0);
      drawSVGEditEye(0, size - 7);

      if (logoImg) {
        qrShapes.push(`<image href="${qrOptions.logoImage}" xlink:href="${qrOptions.logoImage}" x="${lx}" y="${ly}" width="${lw}" height="${lh}" />`);
      }

      const qrGroup = `<g id="qr-code" transform="translate(${qrOffsetX}, ${qrOffsetY})">
        ${qrOptions.transparentBg ? '' : `<rect x="0" y="0" width="${targetSize}" height="${targetSize}" fill="${qrOptions.lightColor}" />`}
        ${qrShapes.join('\n')}
      </g>`;
      
      svgElements.push(qrGroup);

      const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${outW} ${outH}" width="${outW}" height="${outH}">
  ${defs.length > 0 ? `<defs>${defs.join('\n')}</defs>` : ''}
  ${svgElements.join('\n')}
</svg>`;

      return svgContent;
    } catch (e) {
      console.error(e);
      return null;
    }
  };

  const generateCombinedImage = async (dataStr: string = qrData, format: 'image/png' | 'image/jpeg' | 'image/webp' = 'image/png'): Promise<string | null> => {
    if (!dataStr) return null;
    
    if (!selectedTemplate) {
      return new Promise(async (resolve) => {
        const defaultSize = 800;
        const canvas = document.createElement('canvas');
        if (await drawQRToCanvas(canvas, defaultSize, dataStr)) {
          if (format === 'image/jpeg') {
            const tempCtx = canvas.getContext('2d');
            tempCtx!.globalCompositeOperation = 'destination-over';
            tempCtx!.fillStyle = '#ffffff';
            tempCtx!.fillRect(0, 0, canvas.width, canvas.height);
          }
          resolve(canvas.toDataURL(format, 1.0));
        } else {
          resolve(null);
        }
      });
    }

    return new Promise((resolve) => {
      const templateImg = new Image();
      templateImg.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = selectedTemplate.width;
        canvas.height = selectedTemplate.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);

        // Draw template background
        if (format === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(templateImg, 0, 0, canvas.width, canvas.height);

        // Generate QR code data
        const qrCanvas = document.createElement('canvas');
        if (await drawQRToCanvas(qrCanvas, selectedTemplate.qrSize, dataStr)) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          
          // Draw QR code onto the canvas at the specified location
          ctx.drawImage(qrCanvas, selectedTemplate.qrX, selectedTemplate.qrY, selectedTemplate.qrSize, selectedTemplate.qrSize);
          resolve(canvas.toDataURL(format, 1.0));
        } else {
          resolve(null);
        }
      };
      templateImg.crossOrigin = "anonymous";
      (async () => {
        let src = selectedTemplate.imageSrc;
        if (src.includes("drive.google.com/uc?id=")) {
          try {
            const fileId = new URL(src).searchParams.get("id");
            if (fileId) {
              const b64 = await fetchDriveFileBase64(fileId);
              if (b64) src = b64;
            }
          } catch (e) {}
        }
        templateImg.src = src;
      })();
    });
  };

  const generatePreview = async () => {
    if (!qrData) {
      setPreviewSrc(null);
      return;
    }
    const result = await generateCombinedImage();
    if (result) setPreviewSrc(result);
  };

  const addToHistory = () => {
    if (qrData) {
      saveHistory({ data: qrData, type: qrInputType, qrOptions, appLogo, previewUrl: previewSrc || undefined });
    }
  };

  const handleDownload = async (format: 'png' | 'jpeg' | 'webp' = 'png') => {
    if (qrInputType === 'bulk') {
      const items = bulkText.split('\n').filter(s => s.trim().length > 0);
      if (items.length === 0) return;
      
      setIsGenerating(true);
      toast.loading('កំពុងបង្កើត QR Code ច្រើន... (Generating bulk QR codes...)', { id: 'bulk-gen' });

      try {
        const zip = new JSZip();
        for (let i = 0; i < items.length; i++) {
          const itemText = items[i].trim();
          const resultUrl = await generateCombinedImage(itemText, `image/${format}`);
          if (resultUrl) {
            const base64Data = resultUrl.split(',')[1];
            zip.file(`QR_${i + 1}.${format}`, base64Data, { base64: true });
          }
        }
        
        const content = await zip.generateAsync({ type: 'blob' });
        saveAs(content, `Bulk_QRs_${Date.now()}.zip`);
        toast.success('ទាញយករូបភាពបានជោគជ័យ (Bulk downloaded successfully)', { id: 'bulk-gen' });
        addToHistory();
      } catch (error) {
        console.error(error);
        toast.error('មានបញ្ហាក្នុងការបង្កើត (Error generating bulk QR codes)', { id: 'bulk-gen' });
      } finally {
        setIsGenerating(false);
      }
      return;
    }

    if (!qrData) return;
    setIsGenerating(true);
    const resultUrl = await generateCombinedImage(qrData, `image/${format}`);
    
    if (resultUrl) {
      const a = document.createElement('a');
      a.href = resultUrl;
      const fileName = selectedTemplate && selectedTemplate.name ? String(selectedTemplate.name).replace(/\s+/g, '_') : 'Default';
      a.download = `QR_${fileName}_${Date.now()}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success(`ទាញយករូបភាពបានជោគជ័យ (${format.toUpperCase()} downloaded successfully)`);
      addToHistory();
    } else {
      toast.error('មានបញ្ហាពេលទាញយក (Failed to download)');
    }
    setIsGenerating(false);
  };

  const handleDownloadPdf = async () => {
    if (qrInputType === 'bulk') {
      const items = bulkText.split('\n').filter(s => s.trim().length > 0);
      if (items.length === 0) return;
      
      setIsGenerating(true);
      toast.loading('Generating bulk PDFs in ZIP...', { id: 'bulk-pdf' });

      try {
        const zip = new JSZip();
        for (let i = 0; i < items.length; i++) {
          const itemText = items[i].trim();
          const resultUrl = await generateCombinedImage(itemText, 'image/png');
          if (resultUrl) {
            const pdf = new jsPDF({
              orientation: 'portrait',
              unit: 'mm',
              format: 'a4'
            });
            // Center the QR in A4 (210 x 297 mm)
            // Let's make QR code 100x100mm
            pdf.addImage(resultUrl, 'PNG', 55, 50, 100, 100);
            pdf.setFontSize(14);
            pdf.text(itemText.substring(0, 50) + (itemText.length > 50 ? '...' : ''), 105, 160, { align: 'center' });
            
            const pdfBlob = pdf.output('blob');
            zip.file(`QR_${i + 1}.pdf`, pdfBlob);
          }
        }
        
        const content = await zip.generateAsync({ type: 'blob' });
        saveAs(content, `Bulk_QRs_PDF_${Date.now()}.zip`);
        toast.success('បានទាញយករួចរាល់!', { id: 'bulk-pdf' });
      } catch (err) {
        console.error(err);
        toast.error('មានបញ្ហាក្នុងការបង្កើត PDF!', { id: 'bulk-pdf' });
      }
      setIsGenerating(false);
      return;
    }

    if (!qrData) return;
    setIsGenerating(true);
    const resultUrl = await generateCombinedImage(qrData, 'image/png');
    
    if (resultUrl) {
      try {
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4'
        });
        
        // Add QR Image (100x100mm) centered on top half
        pdf.addImage(resultUrl, 'PNG', 55, 50, 100, 100);
        
        // Add some descriptive text below
        pdf.setFontSize(16);
        pdf.setTextColor(40, 40, 40);
        
        let displayTitle = 'Scan QR Code';
        if (qrInputType === 'paypal') displayTitle = 'Scan to Pay';
        if (qrInputType === 'zoom') displayTitle = 'Scan to Join Meeting';
        if (qrInputType === 'wifi') displayTitle = 'Scan to Connect Wi-Fi';
        
        pdf.text(displayTitle, 105, 165, { align: 'center' });
        
        pdf.setFontSize(10);
        pdf.setTextColor(100, 100, 100);
        const shortData = qrData.length > 60 ? qrData.substring(0, 60) + '...' : qrData;
        pdf.text(shortData, 105, 175, { align: 'center' });
        
        pdf.save(`EasyQR_Print_${Date.now()}.pdf`);
        toast.success('បានទាញយករួចរាល់! (Downloaded)', {
          style: { background: '#10b981', color: '#fff' },
        });
      } catch (err) {
        console.error(err);
        toast.error('មានបញ្ហាក្នុងការបង្កើត PDF');
      }
    }
    setIsGenerating(false);
  };

  const handleDownloadSvg = async () => {
    if (qrInputType === 'bulk') {
      const items = bulkText.split('\n').filter(s => s.trim().length > 0);
      if (items.length === 0) return;
      
      setIsGenerating(true);
      toast.loading('កំពុងបង្កើត SVG ច្រើន... (Generating bulk SVGs...)', { id: 'bulk-svg' });

      try {
        const zip = new JSZip();
        for (let i = 0; i < items.length; i++) {
          const itemText = items[i].trim();
          const svgContent = await generateCombinedSVG(itemText);
          if (svgContent) {
            zip.file(`QR_${i + 1}.svg`, svgContent);
          }
        }
        
        const content = await zip.generateAsync({ type: 'blob' });
        saveAs(content, `Bulk_QRs_${Date.now()}.zip`);
        toast.success('ទាញយក ZIP ជោគជ័យ (Bulk SVGs downloaded inside ZIP)', { id: 'bulk-svg' });
        addToHistory();
      } catch (error) {
        console.error(error);
        toast.error('មានបញ្ហាក្នុងការបង្កើត (Error generating bulk SVG)', { id: 'bulk-svg' });
      } finally {
        setIsGenerating(false);
      }
      return;
    }

    if (!qrData) return;
    setIsGenerating(true);
    const svgContent = await generateCombinedSVG(qrData);
    
    if (svgContent) {
      try {
        const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const fileName = selectedTemplate && selectedTemplate.name ? String(selectedTemplate.name).replace(/\s+/g, '_') : 'Default';
        a.download = `QR_${fileName}_${Date.now()}.svg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        toast.success('ទាញយក SVG បានជោគជ័យ (SVG downloaded successfully)');
        addToHistory();
      } catch (e) {
        console.error(e);
        toast.error('មានបញ្ហាពេលទាញយក SVG (Failed to download SVG)');
      }
    } else {
      toast.error('មានបញ្ហាពេលទាញយក (Failed to download)');
    }
    setIsGenerating(false);
  };

  const handleShare = async () => {
    if (!previewSrc || isGenerating) return;
    try {
      const res = await fetch(previewSrc);
      const blob = await res.blob();
      const file = new File([blob], 'qrcode.png', { type: 'image/png' });
      
      if (navigator.share) {
        await navigator.share({
          title: 'QR Code',
          text: 'Here is my QR Code created with EasyQR',
          files: [file]
        });
        addToHistory();
      } else {
        toast.error('មុខងារចែករំលែកមិនដំណើរការលើកម្មវិធីរុករកនេះទេ (Share not supported)');
      }
    } catch (err) {
      console.error('Failed to share', err);
      toast.error('មិនអាចចែករំលែកបានទេ (Failed to share)');
    }
  };

  const handleCopyImage = async () => {
    if (!previewSrc || isGenerating) return;
    try {
      const res = await fetch(previewSrc);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      toast.success('ចម្លងរូបភាពបានជោគជ័យ (Image copied successfully)');
      addToHistory();
    } catch (err) {
      console.error('Failed to copy image', err);
      toast.error('មិនអាចចម្លងរួបរូបភាពបានទេ (Failed to copy image)');
    }
  };

  const [showSavePresetModal, setShowSavePresetModal] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');

  const handleSavePresetLocal = () => {
    setPresetNameInput('');
    setShowSavePresetModal(true);
  };

  const confirmSavePreset = async () => {
    if (presetNameInput.trim()) {
      await savePreset({ name: presetNameInput.trim(), qrOptions, appLogo, previewUrl: previewSrc || undefined });
      toast.success("បានរក្សាទុកការរចនា (Design preset saved)");
      setShowSavePresetModal(false);
    } else {
      toast.error("សូមបញ្ចូលឈ្មោះ (Please enter a name)");
    }
  };

  return (
    <div className="flat-panel p-6 md:p-8 max-w-[1400px] mx-auto w-full animate-in fade-in zoom-in-95 duration-300">
      <div className="flex justify-between items-center mb-6 md:mb-8 border-b border-neutral-800 pb-4">
        <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
          <div className="bg-gradient-to-br from-cyan-500 to-blue-600 p-2 md:p-2.5 rounded-xl shadow-lg shadow-cyan-500/20 overflow-hidden flex items-center justify-center">
            {appLogo ? (
              <img src={appLogo} alt="EasyQR" className="w-5 h-5 md:w-6 md:h-6 object-contain" />
            ) : (
              <QrCode className="w-5 h-5 md:w-6 md:h-6 text-white" />
            )}
          </div>
          <span className="font-sans">EasyQR</span>
        </h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowScanner(true)} className="flat-button !px-3 !py-3 flex items-center justify-center text-slate-300 hover:text-white" title="ស្កេន (Scan QR)">
            <ScanLine className="w-5 h-5 flex-shrink-0" />
            <span className="ml-2 hidden sm:inline text-xs font-bold uppercase">Scan</span>
          </button>
          <button onClick={() => setShowLibrary(true)} className="flat-button !px-3 !py-3 flex items-center justify-center text-slate-300 hover:text-white" title="បណ្ណាល័យ (History & Presets)">
            <Library className="w-5 h-5 flex-shrink-0" />
            <span className="ml-2 hidden sm:inline text-xs font-bold uppercase">Library</span>
          </button>
          <button onClick={onOpenAdmin} className="flat-button !px-3 !py-3 flex items-center justify-center text-slate-300 hover:text-white" title="ការកំណត់ (Admin Settings)">
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        
        {/* Left Column: Input + Content */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flat-panel border-neutral-800 bg-[#0c0c0c] border border-neutral-800/50 flex flex-col relative z-10 w-full overflow-hidden transition-all duration-300">
            <button 
              onClick={() => setOpenPanel(openPanel === 'type-data' ? 'none' : 'type-data')}
              className="w-full flex items-center justify-between p-5 bg-transparent hover:bg-neutral-800/30 transition-colors focus:outline-none"
            >
              <h3 className="text-sm font-bold text-slate-300 uppercase flex items-center gap-2 m-0">
                <FileText className="w-4 h-4 text-primary" /> ប្រភេទ (Type) & ទិន្នន័យ (Data)
              </h3>
              <ChevronDown className={cn("w-5 h-5 text-neutral-400 transition-transform duration-300", openPanel === 'type-data' ? "rotate-180" : "")} />
            </button>
            <div className={cn("w-full transition-all duration-300 ease-in-out border-t border-neutral-800/50", openPanel === 'type-data' ? "max-h-[3000px] opacity-100 p-6 pointer-events-auto" : "max-h-0 opacity-0 p-0 border-transparent overflow-hidden pointer-events-none")}>
              <div className="space-y-4">
                <div className="grid grid-cols-3 sm:grid-cols-4 bg-[#141414] border border-neutral-800/50 p-1 rounded-lg gap-1">
              {appQrTypes.filter(t => t.visible).map((typeConfig) => (
                <button
                  key={typeConfig.id}
                  onClick={() => {
                    setQrInputType(typeConfig.id);
                    if (typeConfig.id === 'vcard' || typeConfig.id === 'contact' || typeConfig.id === 'mecard') {
                      setQrOptions(prev => ({...prev, errorCorrectionLevel: 'L'}));
                    }
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 py-2 px-1 text-xs font-bold rounded transition-all min-h-[60px]", 
                    qrInputType === typeConfig.id ? "bg-primary/20 text-primary shadow-sm" : "text-neutral-400 hover:bg-[#141414]"
                  )}
                >
                  {getIconForType(typeConfig.type)} 
                  <span className="text-[10px] leading-tight text-center">{typeConfig.label}</span>
                </button>
              ))}
            </div>

            <div className="bg-[#141414] border border-neutral-800/50 p-4 rounded-xl border border-neutral-800 space-y-3">
              {qrInputType === 'url' && (
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold text-slate-500">Website URL</label>
                  <input 
                    type="url"
                    value={urlData}
                    onChange={(e) => setUrlData(e.target.value)}
                    className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                    placeholder="https://example.com"
                  />
                </div>
              )}

              {qrInputType === 'text' && (
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold text-slate-500">Text Content</label>
                  <textarea 
                    value={textData}
                    onChange={(e) => setTextData(e.target.value)}
                    className="flat-input w-full p-3 text-sm bg-[#1a1a1a] resize-none h-[100px]"
                    placeholder="Enter any text here..."
                  />
                </div>
              )}

              {qrInputType === 'aba_pay' && (
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold text-slate-500">តំណភ្ជាប់ KHQR</label>
                  <input 
                    type="text" 
                    value={textData}
                    onChange={(e) => setTextData(e.target.value)}
                    className="flat-input w-full p-3 text-sm font-mono h-12"
                    placeholder="បញ្ជាក់៖ ប្រើប្រាស់តំណភ្ជាប់ KHQR ដូចជា aba://... ឬ https://link.payway..."
                  />
                </div>
              )}

              {qrInputType === 'bulk' && (
                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-r from-purple-900/20 to-fuchsia-900/20 rounded-2xl border border-purple-500/20 mb-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-purple-500/20 flex flex-shrink-0 items-center justify-center border border-purple-500/30">
                      <Copy className="w-6 h-6 text-purple-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-purple-400">Pro Bulk Generation</h3>
                      <p className="text-xs text-slate-400 mt-1">បង្កើតម្ដងរយម៉ឺនកូដ (Generate massive volumes of QRs via lines or CSV data)</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">ទិន្នន័យ (មួយជួរ=មួយកូដ) / Bulk Data</label>
                      <span className="text-[10px] bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full font-mono font-bold border border-purple-500/20">{bulkText.split('\n').filter(s=>s.trim().length>0).length} ITEMS DETECTED</span>
                    </div>
                    <textarea 
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] resize-none h-[220px] font-mono leading-relaxed focus:ring-purple-500/50"
                      placeholder="https://example.com/id=1001&#10;https://example.com/id=1002&#10;UID-99521"
                    />
                    <p className="text-[10px] text-neutral-400">Preview shows the first item. Clicking "Download CSV/ZIP" will process all entries in background and pack them into a zip file.</p>
                  </div>
                </div>
              )}

              {qrInputType === 'wifi' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Network Name (SSID)</label>
                    <input 
                      type="text"
                      value={wifiSsid}
                      onChange={(e) => setWifiSsid(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="MyWiFiNetwork"
                    />
                  </div>
                  {wifiEncryption !== 'nopass' && (
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">Password</label>
                      <input 
                        type="password"
                        value={wifiPassword}
                        onChange={(e) => setWifiPassword(e.target.value)}
                        className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                        placeholder="••••••••"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1.5">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">Security</label>
                      <select 
                        value={wifiEncryption} 
                        onChange={e => setWifiEncryption(e.target.value as any)} 
                        className="flat-input w-full py-2.5 px-3 text-xs appearance-none bg-[#1a1a1a] cursor-pointer h-[38px]"
                      >
                        <option value="WPA">WPA/WPA2</option>
                        <option value="WEP">WEP</option>
                        <option value="nopass">None</option>
                      </select>
                    </div>
                    <div className="space-y-1.5 flex flex-col justify-end">
                      <label className="flex items-center gap-2 cursor-pointer h-[38px] px-2 mb-0.5">
                        <input type="checkbox" checked={wifiHidden} onChange={e => setWifiHidden(e.target.checked)} className="rounded border-neutral-700 bg-[#1a1a1a] text-primary focus:ring-primary/50" />
                        <span className="text-xs font-bold text-neutral-400">Hidden Network</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {qrInputType === 'phone' && (
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold text-slate-500">Phone Number</label>
                  <input 
                    type="tel"
                    value={phoneData}
                    onChange={(e) => setPhoneData(e.target.value)}
                    className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                    placeholder="+1234567890"
                  />
                </div>
              )}

              {qrInputType === 'email' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Email Address</label>
                    <input 
                      type="email"
                      value={emailAddress}
                      onChange={(e) => setEmailAddress(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="user@example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Subject</label>
                    <input 
                      type="text"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="Optional"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Message</label>
                    <textarea 
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] resize-none h-[80px]"
                      placeholder="Optional"
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'sms' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Phone Number</label>
                    <input 
                      type="tel"
                      value={smsPhone}
                      onChange={(e) => setSmsPhone(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="+1234567890"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Message</label>
                    <textarea 
                      value={smsMessage}
                      onChange={(e) => setSmsMessage(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] resize-none h-[100px]"
                      placeholder="Optional"
                    />
                  </div>
                </div>
              )}

              {(qrInputType === 'vcard' || qrInputType === 'contact' || qrInputType === 'mecard') && (
                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-r from-primary/15 to-secondary/10 rounded-2xl border border-primary/20 mb-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary/20 flex flex-shrink-0 items-center justify-center border border-primary/30">
                      <Contact className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-primary">{qrInputType === 'mecard' ? 'Lite Contact (MECARD)' : 'Custom vCard Pro'}</h3>
                      <p className="text-xs text-slate-400 mt-1">{qrInputType === 'mecard' ? 'នាមប័ណ្ណឌីជីថលបែបស្រាល ដើរលឿន (Lightweight for easy scanning)' : 'នាមប័ណ្ណឌីជីថលបែបអាជីព (Professional Digital Business Card)'}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">ឈ្មោះ / First Name</label>
                      <input 
                        type="text"
                        value={vcardFirstName}
                        onChange={(e) => setVcardFirstName(e.target.value)}
                        className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                        placeholder="John"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">ត្រកូល / Last Name</label>
                      <input 
                        type="text"
                        value={vcardLastName}
                        onChange={(e) => setVcardLastName(e.target.value)}
                        className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                        placeholder="Doe"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">ក្រុមហ៊ុន / Organization</label>
                      <input 
                        type="text"
                        value={vcardOrg}
                        onChange={(e) => setVcardOrg(e.target.value)}
                        className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                        placeholder="Company Inc."
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">តួនាទី / Job Title</label>
                      <input 
                        type="text"
                        value={vcardTitle}
                        onChange={(e) => setVcardTitle(e.target.value)}
                        className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                        placeholder="CEO / Manager"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">ទូរស័ព្ទ / Phone</label>
                      <input 
                        type="tel"
                        value={vcardPhone}
                        onChange={(e) => setVcardPhone(e.target.value)}
                        className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                        placeholder="+1234567890"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">អ៊ីមែល / Email</label>
                      <input 
                        type="email"
                        value={vcardEmail}
                        onChange={(e) => setVcardEmail(e.target.value)}
                        className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                        placeholder="john@example.com"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">គេហទំព័រ / Website</label>
                    <input 
                      type="url"
                      value={vcardWebsite}
                      onChange={(e) => setVcardWebsite(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="https://example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">អាសយដ្ឋាន / Address</label>
                    <textarea 
                      value={vcardAddress}
                      onChange={(e) => setVcardAddress(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] min-h-[60px] resize-y"
                      placeholder="Street, City, State, ZIP..."
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">ចំណាំ / Note (Bio)</label>
                    <textarea 
                      value={vcardNote}
                      onChange={(e) => setVcardNote(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] min-h-[60px] resize-y"
                      placeholder="A short professional bio..."
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'crypto' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Coin</label>
                    <select 
                      value={cryptoCoin}
                      onChange={e => setCryptoCoin(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                    >
                      <option value="bitcoin">Bitcoin (BTC)</option>
                      <option value="ethereum">Ethereum (ETH)</option>
                      <option value="litecoin">Litecoin (LTC)</option>
                      <option value="dash">Dash</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Wallet Address</label>
                    <input 
                      type="text"
                      value={cryptoAddress}
                      onChange={(e) => setCryptoAddress(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Amount (Optional)</label>
                    <input 
                      type="number"
                      step="any"
                      value={cryptoAmount}
                      onChange={(e) => setCryptoAmount(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="0.05"
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'location' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Google Maps Link (ឬ geo:URI)</label>
                    <div className="flex gap-2">
                      <input 
                        type="url"
                        value={locationUrl}
                        onChange={(e) => setLocationUrl(e.target.value)}
                        className="flat-input flex-1 p-3 text-sm bg-[#1a1a1a] h-[46px]"
                        placeholder="https://maps.google.com/..."
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">ជ្រើសរើសទីតាំងលើផែនទី (Pick from Map)</label>
                    <div className="h-[250px] rounded-xl overflow-hidden border border-neutral-800 relative z-0 group">
                      
                      {/* Search Bar Overlay */}
                      <div className="absolute top-2 left-12 right-2 z-[400]">
                        <form 
                          className="flex shadow-md bg-white rounded-lg overflow-hidden border border-slate-200"
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const query = (e.target as any).elements.search.value;
                            if (query.trim()) {
                              try {
                                const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`);
                                const data = await res.json();
                                if (data && data.length > 0) {
                                  const lat = parseFloat(data[0].lat);
                                  const lng = parseFloat(data[0].lon);
                                  setMapPos([lat, lng]);
                                  setLocationUrl(`https://www.google.com/maps?q=${lat},${lng}`);
                                } else {
                                  toast.error("រកមិនឃើញទីតាំងនេះទេ");
                                }
                              } catch (err) {
                                toast.error("មានបញ្ហាក្នុងការស្វែងរក");
                              }
                            }
                          }}
                        >
                          <input 
                            name="search"
                            type="text" 
                            placeholder="ស្វែងរកទីតាំង (Search place)..." 
                            className="flex-1 px-3 py-2 text-sm text-slate-900 outline-none w-full"
                          />
                          <button type="submit" className="px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors">
                            <Search className="w-4 h-4" />
                          </button>
                        </form>
                      </div>

                      {/* Current Location Button Overlay */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          if ("geolocation" in navigator) {
                            toast.loading("កំពុងទាញយកទីតាំង...", { id: "geo" });
                            navigator.geolocation.getCurrentPosition((position) => {
                              const lat = position.coords.latitude;
                              const lng = position.coords.longitude;
                              setMapPos([lat, lng]);
                              setLocationUrl(`https://www.google.com/maps?q=${lat},${lng}`);
                              toast.success("ទីតាំងជោគជ័យ", { id: "geo" });
                            }, (err) => {
                              toast.error("មិនអាចយកទីតាំងបានទេ", { id: "geo" });
                            });
                          }
                        }}
                        className="absolute bottom-4 right-4 z-[400] bg-white p-2.5 rounded-xl shadow-lg border border-slate-200 text-blue-600 hover:bg-slate-50 transition-colors"
                        title="My Location"
                      >
                        <Navigation className="w-5 h-5" />
                      </button>

                      <MapContainer center={mapPos || [11.5564, 104.9282]} zoom={13} style={{ height: "100%", width: "100%" }} zoomControl={true}>
                        <TileLayer
                          url="https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
                          attribution='&copy; Google Maps'
                          maxZoom={20}
                        />
                        <MapController center={mapPos} />
                        <LocationPicker 
                          onLocationSelect={(lat, lng) => {
                            setMapPos([lat, lng]);
                            setLocationUrl(`https://www.google.com/maps?q=${lat},${lng}`);
                          }} 
                        />
                        {mapPos && <Marker position={mapPos} />}
                      </MapContainer>
                    </div>
                  </div>
                </div>
              )}

              {qrInputType === 'event' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Event Title</label>
                    <input 
                      type="text"
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="Meeting..."
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">Start Time</label>
                      <input 
                        type="datetime-local"
                        value={eventStart}
                        onChange={(e) => setEventStart(e.target.value)}
                        className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">End Time</label>
                      <input 
                        type="datetime-local"
                        value={eventEnd}
                        onChange={(e) => setEventEnd(e.target.value)}
                        className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Location</label>
                    <input 
                      type="text"
                      value={eventLocation}
                      onChange={(e) => setEventLocation(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="Online..."
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'whatsapp' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Phone Number (with Country Code)</label>
                    <input 
                      type="text"
                      value={waPhone}
                      onChange={(e) => setWaPhone(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="+1234567890"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Pre-filled Message (Optional)</label>
                    <textarea 
                      value={waText}
                      onChange={(e) => setWaText(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] min-h-[80px] resize-none"
                      placeholder="Hello..."
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'telegram' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Telegram Username</label>
                    <input 
                      type="text"
                      value={tgUsername}
                      onChange={(e) => setTgUsername(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="@username"
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'facebook' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Facebook URL</label>
                    <input 
                      type="url"
                      value={fbUrl}
                      onChange={(e) => setFbUrl(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="https://facebook.com/..."
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'youtube' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">YouTube Video/Channel URL</label>
                    <input 
                      type="url"
                      value={ytUrl}
                      onChange={(e) => setYtUrl(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="https://youtube.com/..."
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'instagram' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Instagram Username</label>
                    <input 
                      type="text"
                      value={igUsername}
                      onChange={(e) => setIgUsername(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="@username"
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'appstore' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">App Store or Play Store Link</label>
                    <input 
                      type="url"
                      value={appStoreUrl}
                      onChange={(e) => setAppStoreUrl(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="https://apps.apple.com/..."
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'tiktok' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">TikTok Username or Link</label>
                    <div className="flex bg-[#1a1a1a] rounded-lg border border-neutral-800/50 hover:border-neutral-700 transition-colors overflow-hidden">
                      <div className="bg-[#141414] px-3 py-3 border-r border-neutral-800/50 flex items-center justify-center text-neutral-500">
                        <Music className="w-4 h-4" />
                      </div>
                      <input 
                        type="text"
                        value={tiktokUsername}
                        onChange={(e) => setTiktokUsername(e.target.value)}
                        className="bg-transparent w-full p-3 text-sm outline-none"
                        placeholder="username or link"
                      />
                    </div>
                  </div>
                </div>
              )}

              {qrInputType === 'linkedin' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">LinkedIn Profile URL</label>
                    <div className="flex bg-[#1a1a1a] rounded-lg border border-neutral-800/50 hover:border-neutral-700 transition-colors overflow-hidden">
                      <div className="bg-[#141414] px-3 py-3 border-r border-neutral-800/50 flex items-center justify-center text-neutral-500">
                        <Linkedin className="w-4 h-4" />
                      </div>
                      <input 
                        type="url"
                        value={linkedinUrl}
                        onChange={(e) => setLinkedinUrl(e.target.value)}
                        className="bg-transparent w-full p-3 text-sm outline-none"
                        placeholder="https://www.linkedin.com/in/..."
                      />
                    </div>
                  </div>
                </div>
              )}

              {qrInputType === 'x_twitter' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">X (Twitter) Username or Link</label>
                    <div className="flex bg-[#1a1a1a] rounded-lg border border-neutral-800/50 hover:border-neutral-700 transition-colors overflow-hidden">
                      <div className="bg-[#141414] px-3 py-3 border-r border-neutral-800/50 flex items-center justify-center text-neutral-500">
                        <Twitter className="w-4 h-4" />
                      </div>
                      <input 
                        type="text"
                        value={xUsername}
                        onChange={(e) => setXUsername(e.target.value)}
                        className="bg-transparent w-full p-3 text-sm outline-none"
                        placeholder="username or link"
                      />
                    </div>
                  </div>
                </div>
              )}

              {qrInputType === 'spotify' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Spotify Link (Track, Playlist, Profile)</label>
                     <div className="flex bg-[#1a1a1a] rounded-lg border border-neutral-800/50 hover:border-neutral-700 transition-colors overflow-hidden">
                      <div className="bg-[#141414] px-3 py-3 border-r border-neutral-800/50 flex items-center justify-center text-neutral-500">
                        <Headphones className="w-4 h-4" />
                      </div>
                      <input 
                        type="url"
                        value={spotifyUrl}
                        onChange={(e) => setSpotifyUrl(e.target.value)}
                        className="bg-transparent w-full p-3 text-sm outline-none"
                        placeholder="https://open.spotify.com/..."
                      />
                    </div>
                  </div>
                </div>
              )}

              {qrInputType === 'google_review' && (
                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-r from-orange-900/20 to-amber-900/20 rounded-2xl border border-orange-500/20 mb-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-orange-500/20 flex flex-shrink-0 items-center justify-center border border-orange-500/30">
                      <Star className="w-6 h-6 text-orange-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-orange-400">Google Review Link</h3>
                      <p className="text-xs text-slate-400 mt-1">ភ្ជាប់ទៅកាន់ទំព័រ Review ផ្ទាល់ (Direct to your Google My Business review page)</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Google Review URL</label>
                    <input 
                      type="url"
                      value={googleReviewUrl}
                      onChange={(e) => setGoogleReviewUrl(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="https://g.page/r/..."
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'paypal' && (
                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-r from-blue-900/20 to-indigo-900/20 rounded-2xl border border-blue-500/20 mb-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-blue-500/20 flex flex-shrink-0 items-center justify-center border border-blue-500/30">
                      <Wallet className="w-6 h-6 text-blue-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-blue-400">PayPal Transfer / Request</h3>
                      <p className="text-xs text-slate-400 mt-1">បង្កើត QR សម្រាប់ទទួលប្រាក់តាមរយះ PayPal (PayPal.Me)</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">PayPal Username</label>
                    <div className="flex bg-[#1a1a1a] rounded-lg border border-neutral-800/50 hover:border-neutral-700 transition-colors overflow-hidden">
                      <div className="bg-[#141414] px-3 py-3 border-r border-neutral-800/50 flex items-center justify-center text-neutral-500 text-sm">
                        paypal.me/
                      </div>
                      <input 
                        type="text"
                        value={paypalUsername}
                        onChange={(e) => setPaypalUsername(e.target.value)}
                        className="bg-transparent w-full p-3 text-sm outline-none"
                        placeholder="username"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Amount (Optional)</label>
                    <input 
                      type="number"
                      value={paypalAmount}
                      onChange={(e) => setPaypalAmount(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="e.g. 25.00"
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'zoom' && (
                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-r from-sky-900/20 to-blue-900/20 rounded-2xl border border-sky-500/20 mb-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-sky-500/20 flex flex-shrink-0 items-center justify-center border border-sky-500/30">
                      <Video className="w-6 h-6 text-sky-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-sky-400">Zoom / Meeting URL</h3>
                      <p className="text-xs text-slate-400 mt-1">ភ្ជាប់ទៅកាន់បន្ទប់ប្រជុំអនឡាញ (Join Meeting link)</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Meeting Link</label>
                    <input 
                      type="url"
                      value={zoomUrl}
                      onChange={(e) => setZoomUrl(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="https://zoom.us/j/... or https://meet.google.com/..."
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'discord' && (
                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-r from-indigo-900/20 to-purple-900/20 rounded-2xl border border-indigo-500/20 mb-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-indigo-500/20 flex flex-shrink-0 items-center justify-center border border-indigo-500/30">
                      <Hash className="w-6 h-6 text-indigo-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-indigo-400">Discord Invite</h3>
                      <p className="text-xs text-slate-400 mt-1">Link សម្រាប់ចូលទីតាំង Server រឺ Group Discord</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Discord URL</label>
                    <input 
                      type="url"
                      value={discordUrl}
                      onChange={(e) => setDiscordUrl(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px]"
                      placeholder="https://discord.gg/..."
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'ai_prompt' && (
                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-r from-fuchsia-900/20 to-pink-900/20 rounded-2xl border border-fuchsia-500/20 mb-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-fuchsia-500/20 flex flex-shrink-0 items-center justify-center border border-fuchsia-500/30">
                      <Sparkles className="w-6 h-6 text-fuchsia-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-fuchsia-400">AI Prompt Command</h3>
                      <p className="text-xs text-slate-400 mt-1">ផ្ដល់នូវប្រយោគ Prompt សំរាប់អោយ Scan រួច Copy</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">AI Prompt Text</label>
                    <textarea 
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] min-h-[120px] resize-y"
                      placeholder="e.g. Write a python script to sort an array..."
                    />
                  </div>
                </div>
              )}

              {qrInputType === 'barcode' && (
                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-r from-teal-900/20 to-emerald-900/20 rounded-2xl border border-teal-500/20 mb-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-teal-500/20 flex flex-shrink-0 items-center justify-center border border-teal-500/30">
                      <Barcode className="w-6 h-6 text-teal-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-teal-400">1D Barcode Generator</h3>
                      <p className="text-xs text-slate-400 mt-1">បង្កើតបាកូដសម្រាប់ទំនិញ ឬផលិតផល</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">ទម្រង់បាកូដ / Barcode Format</label>
                    <select
                      value={barcodeFormat}
                      onChange={(e) => setBarcodeFormat(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px] outline-none"
                    >
                      <option value="CODE128">CODE128 (ទូទៅ)</option>
                      <option value="EAN13">EAN-13 (ផលិតផល)</option>
                      <option value="EAN8">EAN-8</option>
                      <option value="UPC">UPC</option>
                      <option value="CODE39">CODE39</option>
                      <option value="ITF14">ITF-14</option>
                      <option value="MSI">MSI</option>
                      <option value="pharmacode">Pharmacode</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">លេខកូដ / Barcode Data</label>
                    <input 
                      type="text"
                      value={barcodeData}
                      onChange={(e) => setBarcodeData(e.target.value)}
                      className="flat-input w-full p-3 text-sm bg-[#1a1a1a] h-[46px] font-mono"
                      placeholder="e.g. 123456789012"
                    />
                  </div>
                </div>
              )}
            </div>
            </div>
            </div>
          </div>

          {/* Middle Column: Design Customization */}
          <div className="flat-panel border-neutral-800 bg-[#0c0c0c] border border-neutral-800/50 flex flex-col mt-4 relative z-10 w-full overflow-hidden transition-all duration-300">
            <button 
              onClick={() => setOpenPanel(openPanel === 'design' ? 'none' : 'design')}
              className="w-full flex items-center justify-between p-5 bg-transparent hover:bg-neutral-800/30 transition-colors focus:outline-none"
            >
              <h3 className="text-sm font-bold text-slate-300 uppercase flex items-center gap-2 m-0">
                <Palette className="w-4 h-4 text-primary" /> រចនា QR / Design Customization
              </h3>
              <ChevronDown className={cn("w-5 h-5 text-neutral-400 transition-transform duration-300", openPanel === 'design' ? "rotate-180" : "")} />
            </button>
            
            <div className={cn("w-full transition-all duration-300 ease-in-out border-t border-neutral-800/50", openPanel === 'design' ? "max-h-[3000px] opacity-100 p-6 pointer-events-auto" : "max-h-0 opacity-0 p-0 border-transparent overflow-hidden pointer-events-none")}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
              <div className="space-y-6">
                <div className="space-y-4">
                  <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider">ពណ៌ Color</label>
                  <div className="grid grid-cols-1 gap-4 bg-[#0f0f0f] p-4 rounded-xl border border-neutral-800/50">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between ml-1">
                        <span className="text-[10px] text-neutral-400">QR Code (Dark Color)</span>
                        <div className="flex items-center gap-2">
                           <span className="text-[10px] text-neutral-400">Gradient</span>
                           <button
                             onClick={() => setQrOptions({...qrOptions, darkGradient: !qrOptions.darkGradient})}
                             className={cn("w-8 h-4 rounded-full transition-colors relative", qrOptions.darkGradient ? "bg-primary" : "bg-neutral-800")}
                           >
                              <span className={cn("absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform", qrOptions.darkGradient && "translate-x-4")}></span>
                           </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex bg-[#1a1a1a] border border-neutral-800 rounded-lg overflow-hidden p-1 hover:border-primary/30 transition-colors">
                          <input type="color" value={qrOptions.darkColor} onChange={e => setQrOptions({...qrOptions, darkColor: e.target.value})} className="w-8 h-8 rounded shrink-0 cursor-pointer border-0 bg-transparent block" />
                          <input type="text" value={qrOptions.darkColor} onChange={e => setQrOptions({...qrOptions, darkColor: e.target.value})} className="bg-transparent text-xs w-full px-2 outline-none uppercase font-mono text-slate-300" />
                        </div>
                        {qrOptions.darkGradient ? (
                          <div className="flex bg-[#1a1a1a] border border-neutral-800 rounded-lg overflow-hidden p-1 hover:border-primary/30 transition-colors">
                            <input type="color" value={qrOptions.darkGradientColor || '#0891b2'} onChange={e => setQrOptions({...qrOptions, darkGradientColor: e.target.value})} className="w-8 h-8 rounded shrink-0 cursor-pointer border-0 bg-transparent block" />
                            <input type="text" value={qrOptions.darkGradientColor || '#0891b2'} onChange={e => setQrOptions({...qrOptions, darkGradientColor: e.target.value})} className="bg-transparent text-xs w-full px-2 outline-none uppercase font-mono text-slate-300" />
                          </div>
                        ) : (
                          <div className="flex bg-[#141414] backdrop-blur-md border border-neutral-800/50 rounded-lg overflow-hidden p-1 opacity-50 cursor-not-allowed">
                            <div className="w-8 h-8 rounded shrink-0 bg-slate-800 pointer-events-none" />
                            <div className="bg-transparent text-xs w-full px-2 flex items-center text-slate-600 font-mono">#------</div>
                          </div>
                        )}
                      </div>
                      {qrOptions.darkGradient && (
                        <div className="mt-2 text-right">
                          <select 
                            value={qrOptions.darkGradientType || 'linear'} 
                            onChange={e => setQrOptions({...qrOptions, darkGradientType: e.target.value as 'linear' | 'radial'})}
                            className="bg-[#1a1a1a] text-xs text-slate-300 border border-neutral-800 rounded p-1 outline-none font-mono"
                          >
                            <option value="linear">Linear</option>
                            <option value="radial">Radial</option>
                          </select>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-2">
                       <div className="space-y-2">
                         <div className="flex items-center justify-between">
                           <span className="text-[10px] text-neutral-400 ml-1">Background (Light)</span>
                           <button
                             onClick={() => setQrOptions({...qrOptions, transparentBg: !qrOptions.transparentBg})}
                             className={cn("w-8 h-4 rounded-full transition-colors relative", qrOptions.transparentBg ? "bg-primary" : "bg-neutral-800")}
                             title="Transparent Background"
                           >
                              <span className={cn("absolute top-[2px] left-[2px] w-3 h-3 bg-white rounded-full transition-transform", qrOptions.transparentBg && "translate-x-4")}></span>
                           </button>
                         </div>
                         <div className={cn("flex bg-[#1a1a1a] border border-neutral-800 rounded-lg overflow-hidden p-1 transition-colors", qrOptions.transparentBg ? "opacity-50 pointer-events-none" : "hover:border-primary/30")}>
                           <input type="color" value={qrOptions.lightColor} onChange={e => setQrOptions({...qrOptions, lightColor: e.target.value})} className="w-8 h-8 rounded shrink-0 cursor-pointer border-0 bg-transparent block" />
                           <input type="text" value={qrOptions.lightColor} onChange={e => setQrOptions({...qrOptions, lightColor: e.target.value})} className="bg-transparent text-xs w-full px-2 outline-none uppercase font-mono text-slate-300" />
                         </div>
                       </div>
                       <div className="space-y-2">
                         <span className="text-[10px] text-neutral-400 ml-1">Eye Color (Optional)</span>
                         <div className="flex bg-[#1a1a1a] border border-neutral-800 rounded-lg overflow-hidden p-1 hover:border-primary/30 transition-colors">
                            <input type="color" value={qrOptions.eyeColor || qrOptions.darkColor} onChange={e => setQrOptions({...qrOptions, eyeColor: e.target.value})} className="w-8 h-8 rounded shrink-0 cursor-pointer border-0 bg-transparent block" />
                            <input type="text" value={qrOptions.eyeColor || ''} placeholder="Default" onChange={e => setQrOptions({...qrOptions, eyeColor: e.target.value})} className="bg-transparent text-xs w-full px-2 outline-none uppercase font-mono text-slate-300" />
                         </div>
                       </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider">រូបសញ្ញា (Logo Image)</label>
                  <div className="space-y-3 bg-[#0f0f0f] p-4 rounded-xl border border-neutral-800/50">
                    <label className="flat-button w-full cursor-pointer flex justify-center py-2.5 border-dashed border-2 border-neutral-800 hover:border-primary/50 bg-[#141414] backdrop-blur-xl shadow-lg hover:bg-[#202020] text-xs text-slate-300 transition-colors">
                      <ImageIcon className="w-4 h-4 mr-2" />
                      <span>{qrOptions.logoImage ? 'ផ្លាស់ប្តូររូបសញ្ញា (Change Logo)' : 'បញ្ចូលរូបសញ្ញា (Upload Logo)'}</span>
                      <input type="file" accept="image/*" onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          const file = e.target.files[0];
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            setQrOptions({...qrOptions, logoImage: event.target?.result as string});
                          };
                          reader.readAsDataURL(file);
                        }
                      }} className="hidden" />
                    </label>
                    {qrOptions.logoImage && (
                      <div className="flex flex-col gap-3 mt-3 bg-[#141414] p-3 rounded-lg border border-neutral-800/50">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-md bg-white p-1.5 overflow-hidden shrink-0">
                            <img src={qrOptions.logoImage} className="w-full h-full object-contain" alt="Logo preview" />
                          </div>
                          <button onClick={() => setQrOptions({...qrOptions, logoImage: undefined})} className="text-[10px] text-red-400 hover:text-red-300 px-3 py-1.5 bg-red-500/10 rounded font-bold">លុប (Clear)</button>
                        </div>
                        <div className="flex-1 mt-1">
                          <span className="text-[10px] text-neutral-400 ml-1 block mb-2">ទំហំ (Scale) </span>
                          <input 
                             type="range" min="0.1" max="0.4" step="0.05"
                             value={qrOptions.logoPadding || 0.25}
                             onChange={(e) => setQrOptions({...qrOptions, logoPadding: parseFloat(e.target.value)})}
                             className="w-full h-1.5 bg-neutral-800 rounded-full appearance-none cursor-pointer accent-primary"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="space-y-3">
                  <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider">កម្រិតកែតម្រូវ Error Correction</label>
                  <div className="flex gap-2 bg-[#0f0f0f] p-2 rounded-xl border border-neutral-800/50">
                    {['L', 'M', 'Q', 'H'].map(lvl => (
                      <button 
                        key={lvl}
                        onClick={() => setQrOptions({...qrOptions, errorCorrectionLevel: lvl as any})}
                        className={cn(
                          "flex-1 py-1.5 rounded-lg text-xs font-bold transition-all", 
                          qrOptions.errorCorrectionLevel === lvl 
                            ? "bg-primary/20 text-primary shadow-sm border border-primary/30" 
                            : "text-neutral-400 hover:bg-[#202020] hover:text-slate-300 border border-transparent"
                        )}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-500 leading-tight ml-1">
                    <span className="font-bold text-neutral-400">L:</span> ទាប (Low) ~7% <span className="text-transparent px-1">|</span>
                    <span className="font-bold text-neutral-400">H:</span> ខ្ពស់ (High) ~30%
                  </p>
                </div>
                
              </div>

              <div className="space-y-6">
                <div className="space-y-4">
                  <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider">រូបរាង (Shape Customization)</label>
                  
                  <div className="bg-[#0f0f0f] p-4 rounded-xl border border-neutral-800/50 space-y-5">
                    <div className="space-y-2">
                      <span className="text-[10px] text-neutral-400 ml-1">តួ (Body Shape)</span>
                      <div className="flex flex-wrap gap-2">
                        {['square', 'dots', 'rounded', 'diamond', 'leaf', 'star', 'cross'].map(shape => (
                          <button
                            key={shape}
                            onClick={() => setQrOptions({...qrOptions, bodyStyle: shape as any})}
                            className={cn(
                              "w-10 h-10 rounded-lg border bg-[#1a1a1a] flex items-center justify-center transition-all p-1.5",
                              qrOptions.bodyStyle === shape ? "border-primary shadow-md shadow-primary/20 bg-primary/10" : "border-neutral-800 hover:border-neutral-700"
                            )}
                            title={shape}
                          >
                            <svg viewBox="0 0 24 24" className="w-full h-full fill-slate-300">
                              {shape === 'square' && <path d="M3 3h4v4H3zm6 0h4v4H9zm6 0h4v4h-4zM3 9h4v4H3zm12 0h4v4h-4zM3 15h4v4H3zm6 6h4v4H9zm6-6h4v4h-4zm6 0h4v4h-4z" />}
                              {shape === 'dots' && <path d="M5 5a2 2 0 110-4 2 2 0 010 4zm6 0a2 2 0 110-4 2 2 0 010 4zm6 0a2 2 0 110-4 2 2 0 010 4zM5 11a2 2 0 110-4 2 2 0 010 4zm12 0a2 2 0 110-4 2 2 0 010 4zM5 17a2 2 0 110-4 2 2 0 010 4zm6 6a2 2 0 110-4 2 2 0 010 4zm6-6a2 2 0 110-4 2 2 0 010 4zm6 0a2 2 0 110-4 2 2 0 010 4z" />}
                              {shape === 'rounded' && <path d="M3 3a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V3zm6 0a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1V3zm6 0a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1V3zM3 9a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V9zm12 0a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1V9zM3 15a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2zm6 6a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1v-2zm6-6a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1v-2zm6 0a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 01-1 1h-2a1 1 0 01-1-1v-2z" />}
                              {shape === 'diamond' && <path d="M5 1l2 2-2 2-2-2 2-2zm6 0l2 2-2 2-2-2 2-2zm6 0l2 2-2 2-2-2 2-2zM5 7l2 2-2 2-2-2 2-2zm12 0l2 2-2 2-2-2 2-2zM5 13l2 2-2 2-2-2 2-2zm6 6l2 2-2 2-2-2 2-2zm6-6l2 2-2 2-2-2 2-2zm6 0l2 2-2 2-2-2 2-2z" />}
                              {shape === 'leaf' && <path d="M2.5 1.5h2a2 2 0 012 2v2h-2a2 2 0 01-2-2v-2zm6 0h2a2 2 0 012 2v2h-2a2 2 0 01-2-2v-2zm6 0h2a2 2 0 012 2v2h-2a2 2 0 01-2-2v-2zM2.5 7.5h2a2 2 0 012 2v2h-2a2 2 0 01-2-2v-2zm12 0h2a2 2 0 012 2v2h-2a2 2 0 01-2-2v-2zM2.5 13.5h2a2 2 0 012 2v2h-2a2 2 0 01-2-2v-2zm6 6h2a2 2 0 012 2v2h-2a2 2 0 01-2-2v-2zm6-6h2a2 2 0 012 2v2h-2a2 2 0 01-2-2v-2zm6 0h2a2 2 0 012 2v2h-2a2 2 0 01-2-2v-2z" />}
                              {shape === 'star' && <path d="M5 1 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z M11 1 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z M17 1 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z M5 7 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z M17 7 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z M5 13 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z M11 13 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z M17 13 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z M11 19 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z"/>}
                              {shape === 'cross' && <path d="M4 2 h2 v2 h2 v2 h-2 v2 h-2 v-2 h-2 v-2 h2 z M10 2 h2 v2 h2 v2 h-2 v2 h-2 v-2 h-2 v-2 h2 z M16 2 h2 v2 h2 v2 h-2 v2 h-2 v-2 h-2 v-2 h2 z M4 8 h2 v2 h2 v2 h-2 v2 h-2 v-2 h-2 v-2 h2 z M16 8 h2 v2 h2 v2 h-2 v2 h-2 v-2 h-2 v-2 h2 z M4 14 h2 v2 h2 v2 h-2 v2 h-2 v-2 h-2 v-2 h2 z M10 14 h2 v2 h2 v2 h-2 v2 h-2 v-2 h-2 v-2 h2 z M16 14 h2 v2 h2 v2 h-2 v2 h-2 v-2 h-2 v-2 h2 z M10 20 h2 v2 h2 v2 h-2 v2 h-2 v-2 h-2 v-2 h2 z"/>}
                            </svg>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] text-neutral-400 ml-1">ស៊ុមភ្នែក (Eye Frame)</span>
                      <div className="flex flex-wrap gap-2">
                        {['square', 'dots', 'rounded', 'leaf'].map(shape => (
                          <button
                            key={shape}
                            onClick={() => setQrOptions({...qrOptions, eyeFrameStyle: shape as any})}
                            className={cn(
                              "w-10 h-10 rounded-lg border bg-[#1a1a1a] flex items-center justify-center transition-all p-1.5",
                              qrOptions.eyeFrameStyle === shape ? "border-primary shadow-md shadow-primary/20 bg-primary/10" : "border-neutral-800 hover:border-neutral-700"
                            )}
                            title={shape}
                          >
                            <svg viewBox="0 0 24 24" className="w-full h-full fill-transparent stroke-slate-300" strokeWidth="4">
                              {shape === 'square' && <rect x="2" y="2" width="20" height="20" />}
                              {shape === 'dots' && <circle cx="12" cy="12" r="10" />}
                              {shape === 'rounded' && <rect x="2" y="2" width="20" height="20" rx="6" />}
                              {shape === 'leaf' && <path d="M10 2h12v12a8 8 0 01-8 8H2V10a8 8 0 018-8z" />}
                            </svg>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] text-neutral-400 ml-1">គ្រាប់ភ្នែក (Eye Ball)</span>
                      <div className="flex flex-wrap gap-2">
                        {['square', 'dots', 'rounded', 'leaf'].map(shape => (
                          <button
                            key={shape}
                            onClick={() => setQrOptions({...qrOptions, eyeBallStyle: shape as any})}
                            className={cn(
                              "w-10 h-10 rounded-lg border bg-[#1a1a1a] flex items-center justify-center transition-all p-2.5",
                              qrOptions.eyeBallStyle === shape ? "border-primary shadow-md shadow-primary/20 bg-primary/10" : "border-neutral-800 hover:border-neutral-700"
                            )}
                            title={shape}
                          >
                            <svg viewBox="0 0 24 24" className="w-full h-full fill-slate-300">
                              {shape === 'square' && <rect x="0" y="0" width="24" height="24" />}
                              {shape === 'dots' && <circle cx="12" cy="12" r="12" />}
                              {shape === 'rounded' && <rect x="0" y="0" width="24" height="24" rx="6" />}
                              {shape === 'leaf' && <path d="M12 0h12v12a12 12 0 01-12 12H0V12A12 12 0 0112 0z" />}
                            </svg>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-neutral-800">
                  <div className="flex items-center justify-between">
                     <span className="text-[10px] text-neutral-400 ml-1">ជម្រាលភ្នែក (Eye Gradient)</span>
                     <button
                        onClick={() => setQrOptions({...qrOptions, eyeBallGradient: !qrOptions.eyeBallGradient})}
                        className={cn("w-10 h-5 rounded-full transition-colors relative", qrOptions.eyeBallGradient ? "bg-primary" : "bg-neutral-800")}
                     >
                        <span className={cn("absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform", qrOptions.eyeBallGradient && "translate-x-5")}></span>
                     </button>
                  </div>
                  {qrOptions.eyeBallGradient && (
                     <div className="p-3 bg-[#141414] border border-neutral-800/50 rounded-xl border border-neutral-800 space-y-3">
                       <label className="block text-[10px] uppercase font-bold text-slate-500">ពណ៌ជម្រាល (Gradient Center)</label>
                       <div className="flex items-center gap-2">
                         <div className="relative w-8 h-8 rounded-full overflow-hidden border border-neutral-800 shrink-0">
                           <input type="color" value={qrOptions.eyeBallGradientColor || '#0891b2'} onChange={e => setQrOptions({...qrOptions, eyeBallGradientColor: e.target.value})} className="absolute -top-2 -left-2 w-16 h-16 cursor-pointer" />
                         </div>
                         <div className="flex-1">
                           <input type="text" value={qrOptions.eyeBallGradientColor || '#0891b2'} onChange={e => setQrOptions({...qrOptions, eyeBallGradientColor: e.target.value})} className="flat-input w-full p-2 text-xs font-mono" />
                         </div>
                       </div>
                     </div>
                  )}
                </div>

                <div className="space-y-4 pt-4 border-t border-neutral-800">
                  <span className="text-[10px] text-neutral-400 ml-1">ស្រមោល (Shadow Effect)</span>
                  <div className="space-y-4 px-1">
                    <input 
                      type="range" min="0" max="100" step="5"
                      value={qrOptions.shadowIntensity || 0}
                      onChange={(e) => setQrOptions({...qrOptions, shadowIntensity: parseInt(e.target.value)})}
                      className="w-full accent-primary h-1.5 bg-[#1a1a1a] rounded-full appearance-none cursor-pointer"
                    />
                    {qrOptions.shadowIntensity && qrOptions.shadowIntensity > 0 ? (
                      <div className="flex items-center justify-between">
                         <span className="text-[10px] text-slate-500">កម្រិតពន្លឺ (Intensity): {qrOptions.shadowIntensity}%</span>
                         <div className="flex items-center gap-2">
                           <span className="text-[10px] text-slate-500">ពណ៌ (Color)</span>
                           <div className="relative w-5 h-5 rounded-full overflow-hidden border border-neutral-700">
                             <input type="color" value={qrOptions.shadowColor || '#000000'} onChange={e => setQrOptions({...qrOptions, shadowColor: e.target.value})} className="absolute -top-2 -left-2 w-10 h-10 cursor-pointer" />
                           </div>
                         </div>
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-500">គ្មានស្រមោល (No shadow)</div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          </div>
          </div>

            {/* Telegram Contact Section */}
            {adminTelegram.show && adminTelegram.link && (
              <div className="mt-6 rounded-2xl bg-gradient-to-r from-primary/10 via-secondary/5 to-transparent border border-primary/20 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5 justify-between relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 blur-[50px] pointer-events-none"></div>
                <div className="flex items-center gap-4 relative z-10">
                  <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center shrink-0 border border-primary/30 shadow-lg">
                    <Send className="w-5 h-5 text-primary ml-[-2px]" />
                  </div>
                  <div className="text-left">
                    <h4 className="text-sm font-bold text-slate-300 mb-0.5">ត្រូវការជំនួយ?</h4>
                    <p className="text-xs text-neutral-400">
                      ទំនាក់ទំនងមកកាន់យើងខ្ញុំ
                    </p>
                  </div>
                </div>
                <a
                  href={adminTelegram.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto bg-primary hover:opacity-90 text-black px-5 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95 relative z-10 shrink-0"
                >
                  <Send className="w-5 h-5 ml-[-2px]" />
                  ទំនាក់ទំនង
                </a>
              </div>
            )}
        </div>

        {/* Right Column: Preview */}
        <div className="lg:col-span-5 flex flex-col space-y-4 sticky top-6">
          <div className="flex justify-between items-center px-1">
            <label className="block text-xs uppercase font-bold text-neutral-400">Preview</label>
          </div>
          <div className="flat-panel border-neutral-800 flex-1 flex flex-col items-center justify-center p-10 bg-[#0c0c0c] border border-neutral-800/80 relative overflow-hidden min-h-[420px] shadow-2xl">
            {isPreviewLoading ? (
              <div key="loading" className="flex flex-col items-center justify-center relative w-[250px] h-[250px] md:w-[300px] md:h-[300px] bg-[#141414] rounded-2xl border border-neutral-800/50 overflow-hidden animate-in fade-in zoom-in-95 duration-500 shadow-xl">
                {/* Simulated QR Code Eyes */}
                <div className="absolute top-6 left-6 w-12 h-12 md:w-16 md:h-16 border-4 border-neutral-800 rounded bg-neutral-900/50 animate-pulse delay-75"></div>
                <div className="absolute top-6 right-6 w-12 h-12 md:w-16 md:h-16 border-4 border-neutral-800 rounded bg-neutral-900/50 animate-pulse delay-100"></div>
                <div className="absolute bottom-6 left-6 w-12 h-12 md:w-16 md:h-16 border-4 border-neutral-800 rounded bg-neutral-900/50 animate-pulse delay-150"></div>
                
                {/* Logo Placeholder in Center */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 md:w-16 md:h-16 rounded-xl bg-neutral-800 mb-4 animate-pulse duration-1000 flex items-center justify-center border border-neutral-700/50 overflow-hidden z-10 opacity-70">
                   {appLogo ? <img src={appLogo} alt="" className="w-6 h-6 md:w-8 md:h-8 object-contain opacity-50 grayscale" /> : <QrCode className="w-6 h-6 md:w-8 md:h-8 text-neutral-600" />}
                </div>

                {/* Simulated QR Data blocks */}
                <div className="absolute top-1/4 right-1/4 w-8 h-8 bg-neutral-800/80 rounded block animate-pulse delay-200"></div>
                <div className="absolute top-1/2 right-1/3 w-10 h-10 bg-neutral-800/60 rounded block animate-pulse delay-300"></div>
                <div className="absolute bottom-1/4 right-1/4 w-14 h-14 bg-neutral-800/70 rounded block animate-pulse delay-75"></div>
                <div className="absolute bottom-1/3 left-1/3 w-12 h-12 bg-neutral-800/50 rounded block animate-pulse delay-150"></div>

                {/* Scanner Sweep Line */}
                <div className="absolute left-0 right-0 h-[2px] bg-cyan-500 shadow-[0_0_15px_rgba(34,211,238,1)] z-20 animate-scan"></div>

                <div className="absolute bottom-4 left-0 right-0 text-center">
                  <span className="text-xs font-mono text-cyan-500/50 uppercase tracking-widest animate-pulse">Generating...</span>
                </div>
              </div>
            ) : previewSrc ? (
              <img key={previewSrc} src={previewSrc} alt="Preview Result" className="max-w-full max-h-[450px] object-contain rounded-lg shadow-[0_20px_50px_rgba(0,0,0,0.5)] animate-in zoom-in-[0.98] fade-in slide-in-from-bottom-2 duration-700 ease-out border border-neutral-800" />
            ) : (
              <div key="empty" className="text-center space-y-3 opacity-60 flex flex-col items-center animate-in fade-in zoom-in-95 duration-500">
                {appLogo ? <div className="w-16 h-16 flex items-center justify-center overflow-hidden grayscale opacity-50"><img src={appLogo} alt="" className="w-full h-full object-contain" /></div> : <QrCode className="w-16 h-16 mx-auto text-slate-500" />}
                <p className="font-medium text-neutral-400">សូមបញ្ចូលទិន្នន័យដើម្បីបង្កើត QR<br/>(Enter data to generate)</p>
              </div>
            )}
          </div>

          <div className="w-full mt-4 bg-[#0c0c0c] border border-neutral-800/80 p-5 rounded-2xl shadow-xl">
            <div className="flex justify-between items-center mb-3">
              <label className="block text-xs uppercase font-bold text-neutral-400">ជ្រើសរើសគំរូ (Templates)</label>
              <button onClick={() => loadTemplates(true)} className="text-[10px] text-cyan-400 hover:text-cyan-300 underline uppercase tracking-wider font-bold">Refresh</button>
            </div>
            {isLoadingTemplates ? (
               <div className="flex gap-3 overflow-hidden pb-2 custom-scrollbar w-full animate-pulse">
                 {[1,2,3,4].map(i => (
                    <div key={i} className="shrink-0 w-20 h-24 bg-[#141414] rounded-xl border border-neutral-800"></div>
                 ))}
               </div>
            ) : templates.length === 0 ? (
              <div className="bg-[#141414] border border-neutral-800 rounded-xl p-4 text-center text-neutral-400">
                <p className="text-xs uppercase font-bold mb-2">No templates available</p>
                <button onClick={onOpenAdmin} className="text-cyan-400 hover:underline text-[10px] font-bold uppercase">Go to Admin Settings</button>
              </div>
            ) : (
              <div className="flex overflow-x-auto gap-3 pb-2 pt-1 px-1 custom-scrollbar w-full snap-x snap-mandatory">
                <button 
                  onClick={() => setSelectedTemplate(null)}
                  className={cn(
                    "shrink-0 w-20 bg-[#141414] border border-neutral-800 rounded-xl p-2 text-left transition-all active:scale-[0.98] group relative overflow-hidden snap-start",
                    !selectedTemplate ? "border-cyan-400 ring-1 ring-cyan-400/50 bg-[#1a1a1a]" : "hover:border-neutral-600 hover:bg-[#1a1a1a]"
                  )}
                >
                  <div className="aspect-square bg-[#0c0c0c] rounded-lg mb-2 overflow-hidden border border-neutral-800/50 flex items-center justify-center">
                    <QrCode className="w-6 h-6 text-neutral-600" />
                  </div>
                  <p className="text-[10px] font-bold text-slate-400 truncate px-1 text-center uppercase tracking-wider">None</p>
                  
                  {!selectedTemplate && (
                    <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-cyan-400 rounded-full shadow-[0_0_8px_rgba(34,211,238,0.8)] pointer-events-none"></div>
                  )}
                </button>
                {templates.map(t => (
                  <button 
                    key={t.id} 
                    onClick={() => setSelectedTemplate(t)}
                    className={cn(
                      "shrink-0 w-20 bg-[#141414] border border-neutral-800 rounded-xl p-2 text-left transition-all active:scale-[0.98] group relative overflow-hidden snap-start",
                      selectedTemplate?.id === t.id ? "border-cyan-400 ring-1 ring-cyan-400/50 bg-[#1a1a1a]" : "hover:border-neutral-600 hover:bg-[#1a1a1a]"
                    )}
                  >
                    <div className="aspect-square bg-black rounded-lg mb-2 overflow-hidden border border-neutral-800/50">
                      <AsyncDriveImg src={t.imageSrc} alt={t.name} loading="lazy" referrerPolicy="no-referrer" className="w-full h-full object-cover pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[10px] font-bold text-slate-400 truncate px-1 text-center tracking-wide">{t.name}</p>
                    
                    {selectedTemplate?.id === t.id && (
                      <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-cyan-400 rounded-full shadow-[0_0_8px_rgba(34,211,238,0.8)] pointer-events-none"></div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

            <div className="flex gap-2 mt-4 shrink-0 px-1 pb-1 relative">
              <button 
                onClick={handleShare}
                disabled={!previewSrc || isGenerating}
                className={cn(
                  "flat-button shrink-0 min-w-[70px] py-4 text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all duration-300 rounded-xl",
                  (!previewSrc || isGenerating) ? "opacity-50 cursor-not-allowed transform-none hover:shadow-none bg-[#141414] border border-neutral-800/50 text-slate-500 active:scale-100" : "hover:bg-[#202020] hover:-translate-y-1 hover:shadow-lg hover:shadow-white/5 active:scale-95"
                )}
                title="Share Image"
              >
                <Share2 className="w-5 h-5 mb-0.5" />
                Share
              </button>
              <button 
                onClick={handleCopyImage}
                disabled={!previewSrc || isGenerating}
                className={cn(
                  "flat-button shrink-0 min-w-[70px] py-4 text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all duration-300 rounded-xl",
                  (!previewSrc || isGenerating) ? "opacity-50 cursor-not-allowed transform-none hover:shadow-none bg-[#141414] border border-neutral-800/50 text-slate-500 active:scale-100" : "hover:bg-[#202020] hover:-translate-y-1 hover:shadow-lg hover:shadow-white/5 active:scale-95"
                )}
                title="Copy Image"
              >
                <Copy className="w-5 h-5 mb-0.5" />
                Copy
              </button>
              <div className="relative flex-1 flex">
                <button 
                  onClick={() => setShowFormatDropdown(!showFormatDropdown)}
                  disabled={!previewSrc || isGenerating}
                  className={cn(
                    "flat-button-primary w-full h-full py-4 text-sm font-bold flex items-center justify-center gap-2 transition-all duration-300 rounded-xl",
                    (!previewSrc || isGenerating) ? "opacity-50 cursor-not-allowed transform-none hover:shadow-none bg-slate-800 border-neutral-800 from-slate-800 to-slate-800 text-slate-500 active:scale-100" : "hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/20 active:scale-95"
                  )}
                >
                  {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                  <span className="truncate flex-1 text-center">{qrInputType === 'bulk' ? 'Download ZIP Archive' : 'ទាញយក (Download)'}</span>
                  <ChevronDown className={cn("w-4 h-4 ml-1 transition-transform duration-200 shrink-0", showFormatDropdown && "rotate-180")} />
                </button>

                {showFormatDropdown && !isGenerating && previewSrc && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowFormatDropdown(false)} />
                    <div className="absolute bottom-[calc(100%+0.5rem)] left-0 w-full p-2 bg-[#16191E] border border-neutral-800 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)] rounded-2xl z-50 flex flex-col gap-1 backdrop-blur-2xl animate-in slide-in-from-bottom-2 fade-in duration-200">
                      <button onClick={() => { handleDownload('png'); setShowFormatDropdown(false); }} className="w-full px-4 py-3 bg-[#141414] hover:bg-primary/20 text-slate-300 hover:text-primary rounded-xl text-sm font-bold transition-colors flex items-center gap-3 group">
                        <div className="w-8 h-8 rounded-lg bg-black/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <ImageIcon className="w-4 h-4" />
                        </div>
                        {qrInputType === 'bulk' ? 'PNG Format (ZIP)' : 'PNG Format'} <span className="ml-auto text-[10px] uppercase font-bold text-primary bg-primary/10 px-2 py-1 rounded-md border border-primary/20">Quality</span>
                      </button>
                      <button onClick={() => { handleDownload('jpeg'); setShowFormatDropdown(false); }} className="w-full px-4 py-3 bg-[#141414] hover:bg-primary/20 text-slate-300 hover:text-primary rounded-xl text-sm font-bold transition-colors flex items-center gap-3 group">
                        <div className="w-8 h-8 rounded-lg bg-black/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <ImageIcon className="w-4 h-4" />
                        </div>
                        {qrInputType === 'bulk' ? 'JPEG Format (ZIP)' : 'JPEG Format'}
                      </button>
                      <button onClick={() => { handleDownload('webp'); setShowFormatDropdown(false); }} className="w-full px-4 py-3 bg-[#141414] hover:bg-primary/20 text-slate-300 hover:text-primary rounded-xl text-sm font-bold transition-colors flex items-center gap-3 group">
                        <div className="w-8 h-8 rounded-lg bg-black/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <ImageIcon className="w-4 h-4" />
                        </div>
                        {qrInputType === 'bulk' ? 'WEBP Format (ZIP)' : 'WEBP Format'}
                      </button>
                      <button onClick={() => { handleDownloadSvg(); setShowFormatDropdown(false); }} className="w-full px-4 py-3 bg-[#141414] hover:bg-primary/20 text-slate-300 hover:text-primary rounded-xl text-sm font-bold transition-colors flex items-center gap-3 group">
                        <div className="w-8 h-8 rounded-lg bg-black/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <FileText className="w-4 h-4" />
                        </div>
                        {qrInputType === 'bulk' ? 'SVG Format (ZIP)' : 'SVG Format'} <span className="ml-auto text-[10px] uppercase font-bold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-md border border-emerald-500/20">Vector</span>
                      </button>
                      <button onClick={() => { handleDownloadPdf(); setShowFormatDropdown(false); }} className="w-full px-4 py-3 bg-[#141414] hover:bg-primary/20 text-slate-300 hover:text-primary rounded-xl text-sm font-bold transition-colors flex items-center gap-3 group">
                        <div className="w-8 h-8 rounded-lg bg-black/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Printer className="w-4 h-4" />
                        </div>
                        {qrInputType === 'bulk' ? 'PDF Format (ZIP)' : 'PDF Format'} <span className="ml-auto text-[10px] uppercase font-bold text-purple-400 bg-purple-500/10 px-2 py-1 rounded-md border border-purple-500/20">Print</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="px-1 w-full pb-1">
              <button
                onClick={handleSavePresetLocal}
                className="w-full bg-[#141414] hover:bg-[#1a1a1a] border border-neutral-800 text-neutral-400 hover:text-white py-3.5 rounded-xl font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 hover:shadow-lg active:scale-[0.98]"
              >
                <Palette className="w-4 h-4" /> រក្សាទុកការរចនានេះ (Save Design Preset)
              </button>
            </div>
        </div>
      </div>

      {showSavePresetModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0c0c0c] border border-neutral-800 rounded-2xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl relative">
            <div className="flex items-center justify-between p-4 border-b border-neutral-800">
              <h2 className="text-white font-bold text-lg flex items-center gap-2">
                <Palette className="w-5 h-5 text-primary" /> រក្សាទុកការរចនា
              </h2>
              <button onClick={() => setShowSavePresetModal(false)} className="p-2 bg-neutral-900 rounded-xl hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="space-y-2">
                <label className="block text-xs uppercase font-bold text-neutral-400">ឈ្មោះ (Preset Name)</label>
                <input 
                  type="text" 
                  value={presetNameInput}
                  onChange={(e) => setPresetNameInput(e.target.value)}
                  placeholder="ឧ. ការរចនារបស់ខ្ញុំ ១"
                  className="w-full bg-[#141414] border border-neutral-800/50 rounded-xl px-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all font-sans"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') confirmSavePreset();
                  }}
                />
              </div>
              <button 
                onClick={confirmSavePreset}
                className="w-full flat-button-primary py-3 rounded-xl font-bold flex items-center justify-center gap-2"
              >
                រក្សាទុក (Save)
              </button>
            </div>
          </div>
        </div>
      )}

      {showScanner && (
        <ScannerModal onClose={() => setShowScanner(false)} onResult={(text) => {
           setQrInputType('url');
           setUrlData(text);
           setQrData(text);
           toast.success("ស្កេនជោគជ័យ (Scan successful)");
        }} />
      )}
      {showLibrary && (
        <LibraryModal 
          onClose={() => setShowLibrary(false)}
          onApplyPreset={(options, logo) => {
            setQrOptions(options);
            if(logo !== undefined) setAppLogo(logo);
          }}
          onApplyHistory={(data, type, options, logo) => {
            setQrData(data);
            setQrInputType(type);
            setQrOptions(options);
            if(logo !== undefined) setAppLogo(logo);
            
            if(type === 'url') setUrlData(data);
            else if(type === 'text') setTextData(data);
          }}
        />
      )}
    </div>
  );
}
