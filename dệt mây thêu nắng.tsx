import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  collection,
  writeBatch
} from 'firebase/firestore';
import {
  Heart,
  Sparkles,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Copy,
  Check,
  X,
  QrCode,
  Settings,
  Edit3,
  RefreshCw,
  Users,
  TrendingUp,
  AlertCircle,
  Eye,
  EyeOff,
  Award,
  ArrowRight,
  Gift,
  Shuffle,
  Upload,
  Image as ImageIcon,
  PartyPopper,
  RotateCcw,
  CheckCheck
} from 'lucide-react';

// ==========================================
// 1. KHỞI TẠO FIREBASE & CẤU HÌNH MẶC ĐỊNH
// ==========================================
const firebaseConfig = JSON.parse(
  typeof __firebase_config !== 'undefined' ? __firebase_config : '{}'
);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'dong-am-2027-ngu-sac-nuong-may';

const POPULAR_BANKS = [
  { id: 'MB', name: 'MB Bank (Quân Đội)' },
  { id: 'VCB', name: 'Vietcombank' },
  { id: 'TCB', name: 'Techcombank' },
  { id: 'BIDV', name: 'BIDV' },
  { id: 'ICB', name: 'VietinBank' },
  { id: 'ACB', name: 'ACB (Á Châu)' },
  { id: 'VPB', name: 'VPBank' },
  { id: 'TPB', name: 'TPBank' },
  { id: 'STB', name: 'Sacombank' },
  { id: 'HDB', name: 'HDBank' }
];

// Danh sách 10 ô phần thưởng ẩn mặc định: 10 ô đầu tiên (01 -> 10)
const DEFAULT_LUCKY_TILES = {
  '1': { reward: 'Bộ Postcard "Ngũ Sắc Nương Mây" độc bản' },
  '2': { reward: 'Móc khóa thổ cẩm vùng cao đan thủ công' },
  '3': { reward: 'Sticker Pack chiến dịch Đông Ấm 2027' },
  '4': { reward: 'Thư cảm ơn viết tay từ điểm trường vùng cao' },
  '5': { reward: 'Vòng tay chỉ ngũ sắc may mắn dệt tay' },
  '6': { reward: 'Túi Tote "Ngũ Sắc Nương Mây" phiên bản giới hạn' },
  '7': { reward: 'Huy hiệu men cài áo phiên bản đặc biệt BTC' },
  '8': { reward: 'Sổ tay bìa Kraft khắc dấu Đông Ấm 2027' },
  '9': { reward: 'Voucher 100% đồ uống tại gian hàng gây quỹ' },
  '10': { reward: 'Phần quà bí mật đặc biệt từ Ban Tổ Chức' }
};

const DEFAULT_SETTINGS = {
  campaignTitle: 'Đông Ấm 2027: Ngũ Sắc Nương Mây',
  subtitle:
    'Dệt Sắc Mùa Đông — Mở khóa 100 mảnh ghép bức tranh Ngũ Sắc Nương Mây, gửi áo ấm lên điểm trường vùng cao',
  campaignPrefix: 'DONGAM',
  pricePerPixel: 30000,
  bankId: 'MB',
  accountNo: '0867955869',
  accountName: 'VU TIEN VINH',
  adminPin: '2027',
  customPosterDataUrl: '',
  luckyTiles: DEFAULT_LUCKY_TILES
};

// Hàm định dạng tiền tệ VNĐ
const formatVND = (amount) => {
  return new Intl.NumberFormat('vi-VN').format(amount || 0) + 'đ';
};

// Hàm bỏ dấu tiếng Việt để tạo cú pháp chuyển khoản ngân hàng an toàn
const removeVietnameseTones = (str) => {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim();
};

// Hàm định dạng số ô 01 -> 100
const formatPixelCode = (num) => {
  return num.toString().padStart(2, '0');
};

// Hàm tạo mã nhận thưởng ngẫu nhiên cho ô may mắn
const generateClaimCode = (pixelNum) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `NSNM-O${formatPixelCode(pixelNum)}-${rand}`;
};

// ==========================================
// 2. HÀM VẼ POSTER NGHỆ THUẬT "NGŨ SẮC NƯƠNG MÂY" (1000x1000 HD)
// ==========================================
const generateDefaultPosterDataUrl = () => {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 1000;
  const ctx = canvas.getContext('2d');

  // 1. Nền bàn gỗ ấm áp có vân ngang tinh tế
  const woodGrad = ctx.createLinearGradient(0, 0, 1000, 1000);
  woodGrad.addColorStop(0, '#784B2A');
  woodGrad.addColorStop(0.5, '#8B5A32');
  woodGrad.addColorStop(1, '#5C381D');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(0, 0, 1000, 1000);

  // Vẽ vân gỗ ngang tự nhiên
  for (let y = 0; y < 1000; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(42, 22, 8, 0.14)' : 'rgba(255, 224, 185, 0.05)';
    ctx.fillRect(0, y, 1000, 3);
  }
  // Ánh nắng ấm góc phải trên
  const sunGlow = ctx.createRadialGradient(900, 150, 20, 900, 150, 480);
  sunGlow.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
  sunGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 1000, 1000);

  // 2. Mảnh giấy sổ tay xé mép trái & mép dưới phải
  ctx.save();
  ctx.fillStyle = '#F8FAFC';
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(105, 0);
  ctx.lineTo(95, 180);
  ctx.lineTo(110, 340);
  ctx.lineTo(92, 480);
  ctx.lineTo(0, 480);
  ctx.closePath();
  ctx.fill();
  // Dòng kẻ sổ tay
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  for (let ly = 40; ly < 460; ly += 28) {
    ctx.beginPath();
    ctx.moveTo(0, ly);
    ctx.lineTo(88, ly);
    ctx.stroke();
  }
  ctx.restore();

  // Mảnh giấy kẻ ô góc dưới phải
  ctx.save();
  ctx.translate(850, 860);
  ctx.rotate(-0.35);
  ctx.fillStyle = '#FEFCE8';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.fillRect(-220, -140, 480, 360);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  for (let gx = -200; gx < 240; gx += 26) {
    ctx.beginPath();
    ctx.moveTo(gx, -140);
    ctx.lineTo(gx, 220);
    ctx.stroke();
  }
  for (let gy = -120; gy < 200; gy += 26) {
    ctx.beginPath();
    ctx.moveTo(-220, gy);
    ctx.lineTo(260, gy);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Hai tờ giấy kem xếp chồng ở trung tâm
  // Tờ giấy dưới hơi xoay
  ctx.save();
  ctx.translate(500, 520);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#F1ECE1';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillRect(-310, -350, 620, 700);
  ctx.restore();

  // Tờ giấy chính phía trên hơi xoay ngược lại
  ctx.save();
  ctx.translate(500, 515);
  ctx.rotate(0.055);
  ctx.fillStyle = '#FAF6EE';
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  ctx.fillRect(-300, -345, 600, 690);

  // Vẽ đám mây xanh pastel kiểu phấn sáp trên tờ giấy
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#B8CDD9';
  const drawCloud = (cx, cy, scale) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 46 * scale, 0, Math.PI * 2);
    ctx.arc(cx + 42 * scale, cy - 14 * scale, 54 * scale, 0, Math.PI * 2);
    ctx.arc(cx + 92 * scale, cy - 6 * scale, 48 * scale, 0, Math.PI * 2);
    ctx.arc(cx + 132 * scale, cy + 12 * scale, 38 * scale, 0, Math.PI * 2);
    ctx.arc(cx + 62 * scale, cy + 22 * scale, 52 * scale, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(-175, -210, 1.08);
  ctx.fillStyle = '#C7D9E3';
  drawCloud(30, -145, 0.72);

  // Vẽ nét cỏ xanh và các chấm tròn ngũ sắc ở chân tờ giấy
  ctx.strokeStyle = '#7A9A58';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let gx = -170; gx <= 170; gx += 14) {
    const h = 35 + Math.sin(gx * 0.2) * 18;
    const tilt = Math.cos(gx * 0.15) * 14;
    ctx.beginPath();
    ctx.moveTo(gx, 285);
    ctx.quadraticCurveTo(gx + tilt * 0.5, 285 - h * 0.6, gx + tilt, 285 - h);
    ctx.stroke();
  }

  // Các chấm tròn màu sáp trên bãi cỏ
  const dots = [
    { x: -165, y: 222, r: 19, c: '#E07A48' },
    { x: -115, y: 256, r: 14, c: '#E36B78' },
    { x: -65, y: 228, r: 13, c: '#E8C55B' },
    { x: -18, y: 222, r: 18, c: '#E07A48' },
    { x: 42, y: 255, r: 12, c: '#E36B78' },
    { x: 88, y: 218, r: 15, c: '#F2CE5E' },
    { x: 130, y: 248, r: 14, c: '#E88894' },
    { x: 175, y: 226, r: 16, c: '#E07A48' }
  ];
  dots.forEach((d) => {
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // 4. Bốn huy hiệu tròn phía trên cùng
  const badges = [
    { x: 408, bg: '#B91C1C', ring: '#FFFFFF', symbol: 'USSH' },
    { x: 460, bg: '#DC2626', ring: '#FACC15', symbol: '★' },
    { x: 512, bg: '#0284C7', ring: '#FFFFFF', symbol: 'SV' },
    { x: 564, bg: '#991B1B', ring: '#FCA5A5', symbol: 'Ψ' }
  ];
  badges.forEach((b) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, 54, 21, 0, Math.PI * 2);
    ctx.fillStyle = b.bg;
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = b.ring;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.symbol, b.x, 55);
    ctx.restore();
  });

  // 5. Cụm hoa Ngũ Sắc & lá xanh viền sticker trắng bên góc phải
  ctx.save();
  ctx.translate(805, 265);
  // Viền sticker trắng tổng thể
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(15, -55, 135, 0, Math.PI * 2);
  ctx.arc(-85, 45, 78, 0, Math.PI * 2);
  ctx.arc(85, 115, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Lá xanh đậm & nhạt
  const drawLeaf = (lx, ly, rot, rx, ry, color) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-rx + 8, 0);
    ctx.lineTo(rx - 8, 0);
    ctx.stroke();
    ctx.restore();
  };
  drawLeaf(-80, 42, -0.45, 65, 34, '#4D7C32');
  drawLeaf(-42, 115, -0.75, 58, 30, '#659B43');
  drawLeaf(85, 112, 0.55, 72, 38, '#5B8C3E');
  drawLeaf(52, 178, 0.95, 55, 28, '#3F6A27');

  // Chùm hoa Ngũ Sắc (vàng, cam, hồng phấn, đỏ san hô)
  const florets = [
    { x: -30, y: -110, r: 22, c: '#FACC15' },
    { x: 10, y: -125, r: 24, c: '#F59E0B' },
    { x: 52, y: -108, r: 22, c: '#FB923C' },
    { x: -55, y: -72, r: 24, c: '#F97316' },
    { x: -12, y: -78, r: 26, c: '#FDE047' },
    { x: 32, y: -72, r: 25, c: '#FB7185' },
    { x: 75, y: -68, r: 23, c: '#F472B6' },
    { x: -45, y: -32, r: 23, c: '#EA580C' },
    { x: 0, y: -35, r: 25, c: '#FB923C' },
    { x: 45, y: -32, r: 24, c: '#F43F5E' },
    { x: 82, y: -28, r: 21, c: '#FDA4AF' }
  ];
  florets.forEach((f) => {
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(f.x - 4, f.y - 4, f.r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // 6. Hai cây bút sáp màu vàng và xanh dương ở góc dưới trái
  const drawCrayon = (cx, cy, angle, bodyColor, bandColor) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;

    // Thân bút sáp
    ctx.fillStyle = bodyColor;
    ctx.fillRect(-130, -14, 230, 28);

    // Đầu sáp nhọn
    ctx.beginPath();
    ctx.moveTo(100, -14);
    ctx.lineTo(138, -5);
    ctx.lineTo(138, 5);
    ctx.lineTo(100, 14);
    ctx.closePath();
    ctx.fill();

    // Đai giấy đen trên thân bút
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = bandColor;
    ctx.fillRect(-105, -14, 24, 28);
    ctx.fillRect(62, -14, 24, 28);
    ctx.restore();
  };
  drawCrayon(145, 765, 0.48, '#EAB308', '#1E293B');
  drawCrayon(175, 818, 0.32, '#3B82F6', '#0F172A');

  // 7. Chữ nghệ thuật 3D viền trắng nổi bật: "Ngũ Sắc" / "Nương Mây"
  ctx.save();
  ctx.translate(500, 520);
  ctx.rotate(-0.04);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 132px "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

  // Lớp bóng đổ viền sticker trắng dày
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 34;
  ctx.strokeText('Ngũ Sắc', 0, -78);
  ctx.strokeText('Nương Mây', 0, 82);

  // Tắt bóng cho lớp chữ chuyển sắc bên trong
  ctx.shadowColor = 'transparent';
  const textGrad1 = ctx.createLinearGradient(-260, -140, 260, -20);
  textGrad1.addColorStop(0, '#F472B6');
  textGrad1.addColorStop(0.45, '#FB923C');
  textGrad1.addColorStop(1, '#FACC15');

  const textGrad2 = ctx.createLinearGradient(-320, 20, 320, 140);
  textGrad2.addColorStop(0, '#F97316');
  textGrad2.addColorStop(0.55, '#FBBF24');
  textGrad2.addColorStop(1, '#FB7185');

  ctx.fillStyle = textGrad1;
  ctx.fillText('Ngũ Sắc', 0, -78);

  ctx.fillStyle = textGrad2;
  ctx.fillText('Nương Mây', 0, 82);
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.92);
};

// ==========================================
// 3. COMPONENT CHÍNH: APP
// ==========================================
export default function App() {
  // Trạng thái xác thực Firebase
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Dữ liệu đồng bộ từ Firestore
  const [pixelsMap, setPixelsMap] = useState({}); // { "1": { status, donorName, message, updatedAt, verified, isLucky, reward, claimCode } }
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  // Ảnh poster mặc định được vẽ bằng Canvas HD
  const defaultPosterUrl = useMemo(() => generateDefaultPosterDataUrl(), []);
  const activePosterUrl = settings.customPosterDataUrl || defaultPosterUrl;

  // Trạng thái chọn ô của người dùng
  const [selectedPixels, setSelectedPixels] = useState([]);
  const [inspectedPixel, setInspectedPixel] = useState(null);

  // Modal Quyên góp
  const [isDonateModalOpen, setIsDonateModalOpen] = useState(false);
  const [donorName, setDonorName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [donorMessage, setDonorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  // Modal Chúc mừng trúng Ô May Mắn
  const [luckyWinModalData, setLuckyWinModalData] = useState(null);

  // Thông báo Toast trong giao diện
  const [toast, setToast] = useState(null);

  // Trạng thái Quản trị viên (Admin)
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [adminTab, setAdminTab] = useState('reconcile'); // 'reconcile' | 'lucky' | 'direct' | 'settings'

  // State chỉnh sửa trực tiếp 1 ô trong Admin
  const [adminEditingPixel, setAdminEditingPixel] = useState(null);
  const [adminEditStatus, setAdminEditStatus] = useState('colored');
  const [adminEditName, setAdminEditName] = useState('');
  const [adminEditMessage, setAdminEditMessage] = useState('');

  // State form Cài đặt chiến dịch & Ô may mắn trong Admin
  const [settingsForm, setSettingsForm] = useState(DEFAULT_SETTINGS);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const fileInputRef = useRef(null);

  // Hiển thị thông báo nhanh
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // ==========================================
  // 4. KHỞI TẠO AUTH & LẮNG NGHE FIRESTORE
  // ==========================================
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Lỗi xác thực Firebase:', err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Lắng nghe dữ liệu 100 ô Pixel & Cài đặt chiến dịch
  useEffect(() => {
    if (!user) return;

    const pixelsRef = collection(db, 'artifacts', appId, 'public', 'data', 'pixels');
    const unsubPixels = onSnapshot(
      pixelsRef,
      (snapshot) => {
        const nextMap = {};
        snapshot.forEach((docSnap) => {
          nextMap[docSnap.id] = docSnap.data();
        });
        setPixelsMap(nextMap);
        setLoading(false);
      },
      (error) => {
        console.error('Lỗi tải dữ liệu pixels:', error);
        setLoading(false);
      }
    );

    const settingsRef = doc(db, 'artifacts', appId, 'public', 'data', 'config', 'campaign');
    const unsubSettings = onSnapshot(
      settingsRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const raw = docSnap.data();
          const merged = {
            ...DEFAULT_SETTINGS,
            ...raw,
            luckyTiles: raw.luckyTiles || DEFAULT_LUCKY_TILES
          };
          setSettings(merged);
          setSettingsForm(merged);
        } else {
          setSettings(DEFAULT_SETTINGS);
          setSettingsForm(DEFAULT_SETTINGS);
        }
      },
      (error) => {
        console.error('Lỗi tải cấu hình chiến dịch:', error);
      }
    );

    return () => {
      unsubPixels();
      unsubSettings();
    };
  }, [user]);

  // ==========================================
  // 5. TÍNH TOÁN THỐNG KÊ & DANH SÁCH ĐÓNG GÓP
  // ==========================================
  const stats = useMemo(() => {
    let openedCount = 0;
    let verifiedCount = 0;

    for (let i = 1; i <= 100; i++) {
      const p = pixelsMap[String(i)];
      if (p?.status === 'colored') {
        openedCount++;
        if (p?.verified) verifiedCount++;
      }
    }

    const availableCount = 100 - openedCount;
    const totalRaised = openedCount * settings.pricePerPixel;
    const targetAmount = 100 * settings.pricePerPixel;

    return {
      openedCount,
      verifiedCount,
      unverifiedCount: openedCount - verifiedCount,
      availableCount,
      totalRaised,
      targetAmount,
      progressPercent: Math.round((openedCount / 100) * 100)
    };
  }, [pixelsMap, settings.pricePerPixel]);

  // Danh sách Bảng Vàng Đóng Góp (gộp theo batchId hoặc từng ô, mới nhất lên đầu)
  const donorFeed = useMemo(() => {
    const groups = {};

    for (let i = 1; i <= 100; i++) {
      const p = pixelsMap[String(i)];
      if (!p || p.status !== 'colored') continue;

      const key = p.batchId || `single-${i}-${p.updatedAt || 0}`;
      if (!groups[key]) {
        groups[key] = {
          id: key,
          donorName: p.donorName || 'Nhà hảo tâm ẩn danh',
          message: p.message || '',
          verified: Boolean(p.verified),
          pixels: [i],
          luckyWins: p.isLucky
            ? [{ pixel: i, reward: p.reward, claimCode: p.claimCode }]
            : [],
          updatedAt: p.updatedAt || Date.now()
        };
      } else {
        groups[key].pixels.push(i);
        if (!p.verified) groups[key].verified = false;
        if (p.isLucky) {
          groups[key].luckyWins.push({
            pixel: i,
            reward: p.reward,
            claimCode: p.claimCode
          });
        }
      }
    }

    return Object.values(groups).sort((a, b) => b.updatedAt - a.updatedAt);
  }, [pixelsMap]);

  // Loại bỏ các ô đã được người khác mở khỏi danh sách đang chọn của user hiện tại
  useEffect(() => {
    setSelectedPixels((prev) =>
      prev.filter((num) => pixelsMap[String(num)]?.status !== 'colored')
    );
  }, [pixelsMap]);

  // ==========================================
  // 6. XỬ LÝ TƯƠNG TÁC TRÊN LƯỚI PIXEL & CHỌN NHANH
  // ==========================================
  const handlePixelClick = (pixelNumber) => {
    const data = pixelsMap[String(pixelNumber)];
    const isOpened = data?.status === 'colored';

    if (!isOpened) {
      setInspectedPixel(null);
      setSelectedPixels((prev) =>
        prev.includes(pixelNumber)
          ? prev.filter((n) => n !== pixelNumber)
          : [...prev, pixelNumber].sort((a, b) => a - b)
      );
    } else {
      setInspectedPixel({
        number: pixelNumber,
        ...data
      });
    }
  };

  // Chọn thêm N ô ngẫu nhiên từ các ô chưa mở và chưa chọn
  const handleQuickSelectRandom = (count) => {
    const availablePool = [];
    for (let i = 1; i <= 100; i++) {
      const isOpened = pixelsMap[String(i)]?.status === 'colored';
      if (!isOpened && !selectedPixels.includes(i)) {
        availablePool.push(i);
      }
    }

    if (availablePool.length === 0) {
      showToast('Không còn ô trống nào khác để chọn thêm!', 'info');
      return;
    }

    // Xáo trộn Fisher-Yates
    for (let i = availablePool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [availablePool[i], availablePool[j]] = [availablePool[j], availablePool[i]];
    }

    const picked = availablePool.slice(0, count);
    setSelectedPixels((prev) => [...prev, ...picked].sort((a, b) => a - b));
    setInspectedPixel(null);
  };

  // Mở modal quyên góp
  const openDonateModal = () => {
    if (selectedPixels.length === 0) {
      const firstAvailable = Array.from({ length: 100 }, (_, i) => i + 1).find(
        (num) => pixelsMap[String(num)]?.status !== 'colored'
      );
      if (firstAvailable) {
        setSelectedPixels([firstAvailable]);
      } else {
        showToast('Bức tranh đã được mở khóa trọn vẹn 100/100 mảnh ghép!', 'info');
        return;
      }
    }
    setIsDonateModalOpen(true);
  };

  // ==========================================
  // 7. TÍNH TOÁN VIETQR & TỰ ĐỘNG MỞ Ô KHI CHUYỂN KHOẢN
  // ==========================================
  const totalDonationAmount = selectedPixels.length * settings.pricePerPixel;

  const transferSyntax = useMemo(() => {
    const prefix = removeVietnameseTones(settings.campaignPrefix || 'DONGAM').toUpperCase();
    const pixelCodes = selectedPixels.map((n) => `O${formatPixelCode(n)}`).join(' ');
    const cleanName = isAnonymous
      ? 'AnDanh'
      : removeVietnameseTones(donorName || 'ManhThuongQuan').replace(/\s+/g, '');
    return `${prefix} ${pixelCodes} ${cleanName}`.trim().slice(0, 50);
  }, [settings.campaignPrefix, selectedPixels, donorName, isAnonymous]);

  const vietQrUrl = useMemo(() => {
    const bank = encodeURIComponent(settings.bankId || 'MB');
    const acc = encodeURIComponent(settings.accountNo || '0867955869');
    const addInfo = encodeURIComponent(transferSyntax);
    const accName = encodeURIComponent(settings.accountName || 'VU TIEN VINH');
    return `https://img.vietqr.io/image/${bank}-${acc}-compact2.png?amount=${totalDonationAmount}&addInfo=${addInfo}&accountName=${accName}`;
  }, [settings.bankId, settings.accountNo, settings.accountName, totalDonationAmount, transferSyntax]);

  const copyToClipboard = (text, fieldKey) => {
    navigator.clipboard?.writeText(String(text));
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Xử lý tự động mở khóa ô ngay lập tức + kiểm tra 10 Ô Phần Thưởng (01 -> 10)
  const handleConfirmTransfer = async (e) => {
    e.preventDefault();
    if (!user || selectedPixels.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    setIsVerifyingPayment(true);

    try {
      // Hiệu ứng xác nhận giao dịch chuyển khoản trong 1.2 giây
      await new Promise((resolve) => setTimeout(resolve, 1200));

      const batch = writeBatch(db);
      const batchId = `batch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const finalName = isAnonymous
        ? 'Nhà hảo tâm ẩn danh'
        : donorName.trim() || 'Nhà hảo tâm ẩn danh';
      const finalMessage =
        donorMessage.trim() || 'Chúc các em nhỏ vùng cao một mùa đông thật ấm áp!';
      const timestamp = Date.now();
      const luckyConfig = settings.luckyTiles || DEFAULT_LUCKY_TILES;

      const wonLuckyItems = [];

      selectedPixels.forEach((pixelNum) => {
        const pixelKey = String(pixelNum);
        const luckyEntry = luckyConfig[pixelKey];
        const isLucky = Boolean(luckyEntry);
        const claimCode = isLucky ? generateClaimCode(pixelNum) : null;

        if (isLucky) {
          wonLuckyItems.push({
            pixelNumber: pixelNum,
            reward: luckyEntry.reward || 'Phần quà đặc biệt từ BTC Ngũ Sắc Nương Mây',
            claimCode
          });
        }

        const pixelDocRef = doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'pixels',
          pixelKey
        );

        batch.set(pixelDocRef, {
          pixelNumber: pixelNum,
          status: 'colored', // Tự động mở ngay lập tức!
          verified: false, // Đánh dấu chờ đối soát sao kê MB Bank
          donorName: finalName,
          message: finalMessage,
          amount: settings.pricePerPixel,
          batchId,
          transferSyntax,
          isLucky,
          reward: isLucky ? luckyEntry.reward : '',
          claimCode: claimCode || '',
          updatedAt: timestamp
        });
      });

      await batch.commit();

      const openedCountNow = selectedPixels.length;
      setIsDonateModalOpen(false);
      setSelectedPixels([]);
      setDonorMessage('');

      if (wonLuckyItems.length > 0) {
        // Bật popup chúc mừng trúng Ô May Mắn!
        setLuckyWinModalData({
          donorName: finalName,
          items: wonLuckyItems
        });
      } else {
        showToast(
          `Tuyệt vời! ${openedCountNow} mảnh ghép của bạn đã tự động lộ diện trên bức tranh Ngũ Sắc Nương Mây!`,
          'success'
        );
      }
    } catch (error) {
      console.error('Lỗi mở khóa ô pixel:', error);
      showToast('Có lỗi xảy ra khi cập nhật dữ liệu. Vui lòng thử lại.', 'error');
    } finally {
      setIsVerifyingPayment(false);
      setIsSubmitting(false);
    }
  };

  // ==========================================
  // 8. CHỨC NĂNG QUẢN TRỊ VIÊN (ADMIN)
  // ==========================================
  const handleUnlockAdmin = (e) => {
    e.preventDefault();
    if (pinInput === (settings.adminPin || '2027')) {
      setIsPinModalOpen(false);
      setIsAdminPanelOpen(true);
      setPinInput('');
      setPinError('');
    } else {
      setPinError('Mã PIN không chính xác. Vui lòng thử lại.');
    }
  };

  // Đánh dấu đã khớp sao kê MB Bank
  const handleVerifyTransaction = async (transaction) => {
    if (!user) return;
    try {
      const batch = writeBatch(db);
      transaction.pixels.forEach((pixelNum) => {
        const ref = doc(db, 'artifacts', appId, 'public', 'data', 'pixels', String(pixelNum));
        batch.update(ref, {
          verified: true,
          verifiedAt: Date.now()
        });
      });
      await batch.commit();
      showToast(
        `Đã xác nhận khớp sao kê MB Bank cho ${transaction.donorName}!`,
        'success'
      );
    } catch (error) {
      console.error('Lỗi đối soát giao dịch:', error);
      showToast('Không thể cập nhật trạng thái đối soát.', 'error');
    }
  };

  // Thu hồi / Khóa lại ô nếu người dùng bấm nhầm hoặc chưa chuyển tiền thật
  const handleRevokeTransaction = async (transaction) => {
    if (!user) return;
    try {
      const batch = writeBatch(db);
      transaction.pixels.forEach((pixelNum) => {
        const ref = doc(db, 'artifacts', appId, 'public', 'data', 'pixels', String(pixelNum));
        batch.delete(ref);
      });
      await batch.commit();
      showToast(`Đã thu hồi và khóa lại ${transaction.pixels.length} ô về trạng thái ẩn.`, 'info');
    } catch (error) {
      console.error('Lỗi thu hồi ô:', error);
      showToast('Không thể thu hồi giao dịch lúc này.', 'error');
    }
  };

  // Đặt lại 10 Ô Phần Thưởng về đúng 10 ô đầu tiên (01 -> 10)
  const handleResetFirstTenLuckyTiles = () => {
    const currentRewards = Object.values(settingsForm.luckyTiles || DEFAULT_LUCKY_TILES).map(
      (item) => item.reward
    );
    const nextLucky = {};
    for (let i = 1; i <= 10; i++) {
      nextLucky[String(i)] = {
        reward: currentRewards[i - 1] || DEFAULT_LUCKY_TILES[String(i)].reward
      };
    }
    setSettingsForm({
      ...settingsForm,
      luckyTiles: nextLucky
    });
    showToast('Đã đặt 10 ô phần thưởng vào 10 ô đầu tiên (01 → 10)! Nhớ bấm "Lưu".', 'info');
  };

  // Xáo trộn ngẫu nhiên lại vị trí 10 Ô May Mắn
  const handleShuffleLuckyTiles = () => {
    const currentRewards = Object.values(settingsForm.luckyTiles || DEFAULT_LUCKY_TILES).map(
      (item) => item.reward
    );
    const pool = Array.from({ length: 100 }, (_, i) => i + 1);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const nextLucky = {};
    for (let i = 0; i < 10; i++) {
      nextLucky[String(pool[i])] = {
        reward: currentRewards[i] || 'Phần quà đặc biệt từ BTC Ngũ Sắc Nương Mây'
      };
    }
    setSettingsForm({
      ...settingsForm,
      luckyTiles: nextLucky
    });
    showToast('Đã xáo trộn vị trí 10 ô may mắn! Nhớ bấm "Lưu cấu hình" để áp dụng.', 'info');
  };

  // Tải ảnh poster từ máy tính và nén qua Canvas để lưu Firestore mượt mà
  const handlePosterFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 900;
        canvas.width = MAX_SIZE;
        canvas.height = MAX_SIZE;
        const ctx = canvas.getContext('2d');

        // Cắt vuông chính giữa (center crop) để khớp hoàn hảo lưới 10x10
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, MAX_SIZE, MAX_SIZE);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);

        setSettingsForm((prev) => ({
          ...prev,
          customPosterDataUrl: compressedDataUrl
        }));
        showToast('Đã tải ảnh poster lên bản xem trước! Bấm "Lưu cấu hình" để cập nhật.', 'success');
      };
      img.src = event.target?.result;
    };
    reader.readAsDataURL(file);
  };

  // Mở form chỉnh sửa trực tiếp 1 ô trong Admin
  const openDirectEditPixel = (pixelNumber) => {
    const existing = pixelsMap[String(pixelNumber)];
    setAdminEditingPixel(pixelNumber);
    setAdminEditStatus(existing?.status || 'colored');
    setAdminEditName(existing?.donorName || '');
    setAdminEditMessage(existing?.message || '');
  };

  // Lưu chỉnh sửa trực tiếp 1 ô
  const handleSaveDirectPixel = async (e) => {
    e.preventDefault();
    if (!user || !adminEditingPixel) return;

    try {
      const pixelKey = String(adminEditingPixel);
      const ref = doc(db, 'artifacts', appId, 'public', 'data', 'pixels', pixelKey);

      if (adminEditStatus === 'available') {
        await deleteDoc(ref);
        showToast(`Đã khóa lại ô #${formatPixelCode(adminEditingPixel)} về trạng thái ẩn.`, 'info');
      } else {
        const luckyEntry = (settings.luckyTiles || DEFAULT_LUCKY_TILES)[pixelKey];
        const isLucky = Boolean(luckyEntry);
        await setDoc(ref, {
          pixelNumber: adminEditingPixel,
          status: 'colored',
          verified: true,
          donorName: adminEditName.trim() || 'Nhà hảo tâm ẩn danh',
          message: adminEditMessage.trim() || 'Đồng hành cùng Đông Ấm 2027',
          amount: settings.pricePerPixel,
          batchId: `admin_${Date.now()}_${adminEditingPixel}`,
          isLucky,
          reward: isLucky ? luckyEntry.reward : '',
          claimCode: isLucky ? generateClaimCode(adminEditingPixel) : '',
          updatedAt: Date.now()
        });
        showToast(`Đã mở khóa ô #${formatPixelCode(adminEditingPixel)} thành công!`, 'success');
      }
      setAdminEditingPixel(null);
    } catch (error) {
      console.error('Lỗi cập nhật ô pixel:', error);
      showToast('Lỗi khi lưu chỉnh sửa ô pixel.', 'error');
    }
  };

  // Lưu cài đặt chiến dịch, ngân hàng & 10 ô may mắn
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!user) return;

    try {
      const settingsRef = doc(db, 'artifacts', appId, 'public', 'data', 'config', 'campaign');
      const payload = {
        ...settingsForm,
        pricePerPixel: Number(settingsForm.pricePerPixel) || 30000
      };
      await setDoc(settingsRef, payload);
      showToast('Đã lưu toàn bộ cấu hình chiến dịch và danh sách 10 ô may mắn!', 'success');
    } catch (error) {
      console.error('Lỗi lưu cài đặt:', error);
      showToast('Không thể lưu cài đặt (ảnh quá lớn hoặc lỗi mạng). Vui lòng thử lại.', 'error');
    }
  };

  // Reset toàn bộ 100 ô về trạng thái ẩn
  const handleResetAllPixels = async () => {
    if (!user) return;
    try {
      const batch = writeBatch(db);
      for (let i = 1; i <= 100; i++) {
        if (pixelsMap[String(i)]) {
          const ref = doc(db, 'artifacts', appId, 'public', 'data', 'pixels', String(i));
          batch.delete(ref);
        }
      }
      await batch.commit();
      setIsResetConfirmOpen(false);
      setSelectedPixels([]);
      showToast('Đã khóa lại toàn bộ 100 ô về trạng thái ban đầu.', 'info');
    } catch (error) {
      console.error('Lỗi reset bức tranh:', error);
      showToast('Có lỗi xảy ra khi làm mới bức tranh.', 'error');
    }
  };

  // ==========================================
  // 9. GIAO DIỆN NGƯỜI DÙNG (RENDER)
  // ==========================================
  return (
    <div className="min-h-screen bg-amber-50/40 text-slate-900 font-sans selection:bg-amber-200 selection:text-slate-900 pb-28 md:pb-14">
      {/* Thông báo Toast nổi */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 max-w-md animate-bounce">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
              toast.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : toast.type === 'info'
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Thanh điều hướng trên cùng */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-amber-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 flex items-center justify-center text-white shadow-sm shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="truncate">
              <span className="text-xs font-semibold uppercase tracking-wider text-orange-600 block">
                Gây quỹ cộng đồng trực tuyến
              </span>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {settings.campaignTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100/80 text-amber-900 border border-amber-200">
              <Gift className="w-3.5 h-3.5 text-orange-600" />
              Ẩn giấu 10 Ô Phần Thưởng có quà!
            </span>

            <button
              onClick={() => {
                if (isAdminPanelOpen) {
                  setIsAdminPanelOpen(false);
                } else {
                  setIsPinModalOpen(true);
                }
              }}
              className="relative inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-slate-600" />
              <span>Quản trị viên</span>
              {stats.unverifiedCount > 0 && (
                <span
                  title="Số ô mới mở đang chờ đối soát sao kê"
                  className="absolute -top-1.5 -right-1.5 px-1.5 h-5 rounded-full bg-orange-500 text-white text-[11px] font-bold flex items-center justify-center shadow-sm"
                >
                  {stats.unverifiedCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Khu vực nội dung chính */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {/* Banner giới thiệu & Thanh tiến độ chiến dịch */}
        <section className="bg-white rounded-2xl border border-amber-200/70 shadow-sm p-5 sm:p-7 mb-6 sm:mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-bold">
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  <span>Chỉ {formatVND(settings.pricePerPixel)} / 1 ô mảnh ghép</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                  <Gift className="w-3.5 h-3.5 text-amber-600" />
                  <span>10 Ô Phần Thưởng bí mật từ BTC</span>
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
                {settings.campaignTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {settings.subtitle}
              </p>
            </div>

            {/* Thẻ thống kê số liệu trực tiếp */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
              <div className="bg-emerald-50/80 border border-emerald-200/70 rounded-xl p-3 sm:p-4">
                <div className="text-xs font-medium text-emerald-700 mb-1">Đã mở khóa</div>
                <div className="text-xl sm:text-2xl font-extrabold text-emerald-900">
                  {stats.openedCount}
                  <span className="text-sm font-semibold text-emerald-700">/100</span>
                </div>
                <div className="text-[11px] sm:text-xs font-bold text-emerald-700 mt-0.5">
                  {formatVND(stats.totalRaised)}
                </div>
              </div>

              <div className="bg-amber-50/80 border border-amber-200/70 rounded-xl p-3 sm:p-4">
                <div className="text-xs font-medium text-amber-800 mb-1">Mảnh còn ẩn</div>
                <div className="text-xl sm:text-2xl font-extrabold text-amber-950">
                  {stats.availableCount}
                </div>
                <div className="text-[11px] sm:text-xs font-medium text-amber-700 mt-0.5">
                  Sẵn sàng mở
                </div>
              </div>

              <div className="bg-rose-50/80 border border-rose-200/70 rounded-xl p-3 sm:p-4">
                <div className="text-xs font-medium text-rose-700 mb-1">Mục tiêu quỹ</div>
                <div className="text-lg sm:text-xl font-extrabold text-rose-950">
                  {formatVND(stats.targetAmount)}
                </div>
                <div className="text-[11px] sm:text-xs font-medium text-rose-700 mt-0.5">
                  100 mảnh ghép
                </div>
              </div>
            </div>
          </div>

          {/* Thanh tiến độ tổng thể */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs sm:text-sm font-semibold mb-2">
              <span className="text-slate-700 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-orange-500" />
                Hành trình hé lộ bức tranh: {stats.openedCount} / 100 mảnh ({stats.progressPercent}
                %)
              </span>
              <span className="text-orange-600 font-bold">
                {formatVND(stats.totalRaised)} / {formatVND(stats.targetAmount)}
              </span>
            </div>
            <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200/60">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 transition-all duration-700 ease-out"
                style={{ width: `${stats.progressPercent}%` }}
              />
            </div>
          </div>
        </section>

        {/* Bố cục 2 cột: Bức tranh 10x10 bên trái & Bảng Vàng Đóng Góp bên phải */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* CỘT TRÁI: LƯỚI BỨC TRANH 100 MẢNH GHÉP */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-amber-200/70 shadow-sm p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  Bức Tranh Ẩn 100 Mảnh Ghép (10×10)
                </h3>
                <p className="text-xs sm:text-sm text-slate-500">
                  Chọn 1 hoặc nhiều ô bất kỳ — Tự động mở mảnh tranh ngay sau khi chuyển khoản
                </p>
              </div>

              {/* Chú thích trạng thái */}
              <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-slate-200 border border-slate-300 inline-block" />
                  Chưa mở
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-orange-500 ring-2 ring-orange-200 inline-block" />
                  Đang chọn
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-gradient-to-tr from-amber-400 to-rose-500 inline-block" />
                  Đã mở
                </span>
              </div>
            </div>

            {/* Thanh công cụ Chọn nhiều ô nhanh */}
            <div className="mb-4 p-2.5 sm:p-3 rounded-xl bg-amber-50/70 border border-amber-200/70 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                Chọn nhanh ngẫu nhiên:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {[1, 3, 5, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleQuickSelectRandom(num)}
                    disabled={stats.availableCount === 0}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white hover:bg-orange-500 hover:text-white text-slate-800 border border-amber-200 shadow-2xs transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    +{num} ô ({formatVND(num * settings.pricePerPixel)})
                  </button>
                ))}
                {selectedPixels.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedPixels([])}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                  >
                    Bỏ chọn ({selectedPixels.length})
                  </button>
                )}
              </div>
            </div>

            {/* Khung lưới 10x10 cắt chính xác từng phần của ảnh Poster */}
            {loading ? (
              <div className="aspect-square w-full max-w-[560px] mx-auto rounded-2xl bg-slate-100 animate-pulse flex items-center justify-center text-slate-400 text-sm">
                Đang tải bức tranh thời gian thực...
              </div>
            ) : (
              <div className="relative max-w-[560px] mx-auto">
                <div className="relative aspect-square w-full rounded-2xl overflow-hidden shadow-lg border-4 border-amber-900/90 bg-amber-950">
                  {/* Ảnh Poster gốc nằm toàn diện phía dưới */}
                  <img
                    src={activePosterUrl}
                    alt="Bức tranh Ngũ Sắc Nương Mây"
                    className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
                  />

                  {/* Lớp lưới 10x10 đè lên trên: Ô đã mở sẽ trong suốt hoàn toàn để lộ mảnh ảnh sắc nét! */}
                  <div className="relative z-10 grid grid-cols-10 grid-rows-10 w-full h-full">
                    {Array.from({ length: 100 }, (_, idx) => {
                      const pixelNum = idx + 1;
                      const record = pixelsMap[String(pixelNum)];
                      const isOpened = record?.status === 'colored';
                      const isSelected = selectedPixels.includes(pixelNum);

                      return (
                        <button
                          key={pixelNum}
                          type="button"
                          onClick={() => handlePixelClick(pixelNum)}
                          title={
                            isOpened
                              ? `Mảnh #${formatPixelCode(pixelNum)} — ${record.donorName}${
                                  record.isLucky ? ' (Ô May Mắn!)' : ''
                                }`
                              : `Mảnh #${formatPixelCode(pixelNum)} (${formatVND(
                                  settings.pricePerPixel
                                )}) — Nhấn để chọn`
                          }
                          className={`relative flex items-center justify-center transition-all duration-300 select-none focus:outline-none cursor-pointer ${
                            isOpened
                              ? 'bg-transparent hover:ring-2 hover:ring-white/80 hover:z-10'
                              : isSelected
                              ? 'bg-orange-500/80 backdrop-blur-[1px] text-white ring-2 ring-inset ring-white z-10 shadow-inner'
                              : 'bg-slate-900/85 hover:bg-slate-800/75 text-slate-200 border-[0.5px] border-white/15 backdrop-blur-xs'
                          }`}
                        >
                          {/* Chỉ hiện số thứ tự khi mảnh chưa mở */}
                          {!isOpened && (
                            <span className="text-[10px] sm:text-xs font-bold tracking-tighter">
                              {formatPixelCode(pixelNum)}
                            </span>
                          )}

                          {/* Dấu tích khi đang được người dùng chọn */}
                          {!isOpened && isSelected && (
                            <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-white text-orange-600 flex items-center justify-center shadow-xs">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}

                          {/* Huy hiệu hộp quà vàng lấp lánh nếu là Ô May Mắn đã được mở */}
                          {isOpened && record?.isLucky && (
                            <span
                              title="Ô May Mắn trúng quà BTC!"
                              className="absolute top-0.5 right-0.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 text-amber-950 flex items-center justify-center shadow-md ring-1 ring-white animate-bounce"
                            >
                              <Gift className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Thẻ xem chi tiết mảnh ghép khi bấm vào một ô Đã mở */}
            {inspectedPixel && (
              <div className="mt-4 p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  {/* Ảnh thu nhỏ đúng mảnh ghép của ô đó */}
                  <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border-2 border-amber-400 shadow-xs relative bg-slate-900">
                    <div
                      className="w-full h-full"
                      style={{
                        backgroundImage: `url(${activePosterUrl})`,
                        backgroundSize: '1000% 1000%',
                        backgroundPosition: `${((inspectedPixel.number - 1) % 10) * (100 / 9)}% ${
                          Math.floor((inspectedPixel.number - 1) / 10) * (100 / 9)
                        }%`
                      }}
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-bold text-xs">
                        Mảnh #{formatPixelCode(inspectedPixel.number)}
                      </span>
                      <span className="font-bold text-slate-900 text-sm">
                        {inspectedPixel.donorName}
                      </span>
                      {inspectedPixel.isLucky && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 shadow-2xs">
                          <Gift className="w-3 h-3" /> Trúng Ô May Mắn!
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 mt-1 italic">
                      “{inspectedPixel.message}”
                    </p>
                    {inspectedPixel.isLucky && inspectedPixel.reward && (
                      <p className="text-xs font-semibold text-orange-700 mt-1">
                        Phần quà: {inspectedPixel.reward}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-1">
                      Mở lúc: {new Date(inspectedPixel.updatedAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setInspectedPixel(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-amber-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Thanh tổng kết số ô đã chọn & Nút thanh toán */}
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                {selectedPixels.length > 0 ? (
                  <div className="text-sm">
                    <span className="text-slate-600">Đã chọn </span>
                    <span className="font-bold text-slate-900">
                      {selectedPixels.length} ô (
                      {selectedPixels.map((n) => `#${formatPixelCode(n)}`).join(', ')})
                    </span>
                    <span className="text-slate-600"> × {formatVND(settings.pricePerPixel)} = </span>
                    <span className="font-extrabold text-orange-600 text-base">
                      {formatVND(totalDonationAmount)}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-slate-500">
                    Chạm vào nhiều ô trên tranh để ghép tên bạn và tăng cơ hội mở trúng{' '}
                    <strong className="text-amber-700">10 Ô Phần Thưởng</strong>!
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={openDonateModal}
                disabled={stats.availableCount === 0}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 shadow-sm hover:shadow transition-all disabled:opacity-50 shrink-0 cursor-pointer"
              >
                <Heart className="w-4 h-4 fill-current" />
                <span>
                  {selectedPixels.length > 0
                    ? `Mở ${selectedPixels.length} ô (${formatVND(totalDonationAmount)})`
                    : 'Chọn ô & Góp ấm ngay'}
                </span>
              </button>
            </div>
          </div>

          {/* CỘT PHẢI: BẢNG VÀNG ĐÓNG GÓP TRỰC TUYẾN */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-amber-200/70 shadow-sm p-4 sm:p-6 flex flex-col max-h-[760px]">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Bảng Vàng Đóng Góp
                  </h3>
                  <p className="text-xs text-slate-500">
                    Các mảnh ghép tự động hiển thị ngay khi đóng góp
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-xs font-bold">
                {donorFeed.length} lượt góp
              </span>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 mt-4 space-y-3">
              {donorFeed.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mx-auto mb-3">
                    <Users className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-slate-700">
                    Chưa có mảnh ghép nào được mở
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Hãy là người đầu tiên mở khóa mảnh tranh Ngũ Sắc Nương Mây và thử vận may với 10
                    ô quà tặng!
                  </p>
                </div>
              ) : (
                donorFeed.map((item) => {
                  const amount = item.pixels.length * settings.pricePerPixel;
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-slate-50/80 hover:bg-amber-50/40 border border-slate-200/80 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5 flex-wrap">
                          <span>{item.donorName}</span>
                          {item.luckyWins.length > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                              <Gift className="w-3 h-3 text-orange-600" /> Trúng {item.luckyWins.length} quà
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 shrink-0">
                          <CheckCircle2 className="w-3 h-3" /> Đã mở ô
                        </span>
                      </div>

                      {item.message && (
                        <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                          “{item.message}”
                        </p>
                      )}

                      <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-1">
                          {item.pixels.map((pNum) => {
                            const isLuckyPixel = item.luckyWins.some((w) => w.pixel === pNum);
                            return (
                              <span
                                key={pNum}
                                className={`px-1.5 py-0.5 rounded font-bold text-[10px] inline-flex items-center gap-0.5 ${
                                  isLuckyPixel
                                    ? 'bg-amber-400 text-amber-950 ring-1 ring-amber-600'
                                    : 'bg-orange-100 text-orange-800'
                                }`}
                              >
                                #{formatPixelCode(pNum)}
                                {isLuckyPixel && <Gift className="w-2.5 h-2.5" />}
                              </span>
                            );
                          })}
                        </div>

                        <span className="font-bold text-slate-800">{formatVND(amount)}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Thanh hành động cố định dưới đáy trên Mobile khi người dùng đang chọn ô */}
      {selectedPixels.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-white border-t border-amber-200 p-3 shadow-lg flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500">
              Đã chọn <strong className="text-slate-900">{selectedPixels.length} ô</strong> (
              {formatVND(settings.pricePerPixel)}/ô)
            </div>
            <div className="text-base font-extrabold text-orange-600">
              {formatVND(totalDonationAmount)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedPixels([])}
              className="px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100"
            >
              Xóa
            </button>
            <button
              onClick={openDonateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-orange-500 to-rose-500 shadow-sm"
            >
              <span>Tiếp tục mở ô</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 1: QUYÊN GÓP & QUÉT MÃ VIETQR MB BANK
      ========================================== */}
      {isDonateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden my-auto">
            {/* Header Modal */}
            <div className="px-5 py-4 bg-amber-50/70 border-b border-amber-200/70 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-orange-500 text-white flex items-center justify-center">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Mở Khóa {selectedPixels.length} Mảnh Ghép ({formatVND(totalDonationAmount)})
                  </h3>
                  <p className="text-xs text-slate-600">
                    Tọa độ đã chọn:{' '}
                    <span className="font-bold text-orange-700">
                      {selectedPixels.map((n) => `#${formatPixelCode(n)}`).join(', ')}
                    </span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsDonateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmTransfer} className="p-5 sm:p-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Cột thông tin người đóng góp */}
                <div className="md:col-span-6 space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Tên hiển thị trên bức tranh
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsAnonymous(!isAnonymous)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:text-orange-700 cursor-pointer"
                      >
                        {isAnonymous ? (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Hiện tên thật
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Góp ẩn danh
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      disabled={isAnonymous}
                      value={isAnonymous ? 'Nhà hảo tâm ẩn danh' : donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      placeholder="VD: Minh Anh, K68 Tâm lý học..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Lời chúc gửi điểm trường vùng cao
                    </label>
                    <textarea
                      rows={3}
                      value={donorMessage}
                      onChange={(e) => setDonorMessage(e.target.value)}
                      placeholder="Gửi một lời chúc ấm áp tới các em nhỏ..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                    />
                  </div>

                  {/* Thông tin chuyển khoản MB Bank & nút Copy */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Ngân hàng:</span>
                      <span className="font-bold text-slate-900">
                        {settings.bankId} — {settings.accountName}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Số tài khoản:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-slate-900 text-sm">
                          {settings.accountNo}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(settings.accountNo, 'acc')}
                          className="p-1 rounded bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                          title="Sao chép số tài khoản"
                        >
                          {copiedField === 'acc' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">
                        Tổng tiền ({selectedPixels.length} ô):
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-orange-600 text-sm">
                          {formatVND(totalDonationAmount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(totalDonationAmount, 'amount')}
                          className="p-1 rounded bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                          title="Sao chép số tiền"
                        >
                          {copiedField === 'amount' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="pt-1 border-t border-slate-200">
                      <span className="text-slate-500 block mb-1">Nội dung chuyển khoản:</span>
                      <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                        <code className="font-mono font-bold text-slate-900 text-xs break-all">
                          {transferSyntax}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(transferSyntax, 'syntax')}
                          className="p-1 rounded hover:bg-slate-100 text-slate-600 shrink-0 cursor-pointer"
                          title="Sao chép nội dung"
                        >
                          {copiedField === 'syntax' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cột mã QR VietQR */}
                <div className="md:col-span-6 flex flex-col items-center justify-center bg-slate-50 rounded-2xl border border-slate-200 p-4 text-center">
                  <span className="text-xs font-bold text-slate-700 mb-2">
                    Quét mã VietQR ({settings.bankId})
                  </span>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-xs w-56 h-56 flex items-center justify-center overflow-hidden">
                    <img
                      src={vietQrUrl}
                      alt="Mã QR chuyển khoản VietQR MB Bank"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
                    Đã điền sẵn số tiền{' '}
                    <strong className="text-slate-800">{formatVND(totalDonationAmount)}</strong> và
                    tọa độ <strong className="text-slate-800">{selectedPixels.length} ô</strong>.
                    Mảnh tranh sẽ tự động mở ngay sau khi bạn xác nhận!
                  </p>
                </div>
              </div>

              {/* Nút xác nhận hoàn tất */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  Mảnh tranh sẽ tự động mở ngay lập tức!
                </p>
                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setIsDonateModalOpen(false)}
                    className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {isVerifyingPayment
                        ? 'Đang xác nhận & mở ô...'
                        : isSubmitting
                        ? 'Đang xử lý...'
                        : 'Tôi đã chuyển khoản'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL CHÚC MỪNG TRÚNG Ô MAY MẮN
      ========================================== */}
      {luckyWinModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs overflow-y-auto">
          <div className="relative bg-white rounded-3xl border-4 border-amber-400 shadow-2xl w-full max-w-lg overflow-hidden my-auto text-center">
            {/* Dải trang trí pháo giấy trên cùng */}
            <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-6 py-6 text-white relative overflow-hidden">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center mx-auto mb-3 shadow-inner">
                <PartyPopper className="w-8 h-8 text-yellow-200" />
              </div>
              <span className="inline-block px-3 py-1 rounded-full bg-yellow-300 text-amber-950 text-xs font-extrabold uppercase tracking-wider mb-2">
                Chúc mừng bạn đã mở trúng Ô May Mắn!
              </span>
              <h3 className="text-xl sm:text-2xl font-extrabold">
                Quà Tặng Từ BTC Ngũ Sắc Nương Mây
              </h3>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600">
                Cảm ơn <strong className="text-slate-900">{luckyWinModalData.donorName}</strong> đã
                lan tỏa hơi ấm mùa đông! Bạn đã mở trúng{' '}
                <strong className="text-orange-600">
                  {luckyWinModalData.items.length} ô may mắn
                </strong>
                :
              </p>

              <div className="space-y-3 text-left">
                {luckyWinModalData.items.map((win) => (
                  <div
                    key={win.pixelNumber}
                    className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-950 text-sm">
                        <Gift className="w-4 h-4 text-orange-600" />
                        Ô May Mắn #{formatPixelCode(win.pixelNumber)}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-yellow-300 font-mono font-bold text-xs">
                        {win.claimCode}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-800">{win.reward}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500">
                        Chụp màn hình mã này gửi Fanpage để nhận quà
                      </span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(win.claimCode, win.claimCode)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                      >
                        {copiedField === win.claimCode ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" /> Đã chép
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Chép mã
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setLuckyWinModalData(null)}
                className="w-full py-3 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 shadow-md cursor-pointer"
              >
                Xem mảnh ghép của tôi trên bức tranh
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 2: NHẬP MÃ PIN QUẢN TRỊ VIÊN
      ========================================== */}
      {isPinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900">Xác thực Quản trị viên</h3>
              </div>
              <button
                onClick={() => {
                  setIsPinModalOpen(false);
                  setPinError('');
                }}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Nhập mã PIN Ban tổ chức để đối soát sao kê MB Bank, quản lý 10 ô may mắn hoặc tải ảnh
              poster mới. <br />
              <span className="inline-block mt-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                Mã PIN mặc định: <strong>2027</strong>
              </span>
            </p>

            <form onSubmit={handleUnlockAdmin} className="space-y-4">
              <div>
                <input
                  type="password"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Nhập mã PIN..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-center text-lg font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                {pinError && <p className="text-xs text-red-600 mt-1.5 font-medium">{pinError}</p>}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                Mở bảng điều khiển
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 3: BẢNG ĐIỀU KHIỂN QUẢN TRỊ VIÊN (ADMIN PANEL)
      ========================================== */}
      {isAdminPanelOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl overflow-hidden my-auto flex flex-col max-h-[90vh]">
            {/* Header Admin */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="font-bold text-base">Bảng Điều Khiển Ban Tổ Chức</h3>
                  <p className="text-xs text-slate-400">
                    Đối soát sao kê MB Bank, quản lý 10 ô may mắn & cấu hình bức tranh
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAdminPanelOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Thanh điều hướng Tabs */}
            <div className="px-6 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto shrink-0">
              <button
                onClick={() => setAdminTab('reconcile')}
                className={`py-3.5 px-4 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  adminTab === 'reconcile'
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <CheckCheck className="w-4 h-4" />
                <span>Đối soát giao dịch</span>
                {stats.unverifiedCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs bg-orange-500 text-white">
                    {stats.unverifiedCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setAdminTab('lucky')}
                className={`py-3.5 px-4 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  adminTab === 'lucky'
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Gift className="w-4 h-4" />
                <span>10 Ô Phần Thưởng</span>
              </button>

              <button
                onClick={() => setAdminTab('direct')}
                className={`py-3.5 px-4 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  adminTab === 'direct'
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Edit3 className="w-4 h-4" />
                <span>Chỉnh sửa từng ô</span>
              </button>

              <button
                onClick={() => setAdminTab('settings')}
                className={`py-3.5 px-4 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  adminTab === 'settings'
                    ? 'border-orange-500 text-orange-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Settings className="w-4 h-4" />
                <span>Cài đặt & Ảnh Poster</span>
              </button>
            </div>

            {/* Nội dung từng Tab */}
            <div className="p-6 overflow-y-auto flex-1">
              {/* TAB 1: ĐỐI SOÁT GIAO DỊCH TỰ ĐỘNG MỞ */}
              {adminTab === 'reconcile' && (
                <div>
                  <div className="mb-4 p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 leading-relaxed">
                    Các ô dưới đây đã được <strong>tự động mở khóa ngay lập tức</strong> khi người
                    dùng xác nhận chuyển khoản. Bạn hãy kiểm tra biến động số dư tài khoản{' '}
                    <strong>MB Bank ({settings.accountNo})</strong> để đánh dấu{' '}
                    <strong>Đã khớp sao kê</strong> hoặc <strong>Thu hồi / Khóa lại ô</strong> nếu
                    người dùng bấm nhầm.
                  </div>

                  {donorFeed.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <Clock className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-800">
                        Chưa có giao dịch mở ô nào được ghi nhận
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {donorFeed.map((tx) => {
                        const txAmount = tx.pixels.length * settings.pricePerPixel;
                        return (
                          <div
                            key={tx.id}
                            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                              tx.verified
                                ? 'border-emerald-200 bg-emerald-50/30'
                                : 'border-amber-200 bg-amber-50/40'
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-slate-900 text-sm">
                                  {tx.donorName}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-bold text-xs">
                                  {formatVND(txAmount)} ({tx.pixels.length} ô)
                                </span>
                                {tx.verified ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                                    <CheckCircle2 className="w-3 h-3" /> Đã khớp sao kê MB Bank
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900">
                                    <Clock className="w-3 h-3" /> Tự động mở (Chờ đối soát)
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-600">
                                Tọa độ:{' '}
                                <strong className="text-slate-900">
                                  {tx.pixels.map((n) => `#${formatPixelCode(n)}`).join(', ')}
                                </strong>{' '}
                                • {new Date(tx.updatedAt).toLocaleString('vi-VN')}
                              </div>
                              {tx.message && (
                                <p className="text-xs text-slate-600 italic">“{tx.message}”</p>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => handleRevokeTransaction(tx)}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Thu hồi / Khóa ô</span>
                              </button>
                              {!tx.verified && (
                                <button
                                  onClick={() => handleVerifyTransaction(tx)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-colors cursor-pointer"
                                >
                                  <Check className="w-4 h-4" />
                                  <span>Đã khớp sao kê</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: QUẢN LÝ 10 Ô MAY MẮN */}
              {adminTab === 'lucky' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200">
                    <div>
                      <h4 className="font-bold text-sm text-amber-950">
                        Danh sách 10 Ô Phần Thưởng bí mật (Mặc định: Ô 01 → Ô 10)
                      </h4>
                      <p className="text-xs text-amber-800 mt-0.5">
                        Bạn có thể chỉnh sửa tên phần quà, đưa về 10 ô đầu tiên (01–10) hoặc xáo
                        trộn vị trí, sau đó bấm <strong>Lưu danh sách 10 ô phần thưởng</strong>.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleResetFirstTenLuckyTiles}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 shadow-2xs cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Đặt về Ô 01 → 10</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleShuffleLuckyTiles}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 shadow-2xs cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-orange-600" />
                        <span>Xáo trộn ngẫu nhiên</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {Object.entries(settingsForm.luckyTiles || DEFAULT_LUCKY_TILES)
                      .sort((a, b) => Number(a[0]) - Number(b[0]))
                      .map(([pixelKey, info]) => {
                        const openedRecord = pixelsMap[pixelKey];
                        const isWon =
                          openedRecord?.status === 'colored' && openedRecord?.isLucky;

                        return (
                          <div
                            key={pixelKey}
                            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center gap-3"
                          >
                            <div className="flex items-center gap-2.5 shrink-0">
                              <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white font-extrabold text-sm flex items-center justify-center shadow-2xs">
                                #{formatPixelCode(Number(pixelKey))}
                              </span>
                              {isWon ? (
                                <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 text-xs font-bold">
                                  Đã trúng: {openedRecord.donorName} ({openedRecord.claimCode})
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-lg bg-slate-200/80 text-slate-600 text-xs font-medium">
                                  Chưa có người mở
                                </span>
                              )}
                            </div>

                            <input
                              type="text"
                              value={info.reward}
                              onChange={(e) =>
                                setSettingsForm({
                                  ...settingsForm,
                                  luckyTiles: {
                                    ...settingsForm.luckyTiles,
                                    [pixelKey]: { reward: e.target.value }
                                  }
                                })
                              }
                              placeholder="Nhập tên phần quà cho ô này..."
                              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm"
                            />
                          </div>
                        );
                      })}
                  </div>

                  <div className="flex justify-end pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={handleSaveSettings}
                      className="px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 cursor-pointer"
                    >
                      Lưu danh sách 10 ô may mắn
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: CHỈNH SỬA TRỰC TIẾP TỪNG Ô */}
              {adminTab === 'direct' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  <div className="md:col-span-7">
                    <p className="text-xs text-slate-500 mb-3">
                      Chọn một ô bất kỳ trên lưới để mở khóa thủ công (ví dụ: nhận tiền mặt trực
                      tiếp), sửa tên người góp hoặc khóa lại về trạng thái ẩn:
                    </p>
                    <div className="grid grid-cols-10 gap-1 p-2.5 bg-slate-900 rounded-xl">
                      {Array.from({ length: 100 }, (_, idx) => {
                        const num = idx + 1;
                        const rec = pixelsMap[String(num)];
                        const isOpened = rec?.status === 'colored';
                        const isLuckyConfig = Boolean(
                          (settings.luckyTiles || DEFAULT_LUCKY_TILES)[String(num)]
                        );
                        const isBeingEdited = adminEditingPixel === num;

                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() => openDirectEditPixel(num)}
                            className={`aspect-square rounded text-[10px] font-bold flex items-center justify-center relative cursor-pointer ${
                              isOpened
                                ? 'bg-emerald-500 text-white'
                                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                            } ${isBeingEdited ? 'ring-2 ring-white scale-110 z-10' : ''}`}
                          >
                            {formatPixelCode(num)}
                            {isLuckyConfig && (
                              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="md:col-span-5">
                    {adminEditingPixel ? (
                      <form
                        onSubmit={handleSaveDirectPixel}
                        className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm text-slate-900">
                            Chỉnh sửa Mảnh #{formatPixelCode(adminEditingPixel)}
                          </span>
                          {(settings.luckyTiles || DEFAULT_LUCKY_TILES)[
                            String(adminEditingPixel)
                          ] && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[11px] font-bold">
                              Ô May Mắn
                            </span>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Trạng thái mảnh ghép
                          </label>
                          <select
                            value={adminEditStatus}
                            onChange={(e) => setAdminEditStatus(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                          >
                            <option value="colored">Đã mở khóa (Lộ mảnh tranh)</option>
                            <option value="available">Khóa lại (Ẩn mảnh tranh)</option>
                          </select>
                        </div>

                        {adminEditStatus !== 'available' && (
                          <>
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">
                                Tên người đóng góp
                              </label>
                              <input
                                type="text"
                                value={adminEditName}
                                onChange={(e) => setAdminEditName(e.target.value)}
                                placeholder="Nhập tên mạnh thường quân..."
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">
                                Lời chúc
                              </label>
                              <textarea
                                rows={2}
                                value={adminEditMessage}
                                onChange={(e) => setAdminEditMessage(e.target.value)}
                                placeholder="Nhập lời chúc..."
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                              />
                            </div>
                          </>
                        )}

                        <div className="flex items-center gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setAdminEditingPixel(null)}
                            className="flex-1 py-2 rounded-lg text-xs font-semibold text-slate-600 bg-white border border-slate-200 cursor-pointer"
                          >
                            Hủy
                          </button>
                          <button
                            type="submit"
                            className="flex-1 py-2 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 cursor-pointer"
                          >
                            Lưu thay đổi
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="h-full flex items-center justify-center p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                        Nhấn vào một ô số bên trái để mở khóa thủ công hoặc chỉnh sửa thông tin
                        mạnh thường quân.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: CÀI ĐẶT CHIẾN DỊCH, NGÂN HÀNG & TẢI ẢNH POSTER */}
              {adminTab === 'settings' && (
                <form onSubmit={handleSaveSettings} className="space-y-6">
                  {/* Khu vực tải ảnh Poster gốc từ máy tính */}
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-24 h-24 rounded-xl overflow-hidden border-2 border-amber-400 shrink-0 bg-slate-900">
                      <img
                        src={settingsForm.customPosterDataUrl || defaultPosterUrl}
                        alt="Xem trước ảnh poster"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 text-center sm:text-left">
                      <h4 className="font-bold text-sm text-slate-900 flex items-center justify-center sm:justify-start gap-1.5">
                        <ImageIcon className="w-4 h-4 text-orange-600" />
                        Ảnh Poster Ẩn Dưới Lưới 100 Ô
                      </h4>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        Hiện đang sử dụng poster chủ đề <strong>Ngũ Sắc Nương Mây</strong>. Bạn có
                        thể tải file ảnh gốc từ máy tính để thay thế bất cứ lúc nào.
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handlePosterFileUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white hover:bg-orange-50 text-slate-800 border border-slate-300 shadow-2xs cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-orange-600" />
                          <span>Tải ảnh từ máy tính</span>
                        </button>
                        {settingsForm.customPosterDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setSettingsForm({ ...settingsForm, customPosterDataUrl: '' })
                            }
                            className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                          >
                            Dùng lại ảnh mặc định
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Tên chiến dịch
                      </label>
                      <input
                        type="text"
                        required
                        value={settingsForm.campaignTitle}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, campaignTitle: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Mô tả ngắn dưới tiêu đề
                      </label>
                      <input
                        type="text"
                        value={settingsForm.subtitle}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, subtitle: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Mệnh giá mỗi ô (VNĐ)
                      </label>
                      <input
                        type="number"
                        min={1000}
                        step={1000}
                        required
                        value={settingsForm.pricePerPixel}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            pricePerPixel: Number(e.target.value)
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Mã tiền tố cú pháp chuyển khoản
                      </label>
                      <input
                        type="text"
                        required
                        value={settingsForm.campaignPrefix}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, campaignPrefix: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Ngân hàng nhận quỹ (VietQR)
                      </label>
                      <select
                        value={settingsForm.bankId}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, bankId: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        {POPULAR_BANKS.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.id} - {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Số tài khoản ngân hàng
                      </label>
                      <input
                        type="text"
                        required
                        value={settingsForm.accountNo}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, accountNo: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Tên chủ tài khoản (Không dấu)
                      </label>
                      <input
                        type="text"
                        required
                        value={settingsForm.accountName}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, accountName: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Mã PIN Quản trị viên
                      </label>
                      <input
                        type="text"
                        required
                        value={settingsForm.adminPin}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, adminPin: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                    <div>
                      {!isResetConfirmOpen ? (
                        <button
                          type="button"
                          onClick={() => setIsResetConfirmOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Khóa lại toàn bộ 100 ô</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-red-700">Chắc chắn xóa hết?</span>
                          <button
                            type="button"
                            onClick={handleResetAllPixels}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                          >
                            Xác nhận xóa
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsResetConfirmOpen(false)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 cursor-pointer"
                          >
                            Hủy
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 shadow-sm cursor-pointer"
                    >
                      Lưu cấu hình chiến dịch
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}