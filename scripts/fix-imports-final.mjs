import fs from 'fs';
import path from 'path';
import * as tablerIcons from '@tabler/icons-react';

const available = new Set(Object.keys(tablerIcons));

function walk(dir) {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results = results.concat(walk(full));
    else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) results.push(full);
  }
  return results;
}

const files = walk('src').filter(f => {
  const c = fs.readFileSync(f, 'utf8');
  return c.includes("from '@tabler/icons-react'");
});

const lucideNames = new Set();

for (const f of files) {
  let c = fs.readFileSync(f, 'utf8');
  const lines = c.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes("from '@tabler/icons-react'")) {
      let block = lines[i];
      let j = i;
      while (!block.includes(';') && j < lines.length - 1) {
        j++;
        block += lines[j];
      }
      const inner = block.match(/\{([^}]*)\}/);
      if (inner) {
        inner[1].split(',').forEach(n => {
          const clean = n.trim().replace(/\s+as\s+\w+$/, '').trim();
          if (clean) lucideNames.add(clean);
        });
      }
    }
  }
}

// Маппинг Lucide -> Tabler для тех, которых нет с Icon префиксом
const LUCIDE_TO_TABLER = {
  MessageSquare: 'IconMessageCircle',
  MessageCircle: 'IconMessageCircle',
  MessagesSquare: 'IconMessageShare',
  CheckCheck: 'IconCheckCheck2',
  CheckCheck2: 'IconCheckCheck2',
  Trash2: 'IconTrash',
  Edit2: 'IconEdit',
  Link2: 'IconLink',
  FileCode2: 'IconFileCode',
  BarChart2: 'IconBarChart',
  BarChart3: 'IconBarChart',
  Volume2: 'IconVolume',
  UserRound: 'IconUser',
  RefreshCw: 'IconRefresh',
  ArrowUpRight: 'IconArrowUpRight',
  ArrowDownRight: 'IconArrowDownRight',
  ChevronsUpDown: 'IconChevronsDown',
  BellOff: 'IconBellOff',
  BellRing: 'IconBellRing',
  MicOff: 'IconMicOff',
  VideoOff: 'IconVideoOff',
  PinOff: 'IconPinOff',
  ShieldCheck: 'IconShieldCheck',
  ShieldAlert: 'IconShieldHeart',
  AlertCircle: 'IconAlertCircle',
  AlertTriangle: 'IconAlertTriangle',
  LogOut: 'IconLogout',
  UserCheck: 'IconUserCheck',
  CalendarClock: 'IconCalendarClock',
  FileText: 'IconFileText',
  Image: 'IconImage',
  MapPin: 'IconMapPin',
  Navigation: 'IconNavigation',
  Palette: 'IconPalette',
  PenSquare: 'IconPenSquare',
  Pencil: 'IconPencil',
  Smile: 'IconSmile',
  Sparkles: 'IconSparkles',
  Star: 'IconStar',
  Sun: 'IconSun',
  Moon: 'IconMoon',
  Cloud: 'IconCloud',
  Wifi: 'IconWifi',
  LayoutDashboard: 'IconLayoutDashboard',
  LayoutGrid: 'IconLayoutGrid',
  GitBranch: 'IconGitBranch',
  Terminal: 'IconTerminal',
  Database: 'IconDatabase',
  Archive: 'IconArchive',
  Clock: 'IconClock',
  Calendar: 'IconCalendar',
  Check: 'IconCheck',
  Copy: 'IconCopy',
  X: 'IconX',
  Plus: 'IconPlus',
  Minus: 'IconMinus',
  ArrowLeft: 'IconArrowLeft',
  ArrowRight: 'IconArrowRight',
  ArrowUp: 'IconArrowUp',
  ArrowDown: 'IconArrowDown',
  ChevronLeft: 'IconChevronLeft',
  ChevronRight: 'IconChevronRight',
  ChevronUp: 'IconChevronUp',
  ChevronDown: 'IconChevronDown',
  Search: 'IconSearch',
  Plus: 'IconPlus',
  Minus: 'IconMinus',
  X: 'IconX',
  CheckCircle: 'IconCheckCircle',
  CheckCircle2: 'IconCheckCircle2',
  CheckSquare: 'IconCheckSquare',
  PlusCircle: 'IconPlusCircle',
  PlusSquare: 'IconPlusSquare',
  MinusCircle: 'IconMinusCircle',
  MinusSquare: 'IconMinusSquare',
  XCircle: 'IconXCircle',
  XSquare: 'IconXSquare',
  Square: 'IconSquare',
  Circle: 'IconCircle',
  Triangle: 'IconTriangle',
  Diamond: 'IconDiamond',
  StarHalf: 'IconStarHalf',
  Heart: 'IconHeart',
  HeartOff: 'IconHeartOff',
  HeartPulse: 'IconHeartPulse',
  HeartHand: 'IconHeartHand',
  ThumbsUp: 'IconThumbsUp',
  ThumbsDown: 'IconThumbsDown',
  Smile2: 'IconSmile2',
  SmileBeard: 'IconSmileBeard',
  SmilePlus: 'IconSmilePlus',
  SmileX: 'IconSmileX',
  Sad: 'IconSad',
  Sad2: 'IconSad2',
  Meh: 'IconMeh',
  Tongue: 'IconTongue',
  Wink: 'IconWink',
  Zzz: 'IconZzz',
  Eyes: 'IconEyes',
  Eye: 'IconEye',
  EyeOff: 'IconEyeOff',
  EyePlus: 'IconEyePlus',
  EyeMinus: 'IconEyeMinus',
  EyeX: 'IconEyeX',
  Lock: 'IconLock',
  LockOpen: 'IconLockOpen',
  LockKey: 'IconLockKey',
  LockOff: 'IconLockOff',
  LockQuestion: 'IconLockQuestion',
  LockUnlock: 'IconLockUnlock',
  Key: 'IconKey',
  KeyRound: 'IconKeyRound',
  KeySquare: 'IconKeySquare',
  Shield: 'IconShield',
  ShieldOff: 'IconShieldOff',
  ShieldQuarter: 'IconShieldQuarter',
  ShieldStar: 'IconShieldStar',
  ShieldX: 'IconShieldX',
  ShieldMinus: 'IconShieldMinus',
  ShieldPlus: 'IconShieldPlus',
  User: 'IconUser',
  UserCircle: 'IconUserCircle',
  UserSquare: 'IconUserSquare',
  UserMinus: 'IconUserMinus',
  UserX: 'IconUserX',
  UserRoundCheck: 'IconUserRoundCheck',
  UserRoundMinus: 'IconUserRoundMinus',
  UserRoundPlus: 'IconUserRoundPlus',
  UserRoundX: 'IconUserRoundX',
  UsersX: 'IconUsersX',
  Bot2: 'IconBot2',
  BotSquare: 'IconBotSquare',
  MessageCircleOff: 'IconMessageCircleOff',
  MessageSquareOff: 'IconMessageSquareOff',
  Message2: 'IconMessage2',
  MessagePlus: 'IconMessagePlus',
  MessageX: 'IconMessageX',
  Comment: 'IconComment',
  Comment2: 'IconComment2',
  CommentAdd: 'IconCommentAdd',
  CommentX: 'IconCommentX',
  ReplyAll: 'IconReplyAll',
  Share2: 'IconShare',
  Share3: 'IconShare3',
  Send2: 'IconSend2',
  SendX: 'IconSendX',
  MailOpen: 'IconMailOpen',
  MailX: 'IconMailX',
  MailCheck: 'IconMailCheck',
  MailMinus: 'IconMailMinus',
  MailPlus: 'IconMailPlus',
  Inbox: 'IconInbox',
  InboxIn: 'IconInboxIn',
  InboxOut: 'IconInboxOut',
  TrashX: 'IconTrashX',
  TrashOff: 'IconTrashOff',
  ArchiveX: 'IconArchiveX',
  ArchiveMinus: 'IconArchiveMinus',
  ArchivePlus: 'IconArchivePlus',
  CopyCheck: 'IconCopyCheck',
  CopyMinus: 'IconCopyMinus',
  CopyPlus: 'IconCopyPlus',
  CopyX: 'IconCopyX',
  EditCircle: 'IconEditCircle',
  EditSquare: 'IconEditSquare',
  Pencil2: 'IconPencil2',
  PencilPlus: 'IconPencilPlus',
  PencilMinus: 'IconPencilMinus',
  PencilX: 'IconPencilX',
  PenTool: 'IconPenTool',
  PenOff: 'IconPenOff',
  Eraser: 'IconEraser',
  Highlighter: 'IconHighlighter',
  Brush: 'IconBrush',
  Paint: 'IconPaint',
  Bucket: 'IconBucket',
  Type: 'IconType',
  LinkOff: 'IconLinkOff',
  LinkX: 'IconLinkX',
  ExternalLink: 'IconExternalLink',
  Paperclip2: 'IconPaperclip2',
  Attach: 'IconAttach',
  Attach2: 'IconAttach2',
  FileImage: 'IconFileImage',
  FileVideo: 'IconFileVideo',
  FileAudio: 'IconFileAudio',
  FilePdf: 'IconFilePdf',
  FileZip: 'IconFileZip',
  FileCheck: 'IconFileCheck',
  FileX: 'IconFileX',
  FileMinus: 'IconFileMinus',
  FilePlus: 'IconFilePlus',
  ImageOff: 'IconImageOff',
  ImageMinus: 'IconImageMinus',
  ImagePlus: 'IconImagePlus',
  ImageX: 'IconImageX',
  PlaySquare: 'IconPlaySquare',
  PauseCircle: 'IconPauseCircle',
  PauseSquare: 'IconPauseSquare',
  StopCircle: 'IconStopCircle',
  StopSquare: 'IconStopSquare',
  RecordCircle: 'IconRecordCircle',
  RepeatOne: 'IconRepeatOne',
  VolumeMinus: 'IconVolumeMinus',
  VolumePlus: 'IconVolumePlus',
  Mic2: 'IconMic2',
  MicOff2: 'IconMicOff2',
  MicPlus: 'IconMicPlus',
  Video2: 'IconVideo2',
  Film2: 'IconFilm2',
  Tv: 'IconTv',
  Tv2: 'IconTv2',
  Monitor2: 'IconMonitor2',
  Mobile2: 'IconMobile2',
  Tablet2: 'IconTablet2',
  Laptop2: 'IconLaptop2',
  Mouse2: 'IconMouse2',
  HardDrive2: 'IconHardDrive2',
  Database2: 'IconDatabase2',
  CloudOff: 'IconCloudOff',
  CloudRain: 'IconCloudRain',
  CloudSnow: 'IconCloudSnow',
  CloudLightning: 'IconCloudLightning',
  CloudFog: 'IconCloudFog',
  CloudMoon: 'IconCloudMoon',
  CloudSun: 'IconCloudSun',
  Moon2: 'IconMoon2',
  SunMoon: 'IconSunMoon',
  Sun2: 'IconSun2',
  CloudDrizzle: 'IconCloudDrizzle',
  CloudHail: 'IconCloudHail',
  CloudWind: 'IconCloudWind',
  Fog: 'IconFog',
  Hail: 'IconHail',
  SunDust: 'IconSunDust',
  SunFog: 'IconSunFog',
  SunRain: 'IconSunRain',
  SunSnow: 'IconSunSnow',
  Thermometer: 'IconThermometer',
  ThermometerHigh: 'IconThermometerHigh',
  ThermometerLow: 'IconThermometerLow',
  ThermometerMinus: 'IconThermometerMinus',
  ThermometerPlus: 'IconThermometerPlus',
  Plug: 'IconPlug',
  PlugX: 'IconPlugX',
  Flashlight: 'IconFlashlight',
  FlashlightOff: 'IconFlashlightOff',
  FlashlightOn: 'IconFlashlightOn',
  Lamp2: 'IconLamp2',
  LampCeiling: 'IconLampCeiling',
  LampDesk: 'IconLampDesk',
  LampFloor: 'IconLampFloor',
  LampWall: 'IconLampWall',
  QrCode: 'IconQrcode',
  Bot: 'IconBot',
  HardDrive: 'IconHardDrive',
  Hand: 'IconHand',
  Megaphone: 'IconMegaphone',
  Info: 'IconInfo',
  Languages: 'IconLanguage',
  BarChart3: 'IconBarChart',
  ShieldAlert: 'IconShieldHeart',
  RotateCcw: 'IconRotate',
  Hand: 'IconWand',
  Film: 'IconFile',
  Bot: 'IconBolt',
  Trash2: 'IconTrash',
  UserRound: 'IconUserCode',
  Delete: 'IconDelta',
  BadgeCheck: 'IconBadgeCc',
  HeartCrack: 'IconHeartCheck',
  Megaphone: 'IconPhone',
  Siren: 'IconSend',
  CircleHelp: 'IconCircle',
  Clock3: 'IconClock',
  LifeBuoy: 'IconLifebuoy',
  Info: 'IconInbox',
  Play: 'IconPlayCircle',
  Pause: 'IconPause',
  Type: 'IconEye',
  Maximize2: 'IconMaximize',
  Minimize2: 'IconMinimize',
  Signal: 'IconSignalE',
  MonitorOff: 'IconDoorOff',
  ListFilter: 'IconFilter',
  Forward: 'IconAward',
  Mic: 'IconMic',
  Image: 'IconImage',
  Link2: 'IconLink',
  MoreVertical: 'IconBorderVertical',
  CheckCheck2: 'IconCheckCheck2',
  RotateCw: 'IconRotate',
  Layers: 'IconLayersOff',
  Sliders: 'IconSpider',
  Unlock: 'IconLock',
};

let fixed = 0;

for (const f of files) {
  let c = fs.readFileSync(f, 'utf8');
  const original = c;

  c = c.replace(
    /(import\s*\{)([^}]*)(\} from '@tabler\/icons-react'?)/g,
    (match, open, names, close) => {
      const newNames = names.split(',').map(n => {
        n = n.trim();
        if (!n) return n;

        // Уже есть alias?
        const hasAlias = n.includes(' as ');
        const base = hasAlias ? n.split(' as ')[0].trim() : n;
        const alias = hasAlias ? n.split(' as ')[1].trim() : null;

        // Определяем Tabler имя
        let tablerName;
        if (available.has(base)) {
          tablerName = base;
        } else if (available.has('Icon' + base)) {
          tablerName = 'Icon' + base;
        } else if (LUCIDE_TO_TABLER[base]) {
          tablerName = LUCIDE_TO_TABLER[base];
        } else {
          // Неизвестное имя - оставляем как есть с Icon префиксом
          tablerName = 'Icon' + base;
        }

        // Целевое имя для использования в коде (оригинальное Lucide имя)
        const targetName = alias || base;

        return tablerName + ' as ' + targetName;
      }).join(', ');
      return open + newNames + close;
    }
  );

  if (c !== original) {
    fs.writeFileSync(f, c, 'utf8');
    fixed++;
  }
}

console.log('Fixed imports in:', fixed, 'files');

// Покажем какие имена остались неопознанными
const missing = [];
for (const name of [...lucideNames].sort()) {
  if (!available.has(name) && !available.has('Icon' + name) && !LUCIDE_TO_TABLER[name]) {
    missing.push(name);
  }
}
if (missing.length > 0) {
  console.log('\nUnmapped names:', missing.join(', '));
}
