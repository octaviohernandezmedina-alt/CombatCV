import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './lib/supabaseClient';

const DISCIPLINES = [
  'Boxeo',
  'MMA',
  'Brazilian Jiu-Jitsu',
  'Muay Thai',
  'Kickboxing',
  'Lucha olímpica',
  'Judo',
  'Karate',
  'Taekwondo',
  'Jiu-Jitsu tradicional',
];

const CDMX_BOROUGHS = [
  { name: 'Álvaro Obregón', lat: 19.3586, lng: -99.2036 },
  { name: 'Azcapotzalco', lat: 19.4869, lng: -99.1859 },
  { name: 'Benito Juárez', lat: 19.3984, lng: -99.1576 },
  { name: 'Coyoacán', lat: 19.35, lng: -99.162 },
  { name: 'Cuajimalpa de Morelos', lat: 19.3569, lng: -99.2908 },
  { name: 'Cuauhtémoc', lat: 19.4326, lng: -99.1332 },
  { name: 'Gustavo A. Madero', lat: 19.4829, lng: -99.1135 },
  { name: 'Iztacalco', lat: 19.3956, lng: -99.0978 },
  { name: 'Iztapalapa', lat: 19.3553, lng: -99.0622 },
  { name: 'La Magdalena Contreras', lat: 19.3022, lng: -99.2244 },
  { name: 'Miguel Hidalgo', lat: 19.4368, lng: -99.2007 },
  { name: 'Milpa Alta', lat: 19.1924, lng: -99.0231 },
  { name: 'Tláhuac', lat: 19.2869, lng: -99.0049 },
  { name: 'Tlalpan', lat: 19.2896, lng: -99.1674 },
  { name: 'Venustiano Carranza', lat: 19.4195, lng: -99.1136 },
  { name: 'Xochimilco', lat: 19.2579, lng: -99.1056 },
];

const BOROUGH_COORDS = CDMX_BOROUGHS.reduce((acc, b) => {
  acc[b.name] = { lat: b.lat, lng: b.lng };
  return acc;
}, {});

function getBoroughCoords(boroughName, fallbackLat, fallbackLng) {
  if (typeof fallbackLat === 'number' && typeof fallbackLng === 'number') {
    return { lat: fallbackLat, lng: fallbackLng };
  }
  if (boroughName && BOROUGH_COORDS[boroughName]) {
    return BOROUGH_COORDS[boroughName];
  }
  return { lat: 19.4326, lng: -99.1332 };
}

function getDeterministicOffset(seedStr) {
  let hash = 0;
  const s = String(seedStr || 'seed');
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) % 100000;
  }
  const angle = ((hash % 360) * Math.PI) / 180;
  const radius = 0.0035 + ((hash % 100) / 100) * 0.007;
  return {
    dLat: Math.sin(angle) * radius,
    dLng: Math.cos(angle) * radius * 1.15,
  };
}

const ROLES = ['Atleta', 'Coach', 'Gimnasio / Dojo'];
const PROFILE_TAGS = ['Competidor', 'Coach', 'Compañero de entreno'];
const SKILL_LEVELS = ['Principiante', 'Intermedio', 'Avanzado', 'Competidor', 'Profesional'];
const ACTIVITY_TYPES = ['Open Mat', 'Entrenar juntos', 'Interclub', 'Seminario', 'Aviso de gym'];
const REQUEST_STATUSES = ['Pendiente', 'Aceptada', 'Declinada'];
const FEEDBACK_CATEGORIES = ['Mejora', 'Error / Bug', 'Club o alianza', 'Otro'];
const ADMIN_EMAIL = 'octaviohernandezmedina@gmail.com';
const PENDING_BIO_DEFAULT = 'Pendiente de validación por administrador.';
const DEFAULT_RECORD = '0 - 0 - 0';
const COPY_STORAGE_KEY = 'combatcv_ui_copy_v1';
const THEME_STORAGE_KEY = 'combatcv_ui_theme_v1';
const COOKIE_STORAGE_KEY = 'combatcv_cookie_prefs_v1';
const PROFILE_TAGS_STORAGE_KEY = 'combatcv_profile_tags_v1';
const BLOCKED_PROFILES_STORAGE_KEY = 'combatcv_blocked_profiles_v1';
const REPORTS_STORAGE_KEY = 'combatcv_safety_reports_v1';
const POST_DRAFT_STORAGE_KEY = 'combatcv_post_draft_v1';
const PROFILE_DRAFT_STORAGE_KEY = 'combatcv_profile_draft_v1';

const DEFAULT_UI_COPY = {
  brandName: 'CombatCV',
  brandSubtitle: 'CDMX · Open Mats',
  heroEyebrow: 'Red interclubes',
  heroTitle: 'Open mats, entrenar juntos y cartas de combate en CDMX.',
  heroSubtitle:
    'Publica convocatorias entre gimnasios, reacciona a sesiones de otros clubes, envía invitaciones privadas y gestiona tu carta validada.',
  pendingBannerText: 'Tu perfil ha sido creado, ahora espera a que un administrador te valide.',
  tabInicio: 'Inicio',
  tabTablero: 'Tablero',
  tabComunidad: 'Comunidad',
  tabEncuentros: 'Encuentros',
  tabMapa: 'Mapa',
  tabCarta: 'Mi carta',
  tabAdmin: 'Admin',
};

const FONT_OPTIONS = [
  { id: 'sans', label: 'Moderna (Sans)', css: 'ui-sans-serif, system-ui, sans-serif' },
  { id: 'serif', label: 'Editorial (Serif)', css: 'Georgia, Cambria, "Times New Roman", serif' },
  { id: 'condensed', label: 'Deportiva (Impact)', css: '"Arial Narrow", Impact, sans-serif' },
];

const DEFAULT_UI_THEME = {
  bgColor: '#f4efe4',
  surfaceColor: '#fbf8f1',
  accentColor: '#b8924a',
  inkColor: '#161513',
  fontId: 'sans',
};

const DEFAULT_COOKIE_PREFS = {
  essential: true,
  preferences: true,
  analytics: false,
};

function loadSavedCopy() {
  try {
    const raw = localStorage.getItem(COPY_STORAGE_KEY);
    if (!raw) return DEFAULT_UI_COPY;
    return { ...DEFAULT_UI_COPY, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_UI_COPY;
  }
}

function loadSavedTheme() {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_UI_THEME;
    return { ...DEFAULT_UI_THEME, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_UI_THEME;
  }
}

function loadCookiePrefs() {
  try {
    const raw = localStorage.getItem(COOKIE_STORAGE_KEY);
    if (!raw) return DEFAULT_COOKIE_PREFS;
    return { ...DEFAULT_COOKIE_PREFS, ...JSON.parse(raw), essential: true };
  } catch {
    return DEFAULT_COOKIE_PREFS;
  }
}

function loadProfileTagsMap() {
  try {
    const raw = localStorage.getItem(PROFILE_TAGS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function loadBlockedIds() {
  try {
    const raw = localStorage.getItem(BLOCKED_PROFILES_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function loadReports() {
  try {
    const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function loadPostDraft() {
  try {
    const raw = localStorage.getItem(POST_DRAFT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function loadProfileDraft() {
  try {
    const raw = localStorage.getItem(PROFILE_DRAFT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getProfileDisciplines(profile) {
  if (Array.isArray(profile?.disciplines) && profile.disciplines.length > 0) {
    return profile.disciplines;
  }
  return profile?.primary_discipline ? [profile.primary_discipline] : [];
}

function isClubProfile(profile) {
  return profile?.role === 'Gimnasio / Dojo';
}

function getLevelNumber(level) {
  const map = { Principiante: '01', Intermedio: '02', Avanzado: '03', Competidor: '04', Profesional: '05' };
  return map[level] || '01';
}

function getMedalLabel(level) {
  const map = {
    Principiante: 'Principiante',
    Marfil: 'Principiante',
    Intermedio: 'Intermedio',
    Bronce: 'Intermedio',
    Avanzado: 'Avanzado',
    Plata: 'Avanzado',
    Competidor: 'Competidor',
    Oro: 'Competidor',
    Profesional: 'Profesional',
    Rainbow: 'Profesional',
  };
  return map[level] || 'Principiante';
}

function getCardShareUrl(profileId) {
  const base = `${window.location.origin}${window.location.pathname}`;
  if (!profileId || profileId === 'preview') return base;
  return `${base}?card=${encodeURIComponent(profileId)}`;
}

function BrandSplashScreen({ brandName, brandSubtitle, theme, onSkip }) {
  return (
    <div
      style={{ backgroundColor: theme.bgColor, color: theme.inkColor }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6"
    >
      <div
        style={{ backgroundColor: `${theme.accentColor}28` }}
        className="pointer-events-none absolute h-72 w-72 rounded-full blur-3xl"
      />
      <div className="relative flex flex-col items-center text-center">
        <div className="animate-pulse rounded-3xl border-2 border-[#c6a769] bg-[#161513] p-1.5 shadow-2xl">
          <img
            src="/logo.jpeg"
            alt={brandName}
            className="h-24 w-24 rounded-2xl object-cover"
          />
        </div>
        <h2 className="mt-4 text-2xl font-black uppercase tracking-[0.18em]">
          {brandName}
        </h2>
        <p style={{ color: theme.accentColor }} className="mt-1 text-[11px] font-extrabold uppercase tracking-[0.22em]">
          {brandSubtitle}
        </p>
        <div className="mt-5 h-1 w-36 overflow-hidden rounded-full bg-[#e0d4bc]">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-[#161513]" />
        </div>
        {onSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="mt-5 rounded-full border border-[#d6c29a] bg-white/90 px-4 py-1.5 text-[11px] font-bold text-[#161513]"
          >
            Entrar ahora
          </button>
        )}
      </div>
    </div>
  );
}

function ensureLeafletLoaded() {
  return new Promise((resolve, reject) => {
    if (window.L) return resolve(window.L);
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    const existing = document.getElementById('leaflet-js');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.L));
      existing.addEventListener('error', () => reject(new Error('Leaflet load error')));
      return;
    }
    const script = document.createElement('script');
    script.id = 'leaflet-js';
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = () => reject(new Error('Leaflet load error'));
    document.head.appendChild(script);
  });
}

function CdmxLeafletMap({ isActive, profiles, selectedBorough, onSelectProfile }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const [mapStatus, setMapStatus] = useState('loading');

  useEffect(() => {
    if (!isActive) return;
    let cancelled = false;
    ensureLeafletLoaded()
      .then((L) => {
        if (cancelled || !mapContainerRef.current) return;
        if (!mapInstanceRef.current) {
          const map = L.map(mapContainerRef.current, { center: [19.41, -99.15], zoom: 11, minZoom: 10, maxZoom: 18, zoomControl: true });
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19,
          }).addTo(map);
          layerGroupRef.current = L.layerGroup().addTo(map);
          mapInstanceRef.current = map;
        }
        setMapStatus('ready');
        setTimeout(() => mapInstanceRef.current?.invalidateSize(), 120);
        setTimeout(() => mapInstanceRef.current?.invalidateSize(), 400);
      })
      .catch(() => !cancelled && setMapStatus('error'));
    return () => { cancelled = true; };
  }, [isActive]);

  useEffect(() => {
    const L = window.L;
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!L || !map || !group || mapStatus !== 'ready' || !isActive) return;
    map.invalidateSize();
    group.clearLayers();

    if (selectedBorough && selectedBorough !== 'Todas' && BOROUGH_COORDS[selectedBorough]) {
      const c = BOROUGH_COORDS[selectedBorough];
      map.flyTo([c.lat, c.lng], 13, { duration: 0.55 });
    } else {
      map.flyTo([19.41, -99.15], 11, { duration: 0.55 });
    }

    const visiblePins =
      selectedBorough && selectedBorough !== 'Todas'
        ? profiles.filter((p) => (p.borough || 'Cuauhtémoc') === selectedBorough)
        : profiles;

    visiblePins.forEach((p) => {
      const base = getBoroughCoords(p.borough, p.map_lat, p.map_lng);
      const offset = getDeterministicOffset(p.id || p.full_name);
      const dim = 44;
      const isClub = isClubProfile(p);
      const memberIcon = L.divIcon({
        className: 'combatcv-member-pin',
        html: `<div style="width:${dim}px;height:${dim}px;border-radius:${isClub ? '14px' : '999px'};border:2.5px solid #c6a769;background:#161513;color:#f3d18a;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;overflow:hidden;box-shadow:0 6px 16px rgba(0,0,0,0.32);cursor:pointer;">
          ${p.photo_url ? `<img src="${p.photo_url}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:top;filter:grayscale(1) contrast(1.25);" />` : (p.full_name || 'CC').slice(0, 2).toUpperCase()}
        </div>`,
        iconSize: [dim, dim],
        iconAnchor: [dim / 2, dim / 2],
      });
      L.marker([base.lat + offset.dLat, base.lng + offset.dLng], { icon: memberIcon })
        .on('click', () => onSelectProfile(p))
        .addTo(group);
    });
  }, [profiles, selectedBorough, mapStatus, isActive, onSelectProfile]);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#d6c29a] bg-[#f7f2e7] shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-[#e0d4bc] bg-[#fbf8f1] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#c6a769]" />
          <p className="text-xs font-black uppercase tracking-wider text-[#161513]">Mapa CDMX</p>
        </div>
        <p className="text-[10px] font-semibold text-[#6f6758]">Toca una foto para abrir su carta</p>
      </div>
      <div className="relative h-[420px] w-full sm:h-[470px]">
        <div ref={mapContainerRef} className="h-full w-full" style={{ filter: 'saturate(0.92) contrast(1.02)' }} />
        {mapStatus === 'loading' && <div className="absolute inset-0 flex items-center justify-center bg-[#f4efe4]/90 text-xs font-bold text-[#6f6758]">Cargando mapa...</div>}
        {mapStatus === 'error' && <div className="absolute inset-0 flex items-center justify-center bg-[#f4efe4] p-4 text-center text-xs font-bold text-[#161513]">No se pudo cargar el callejero externo.</div>}
      </div>
    </div>
  );
}

function AvatarBadge({ profile, size = 'md' }) {
  const initials = (profile.full_name || 'CC').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const dims = size === 'sm' ? 'h-12 w-12 text-sm' : 'h-16 w-16 text-lg';
  const radius = isClubProfile(profile) ? 'rounded-2xl' : 'rounded-full';
  if (profile.photo_url) {
    return <img src={profile.photo_url} alt={profile.full_name} className={`${dims} shrink-0 ${radius} border-2 border-[#c6a769] object-cover object-top grayscale contrast-125`} />;
  }
  return <div className={`${dims} flex shrink-0 items-center justify-center ${radius} border-2 border-[#c6a769] bg-[#161513] font-black text-[#f7f3ea]`}>{initials}</div>;
}

function CombatPosterCard({
  profile,
  requestsCount = 0,
  postsCount = 0,
  canManage = false,
  isMine = false,
  profileTags = [],
  reportedId = '',
  onBlock,
  onReport,
  onSparrow,
  onShare,
  onEdit,
  onDelete,
  copiedId,
}) {
  const levelCode = getLevelNumber(profile.skill_level);
  const levelLabel = isClubProfile(profile) ? 'Club / Dojo' : getMedalLabel(profile.skill_level);
  const codeTag = `${isClubProfile(profile) ? 'CLUB' : 'COMBAT'}-${String(profile.id || '0000').slice(0, 4).toUpperCase()}`;
  const profileDisciplines = getProfileDisciplines(profile);
  const locationLabel = profile.borough || profile.city_zone || 'CDMX';

  return (
    <article className="mx-auto w-full max-w-md rounded-3xl border border-[#dfd2b8] bg-[#f7f2e7] p-4 text-[#161513] shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-[#161513] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#f7f2e7]">{levelLabel}</span>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {profileTags.map((tag) => (
            <span key={tag} className="rounded-full border border-[#c6a769] bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-[#8d7443]">{tag}</span>
          ))}
          {isMine && <span className="rounded-full border border-[#161513]/20 bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase">Tú</span>}
        </div>
      </div>

      <div className="relative mt-3 aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#d6c7aa] bg-[#1e1d1a]">
        {profile.photo_url ? (
          <img src={profile.photo_url} alt={profile.full_name} className="h-full w-full object-cover object-top grayscale contrast-125" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#181715]">
            <span className="text-6xl font-black text-[#f7f2e7]/20">{(profile.full_name || 'CC').slice(0, 2).toUpperCase()}</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white">
          <div>
            <p className="text-3xl font-black leading-none">{postsCount}</p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">Convocatorias</p>
          </div>
          <span className="rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-bold uppercase">LVL {levelCode}</span>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-4 rounded-2xl bg-[#161513] py-3 text-center text-[#f7f2e7]">
        <div className="border-r border-white/15 px-1.5"><p className="truncate text-xs font-black text-[#f3d18a]">{profile.fight_record || DEFAULT_RECORD}</p><p className="text-[9px] font-bold uppercase text-white/75">Récord</p></div>
        <div className="border-r border-white/15 px-1.5"><p className="text-sm font-black text-[#f3d18a]">{requestsCount}</p><p className="text-[9px] font-bold uppercase text-white/75">Entrenos</p></div>
        <div className="border-r border-white/15 px-1.5"><p className="truncate text-xs font-black text-[#f3d18a]">{profile.weight_class || '—'}</p><p className="text-[9px] font-bold uppercase text-white/75">Peso</p></div>
        <div className="px-1.5"><p className="truncate text-xs font-black text-[#f3d18a]">{locationLabel}</p><p className="text-[9px] font-bold uppercase text-white/75">Alcaldía</p></div>
      </div>
      <div className="mt-3.5 text-center">
        <h3 className="text-xl font-black">{profile.full_name}</h3>
        <p className="mt-0.5 text-xs text-[#6f6758]">{codeTag} · {profileDisciplines.join(' · ') || profile.primary_discipline}</p>
        {profile.gym_name && <p className="mt-1.5 text-xs font-bold">Gimnasio: {profile.gym_name}</p>}
        {isClubProfile(profile) && (
          <p className="mt-1.5 rounded-xl border border-[#c6a769]/60 bg-white px-3 py-1.5 text-[11px] font-bold text-[#8d7443]">
            Escaparate de club · Sede: {locationLabel} · {postsCount} convocatorias activas
          </p>
        )}
        {profile.bio && profile.bio !== PENDING_BIO_DEFAULT && <p className="mt-2 rounded-xl border border-[#e3d7be] bg-[#fbf8f1] px-3 py-2 text-xs text-[#3a352c]">{profile.bio}</p>}
      </div>
      <div className="mt-3.5 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          {isMine ? (
            <div className="flex items-center justify-center rounded-full border border-[#d6c7aa] bg-[#ece3d1] px-3 py-2.5 text-[11px] font-extrabold uppercase text-[#6f6758]">Tu carta</div>
          ) : (
            <button type="button" onClick={() => onSparrow(profile)} className="rounded-full bg-[#161513] px-3 py-2.5 text-xs font-black uppercase text-[#f7f2e7]">
              {isClubProfile(profile) ? 'Invitar club' : 'Entrenar juntos'}
            </button>
          )}
          <button type="button" onClick={() => onShare(profile)} className="rounded-full border border-[#161513]/25 bg-white px-3 py-2.5 text-xs font-extrabold uppercase text-[#161513]">{copiedId === profile.id ? 'Copiada' : 'Compartir'}</button>
        </div>
        {!isMine && (onBlock || onReport) && (
          <div className="grid grid-cols-2 gap-2">
            {onReport && (
              <button type="button" onClick={() => onReport(profile)} className="rounded-full border border-[#c6a769] bg-white px-3 py-1.5 text-[11px] font-bold text-[#8d7443]">
                {reportedId === profile.id ? 'Reportado' : 'Reportar'}
              </button>
            )}
            {onBlock && (
              <button type="button" onClick={() => onBlock(profile)} className="rounded-full border border-rose-700/25 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700">
                Bloquear
              </button>
            )}
          </div>
        )}
        {canManage && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => onEdit(profile)} className="rounded-full border border-[#161513]/20 bg-[#efe7d6] px-3 py-2 text-xs font-bold">Editar</button>
            <button type="button" onClick={() => onDelete(profile)} className="rounded-full border border-rose-700/30 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">Borrar</button>
          </div>
        )}
      </div>
    </article>
  );
}

function CommunityRowCard({ profile, requestsCount = 0, postsCount = 0, profileTags = [], isMine = false, onOpen }) {
  const locationLabel = profile.borough || profile.city_zone || 'CDMX';
  const profileDisciplines = getProfileDisciplines(profile);
  const clubBadge = isClubProfile(profile);
  return (
    <button
      type="button"
      onClick={() => onOpen(profile)}
      className={`w-full rounded-2xl border p-3.5 text-left text-[#161513] transition active:scale-[0.99] ${
        clubBadge ? 'border-[#c6a769] bg-[#f7f2e7]' : 'border-[#e0d4bc] bg-[#fbf8f1]'
      }`}
    >
      <div className="flex items-center gap-3">
        <AvatarBadge profile={profile} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-sm font-black">{profile.full_name}</p>
            {profileTags.map((tag) => (
              <span key={tag} className="rounded-full border border-[#c6a769] bg-white px-2 py-0.5 text-[9px] font-extrabold text-[#8d7443]">{tag}</span>
            ))}
            {clubBadge && <span className="rounded-full border border-[#c6a769] bg-white px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#8d7443]">Club</span>}
            {isMine && <span className="rounded-full bg-[#161513] px-2 py-0.5 text-[9px] font-bold uppercase text-[#f3d18a]">Tú</span>}
          </div>
          <p className="truncate text-xs text-[#6f6758]">{profileDisciplines.join(' · ') || profile.primary_discipline} · {profile.gym_name || locationLabel}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 rounded-xl bg-[#161513] px-2 py-2 text-center text-[11px] font-bold text-[#f7f2e7]">
        <span className="truncate">{postsCount} conv.</span>
        <span className="truncate border-x border-white/15">{requestsCount} entr.</span>
        <span className="truncate text-[#f3d18a]">{locationLabel}</span>
      </div>
    </button>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState('Inicio');
  const [sessionUser, setSessionUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [registerAccountType, setRegisterAccountType] = useState('user');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [uiCopy, setUiCopy] = useState(loadSavedCopy);
  const [copySavedNotice, setCopySavedNotice] = useState('');
  const [uiTheme, setUiTheme] = useState(loadSavedTheme);
  const [themeSavedNotice, setThemeSavedNotice] = useState('');
  const [profileTagsMap, setProfileTagsMap] = useState(loadProfileTagsMap);
  const [blockedIds, setBlockedIds] = useState(loadBlockedIds);
  const [reports, setReports] = useState(loadReports);
  const [reportedId, setReportedId] = useState('');
  const [safetyNotice, setSafetyNotice] = useState('');
  const [showRanking, setShowRanking] = useState(false);

  const [legalModal, setLegalModal] = useState('');
  const [cookiePrefs, setCookiePrefs] = useState(loadCookiePrefs);

  const [adminEmails, setAdminEmails] = useState([ADMIN_EMAIL.toLowerCase()]);
  const [profiles, setProfiles] = useState([]);
  const [posts, setPosts] = useState([]);
  const [reactions, setReactions] = useState([]);
  const [requests, setRequests] = useState([]);
  const [feedbackMessages, setFeedbackMessages] = useState([]);

  const [feedbackCategory, setFeedbackCategory] = useState(FEEDBACK_CATEGORIES[0]);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState('');

  const [selectedProfile, setSelectedProfile] = useState(null);
  const [copiedId, setCopiedId] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBorough, setSelectedBorough] = useState('Todas');
  const [selectedDiscipline, setSelectedDiscipline] = useState('Todas');
  const [selectedRole, setSelectedRole] = useState('Todos');

  const [postFilterType, setPostFilterType] = useState('Todas');
  const [postClub, setPostClub] = useState('');
  const [postDate, setPostDate] = useState('');
  const [postDiscipline, setPostDiscipline] = useState(DISCIPLINES[0]);
  const [postType, setPostType] = useState(ACTIVITY_TYPES[0]);
  const [postZone, setPostZone] = useState('Cuauhtémoc');
  const [postContent, setPostContent] = useState('');
  const [draftNotice, setDraftNotice] = useState('');
  const [posting, setPosting] = useState(false);
  const [postFeedback, setPostFeedback] = useState('');
  const [editingPostId, setEditingPostId] = useState('');
  const [editingPostClub, setEditingPostClub] = useState('');
  const [editingPostDate, setEditingPostDate] = useState('');
  const [editingPostContent, setEditingPostContent] = useState('');

  const [inboxMode, setInboxMode] = useState('received');
  const [statusFilter, setStatusFilter] = useState('Todas');
  const [adminSection, setAdminSection] = useState('perfiles');
  const [adminFilter, setAdminFilter] = useState('all');
  const [adminSearch, setAdminSearch] = useState('');
  const [adminNotice, setAdminNotice] = useState('');
  const [busyActionId, setBusyActionId] = useState('');

  const [editingReqId, setEditingReqId] = useState('');
  const [editingReqStatus, setEditingReqStatus] = useState('Pendiente');
  const [editingReqDate, setEditingReqDate] = useState('');
  const [editingReqTime, setEditingReqTime] = useState('12:00');
  const [editingReqPlace, setEditingReqPlace] = useState('');
  const [editingReqMessage, setEditingReqMessage] = useState('');

  const [editingId, setEditingId] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [skillLevel, setSkillLevel] = useState(SKILL_LEVELS[0]);
  const [primaryDiscipline, setPrimaryDiscipline] = useState(DISCIPLINES[0]);
  const [selectedDisciplines, setSelectedDisciplines] = useState([DISCIPLINES[0]]);
  const [fightRecord, setFightRecord] = useState(DEFAULT_RECORD);
  const [weightClass, setWeightClass] = useState('');
  const [gymName, setGymName] = useState('');
  const [borough, setBorough] = useState('Cuauhtémoc');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [targetProfileId, setTargetProfileId] = useState('');
  const [requestDiscipline, setRequestDiscipline] = useState(DISCIPLINES[0]);
  const [requestDate, setRequestDate] = useState('');
  const [requestTime, setRequestTime] = useState('12:00');
  const [zoneNote, setZoneNote] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState('');
  const [requestError, setRequestError] = useState('');
  const [paintTick, setPaintTick] = useState(0);

  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1050);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const postDraft = loadPostDraft();
    if (postDraft && (postDraft.content || postDraft.club || postDraft.date)) {
      setPostClub(postDraft.club || '');
      setPostDate(postDraft.date || '');
      setPostDiscipline(postDraft.discipline || DISCIPLINES[0]);
      setPostType(postDraft.type || ACTIVITY_TYPES[0]);
      setPostZone(postDraft.zone || 'Cuauhtémoc');
      setPostContent(postDraft.content || '');
      setDraftNotice('Borrador de convocatoria recuperado.');
    }
    const profileDraft = loadProfileDraft();
    if (profileDraft && (profileDraft.fullName || profileDraft.bio || profileDraft.gymName)) {
      setFullName(profileDraft.fullName || '');
      setRole(profileDraft.role || ROLES[0]);
      setSelectedTags(Array.isArray(profileDraft.selectedTags) ? profileDraft.selectedTags : []);
      setRegisterAccountType(profileDraft.registerAccountType || 'user');
      setSkillLevel(profileDraft.skillLevel || SKILL_LEVELS[0]);
      const draftPrimary = profileDraft.primaryDiscipline || DISCIPLINES[0];
      setPrimaryDiscipline(draftPrimary);
      setSelectedDisciplines(
        Array.isArray(profileDraft.selectedDisciplines) && profileDraft.selectedDisciplines.length > 0
          ? profileDraft.selectedDisciplines
          : [draftPrimary]
      );
      setFightRecord(profileDraft.fightRecord || DEFAULT_RECORD);
      setWeightClass(profileDraft.weightClass || '');
      setGymName(profileDraft.gymName || '');
      setBorough(profileDraft.borough || 'Cuauhtémoc');
      setBio(profileDraft.bio || '');
    }
  }, []);

  useEffect(() => {
    try {
      if (!postClub && !postDate && !postContent) {
        localStorage.removeItem(POST_DRAFT_STORAGE_KEY);
      } else {
        localStorage.setItem(
          POST_DRAFT_STORAGE_KEY,
          JSON.stringify({ club: postClub, date: postDate, discipline: postDiscipline, type: postType, zone: postZone, content: postContent })
        );
      }
    } catch {}
  }, [postClub, postDate, postDiscipline, postType, postZone, postContent]);

  useEffect(() => {
    try {
      if (editingId) return;
      if (!fullName && !bio && !gymName && !weightClass && selectedTags.length === 0 && selectedDisciplines.length <= 1) {
        localStorage.removeItem(PROFILE_DRAFT_STORAGE_KEY);
      } else {
        localStorage.setItem(
          PROFILE_DRAFT_STORAGE_KEY,
          JSON.stringify({
            fullName,
            role,
            selectedTags,
            registerAccountType,
            skillLevel,
            primaryDiscipline,
            selectedDisciplines,
            fightRecord,
            weightClass,
            gymName,
            borough,
            bio,
          })
        );
      }
    } catch {}
  }, [editingId, fullName, role, selectedTags, registerAccountType, skillLevel, primaryDiscipline, selectedDisciplines, fightRecord, weightClass, gymName, borough, bio]);

  useEffect(() => {
    const forcePaint = () => {
      document.documentElement.style.backgroundColor = uiTheme.bgColor;
      document.body.style.backgroundColor = uiTheme.bgColor;
      setPaintTick((n) => n + 1);
    };
    const t1 = setTimeout(forcePaint, 150);
    window.addEventListener('pageshow', forcePaint);
    return () => {
      clearTimeout(t1);
      window.removeEventListener('pageshow', forcePaint);
    };
  }, [uiTheme.bgColor]);

  const isAdmin = Boolean(sessionUser?.email) && adminEmails.includes(sessionUser.email.toLowerCase());
  const tabs = useMemo(() => {
    const base = [
      { id: 'Inicio', label: uiCopy.tabInicio || 'Inicio', icon: '⌂' },
      { id: 'Tablero', label: uiCopy.tabTablero || 'Tablero', icon: '◫' },
      { id: 'Comunidad', label: uiCopy.tabComunidad || 'Comunidad', icon: '◉' },
      { id: 'Encuentros', label: uiCopy.tabEncuentros || 'Encuentros', icon: '⇄' },
      { id: 'Mapa', label: uiCopy.tabMapa || 'Mapa', icon: '◎' },
      { id: 'Mi carta', label: uiCopy.tabCarta || 'Mi carta', icon: '▣' },
    ];
    return isAdmin ? [...base, { id: 'Admin', label: uiCopy.tabAdmin || 'Admin', icon: '⚙' }] : base;
  }, [isAdmin, uiCopy]);

  const myProfile = useMemo(() => {
    if (!sessionUser) return null;
    const byUid = profiles.find((p) => p.user_id === sessionUser.id);
    if (byUid) return byUid;
    const email = (sessionUser.email || '').trim().toLowerCase();
    if (!email) return null;
    return profiles.find((p) => (p.email || '').trim().toLowerCase() === email) || null;
  }, [profiles, sessionUser]);

  const myEmail = (sessionUser?.email || '').trim().toLowerCase();

  function isOwnProfile(profile) {
    if (!sessionUser || !profile) return false;
    if (myProfile && profile.id === myProfile.id) return true;
    if (profile.user_id && profile.user_id === sessionUser.id) return true;
    if (myEmail && (profile.email || '').trim().toLowerCase() === myEmail) return true;
    return false;
  }

  function toggleProfileTag(tag) {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  }

  function toggleDiscipline(disc) {
    setSelectedDisciplines((prev) => {
      const exists = prev.includes(disc);
      const next = exists ? prev.filter((d) => d !== disc) : [...prev, disc];
      const finalList = next.length > 0 ? next : [disc];
      setPrimaryDiscipline(finalList[0]);
      return finalList;
    });
  }

  function handleBlockProfile(profile) {
    if (!profile || isOwnProfile(profile)) return;
    if (!window.confirm(`Ocultar a ${profile.full_name} de tu Comunidad y Mapa?`)) return;
    const next = Array.from(new Set([...blockedIds, profile.id]));
    setBlockedIds(next);
    try {
      localStorage.setItem(BLOCKED_PROFILES_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    setSafetyNotice(`Ocultaste a ${profile.full_name}.`);
    closeProfileModal();
  }

  function handleReportProfile(profile) {
    if (!profile || isOwnProfile(profile)) return;
    const entry = {
      id: `${Date.now()}`,
      profileId: profile.id,
      profileName: profile.full_name,
      reporter: sessionUser?.email || 'anónimo',
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...reports];
    setReports(next);
    try {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    setReportedId(profile.id);
    setSafetyNotice(`Reporte guardado para ${profile.full_name}.`);
    setTimeout(() => setReportedId(''), 2500);
  }

  function handleClearBlocked() {
    setBlockedIds([]);
    try {
      localStorage.removeItem(BLOCKED_PROFILES_STORAGE_KEY);
    } catch {}
    setSafetyNotice('Lista de bloqueados restablecida.');
  }

  const availableTargets = useMemo(
    () => profiles.filter((p) => p.approval_status === 'approved' && !isOwnProfile(p) && !blockedIds.includes(p.id)),
    [profiles, sessionUser, myProfile, myEmail, blockedIds]
  );

  const activeFont = FONT_OPTIONS.find((f) => f.id === uiTheme.fontId)?.css || FONT_OPTIONS[0].css;
  const themeStyle = { fontFamily: activeFont, backgroundColor: uiTheme.bgColor, color: uiTheme.inkColor };

  const visibleProfiles = useMemo(
    () =>
      isAdmin
        ? profiles
        : profiles.filter(
            (p) =>
              !blockedIds.includes(p.id) &&
              (p.approval_status === 'approved' ||
                (sessionUser &&
                  (p.user_id === sessionUser.id ||
                    (p.email || '').trim().toLowerCase() === (sessionUser.email || '').trim().toLowerCase())))
          ),
    [profiles, isAdmin, sessionUser, blockedIds]
  );

  const clubsCount = useMemo(
    () => visibleProfiles.filter((p) => isClubProfile(p)).length,
    [visibleProfiles]
  );

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleProfiles.filter((p) => {
      const discs = getProfileDisciplines(p);
      const tags = profileTagsMap[p.id] || [];
      const okB = selectedBorough === 'Todas' || (p.borough || 'CDMX') === selectedBorough;
      const okD = selectedDiscipline === 'Todas' || discs.includes(selectedDiscipline);
      const okR =
        selectedRole === 'Todos' ||
        (selectedRole === 'Clubes'
          ? isClubProfile(p)
          : (p.role || 'Atleta') === selectedRole || tags.includes(selectedRole));
      const text = `${p.full_name || ''} ${p.gym_name || ''} ${p.borough || ''} ${discs.join(' ')} ${tags.join(' ')}`.toLowerCase();
      return okB && okD && okR && (!q || text.includes(q));
    });
  }, [visibleProfiles, searchQuery, selectedBorough, selectedDiscipline, selectedRole, profileTagsMap]);

  const filteredPosts = useMemo(
    () => (postFilterType === 'Todas' ? posts : posts.filter((p) => p.activity_type === postFilterType)),
    [posts, postFilterType]
  );

  const requestsCountByProfile = useMemo(() => {
    const map = {};
    for (const r of requests) if (r.target_profile_id) map[r.target_profile_id] = (map[r.target_profile_id] || 0) + 1;
    return map;
  }, [requests]);

  const postsCountByProfile = useMemo(() => {
    const map = {};
    for (const p of posts) if (p.profile_id) map[p.profile_id] = (map[p.profile_id] || 0) + 1;
    return map;
  }, [posts]);

  const consistencyRanking = useMemo(() => {
    return [...visibleProfiles]
      .map((p) => ({
        profile: p,
        posts: postsCountByProfile[p.id] || 0,
        requests: requestsCountByProfile[p.id] || 0,
        score: (postsCountByProfile[p.id] || 0) * 2 + (requestsCountByProfile[p.id] || 0),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [visibleProfiles, postsCountByProfile, requestsCountByProfile]);

  const receivedRequests = useMemo(
    () => (!sessionUser ? [] : isAdmin && !myProfile ? requests : requests.filter((r) => myProfile && r.target_profile_id === myProfile.id)),
    [requests, sessionUser, myProfile, isAdmin]
  );
  const sentRequests = useMemo(() => (!sessionUser ? [] : requests.filter((r) => r.requester_user_id === sessionUser.id)), [requests, sessionUser]);
  const filteredRequests = useMemo(() => {
    const base = inboxMode === 'received' ? receivedRequests : sentRequests;
    return statusFilter === 'Todas' ? base : base.filter((r) => (r.status || 'Pendiente') === statusFilter);
  }, [inboxMode, receivedRequests, sentRequests, statusFilter]);

  function closeProfileModal() {
    setSelectedProfile(null);
    const params = new URLSearchParams(window.location.search);
    if (params.has('card')) {
      window.history.replaceState({}, '', `${window.location.pathname}`);
    }
  }

  function saveCookiePrefs(nextPrefs) {
    const clean = { ...DEFAULT_COOKIE_PREFS, ...nextPrefs, essential: true };
    setCookiePrefs(clean);
    try {
      localStorage.setItem(COOKIE_STORAGE_KEY, JSON.stringify(clean));
    } catch {}
    setLegalModal('');
  }

  async function loadAll() {
    const [pRes, postRes, reqRes, settingsRes, adminsRes, reactRes] = await Promise.all([
      supabase.from('profiles').select('id, user_id, email, full_name, fight_record, role, skill_level, primary_discipline, disciplines, weight_class, gym_name, borough, map_lat, map_lng, city_zone, photo_url, bio, approval_status').order('created_at', { ascending: false }),
      supabase.from('activity_posts').select('id, author_name, profile_id, discipline, activity_type, zone_note, content, kudos_count, interested_count, going_count, club_name, event_date').order('created_at', { ascending: false }),
      supabase.from('sparring_requests').select('id, requester_user_id, requester_name, target_profile_id, target_name, discipline, zone_note, message, status, agreed_date, agreed_time, agreed_place').order('created_at', { ascending: false }),
      supabase.from('app_settings').select('key, value').in('key', ['ui_copy', 'ui_theme']),
      supabase.from('admin_users').select('email'),
      supabase.from('activity_reactions').select('id, post_id, user_id, reaction_type'),
    ]);
    let adminList = [ADMIN_EMAIL.toLowerCase()];
    if (!adminsRes.error) {
      const list = (adminsRes.data || []).map((r) => String(r.email || '').toLowerCase());
      adminList = Array.from(new Set([ADMIN_EMAIL.toLowerCase(), ...list.filter(Boolean)]));
      setAdminEmails(adminList);
    }
    if (!reactRes.error) setReactions(reactRes.data || []);
    if (!settingsRes.error && Array.isArray(settingsRes.data)) {
      const copyRow = settingsRes.data.find((r) => r.key === 'ui_copy');
      const themeRow = settingsRes.data.find((r) => r.key === 'ui_theme');
      if (copyRow?.value) {
        const nextCopy = { ...DEFAULT_UI_COPY, ...copyRow.value };
        setUiCopy(nextCopy);
        try { localStorage.setItem(COPY_STORAGE_KEY, JSON.stringify(nextCopy)); } catch {}
      }
      if (themeRow?.value) {
        const nextTheme = { ...DEFAULT_UI_THEME, ...themeRow.value };
        setUiTheme(nextTheme);
        try { localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(nextTheme)); } catch {}
      }
    }
    if (!pRes.error) {
      const list = pRes.data || [];
      setProfiles(list);
      const cardId = new URLSearchParams(window.location.search).get('card');
      if (cardId) {
        const match = list.find((p) => String(p.id) === cardId);
        if (match) {
          setSelectedProfile((prev) => prev || match);
          setActiveTab((prev) => (prev === 'Inicio' ? 'Comunidad' : prev));
        }
      }
    }
    if (!postRes.error) setPosts(postRes.data || []);
    if (!reqRes.error) setRequests(reqRes.data || []);

    const { data: sessionData } = await supabase.auth.getSession();
    const currentEmail = (sessionData?.session?.user?.email || '').toLowerCase();
    if (currentEmail && adminList.includes(currentEmail)) {
      const fbRes = await supabase
        .from('feedback_messages')
        .select('id, sender_user_id, sender_email, sender_name, category, message, status, created_at')
        .order('created_at', { ascending: false });
      if (!fbRes.error) setFeedbackMessages(fbRes.data || []);
    } else {
      setFeedbackMessages([]);
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessionUser(data.session?.user || null));
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => setSessionUser(session?.user || null));
    loadAll();
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (isAdmin) {
      loadAll();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!photoFile) return setPhotoPreview('');
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  useEffect(() => {
    if (availableTargets.length === 0) {
      if (targetProfileId) setTargetProfileId('');
      return;
    }
    if (!availableTargets.some((p) => p.id === targetProfileId)) {
      setTargetProfileId(availableTargets[0].id);
    }
  }, [availableTargets, targetProfileId]);

  async function uploadSelectedPhoto() {
    if (!photoFile) return photoUrl.trim();
    if (!photoFile.type.startsWith('image/')) throw new Error('Selecciona una imagen válida.');
    if (photoFile.size > 5 * 1024 * 1024) throw new Error('Máximo 5 MB.');
    setUploadingPhoto(true);
    const ext = (photoFile.name.split('.').pop() || 'jpg').toLowerCase();
    const path = `cards/${sessionUser.id}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('profile-photos').upload(path, photoFile);
    setUploadingPhoto(false);
    if (error) throw new Error(error.message);
    return supabase.storage.from('profile-photos').getPublicUrl(path).data?.publicUrl || '';
  }

  function handleStartEdit(profile) {
    setSelectedProfile(null);
    setEditingId(profile.id);
    setFullName(profile.full_name || '');
    const nextRole = profile.role || ROLES[0];
    setRole(nextRole);
    setSelectedTags(Array.isArray(profileTagsMap[profile.id]) ? profileTagsMap[profile.id] : []);
    setRegisterAccountType(nextRole === 'Gimnasio / Dojo' ? 'club' : 'user');
    setSkillLevel(getMedalLabel(profile.skill_level));
    const discs = getProfileDisciplines(profile);
    const primary = profile.primary_discipline || discs[0] || DISCIPLINES[0];
    setPrimaryDiscipline(primary);
    setSelectedDisciplines(discs.length > 0 ? discs : [primary]);
    setFightRecord(profile.fight_record || DEFAULT_RECORD);
    setWeightClass(profile.weight_class || '');
    setGymName(profile.gym_name || '');
    setBorough(profile.borough && BOROUGH_COORDS[profile.borough] ? profile.borough : 'Cuauhtémoc');
    setPhotoUrl(profile.photo_url || '');
    setPhotoFile(null);
    setBio(profile.bio === PENDING_BIO_DEFAULT ? '' : profile.bio || '');
    setActiveTab('Mi carta');
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSaveError('');
    if (!sessionUser || !fullName.trim()) return setSaveError('Completa tu nombre.');
    setSaving(true);
    let finalPhoto = photoUrl.trim();
    try {
      finalPhoto = await uploadSelectedPhoto();
    } catch (err) {
      setSaving(false);
      return setSaveError(err.message);
    }
    const cleanBorough = BOROUGH_COORDS[borough] ? borough : 'Cuauhtémoc';
    const coords = BOROUGH_COORDS[cleanBorough];
    const resolvedRole = registerAccountType === 'club' ? 'Gimnasio / Dojo' : role;
    const cleanDisciplines = selectedDisciplines.length > 0 ? selectedDisciplines : [primaryDiscipline];
    const payload = {
      full_name: fullName.trim(),
      role: resolvedRole,
      skill_level: skillLevel,
      primary_discipline: cleanDisciplines[0],
      disciplines: cleanDisciplines,
      fight_record: fightRecord.trim() || DEFAULT_RECORD,
      weight_class: weightClass.trim(),
      gym_name: (gymName.trim() || (resolvedRole === 'Gimnasio / Dojo' ? fullName.trim() : '')),
      borough: cleanBorough,
      map_lat: coords.lat,
      map_lng: coords.lng,
      city_zone: `${cleanBorough} · CDMX`,
      photo_url: finalPhoto,
      bio: bio.trim(),
    };
    const res = editingId
      ? await supabase.from('profiles').update(payload).eq('id', editingId).select('id').single()
      : await supabase.from('profiles').insert([
          { ...payload, user_id: sessionUser.id, email: (sessionUser.email || '').trim().toLowerCase(), approval_status: isAdmin ? 'approved' : 'pending' },
        ]).select('id').single();
    setSaving(false);
    if (res.error) return setSaveError(res.error.message);
    const savedId = res.data?.id || editingId;
    if (savedId) {
      const nextTags = { ...profileTagsMap, [savedId]: resolvedRole === 'Gimnasio / Dojo' ? [] : selectedTags };
      setProfileTagsMap(nextTags);
      try { localStorage.setItem(PROFILE_TAGS_STORAGE_KEY, JSON.stringify(nextTags)); } catch {}
    }
    setEditingId('');
    setSelectedTags([]);
    setSelectedDisciplines([DISCIPLINES[0]]);
    setPrimaryDiscipline(DISCIPLINES[0]);
    setPhotoFile(null);
    try { localStorage.removeItem(PROFILE_DRAFT_STORAGE_KEY); } catch {}
    await loadAll();
    setActiveTab('Comunidad');
  }

  async function handleCreatePost(e) {
    e.preventDefault();
    setPostFeedback('');
    if (!sessionUser) return setPostFeedback('Inicia sesión en Mi carta para publicar.');
    const author = (myProfile?.full_name || sessionUser.email || '').trim();
    if (!postContent.trim()) return setPostFeedback('Escribe los detalles de la convocatoria.');
    setPosting(true);
    const { error } = await supabase.from('activity_posts').insert([
      {
        author_name: author,
        profile_id: myProfile?.id || null,
        club_name: (postClub.trim() || myProfile?.gym_name || author).trim(),
        event_date: postDate.trim(),
        discipline: postDiscipline,
        activity_type: postType,
        zone_note: postZone,
        content: postContent.trim(),
      },
    ]);
    setPosting(false);
    if (error) return setPostFeedback(error.message);
    setPostClub('');
    setPostDate('');
    setPostContent('');
    setDraftNotice('');
    try { localStorage.removeItem(POST_DRAFT_STORAGE_KEY); } catch {}
    setPostFeedback('Convocatoria publicada.');
    await loadAll();
  }

  async function handleSaveEditPost(postId) {
    setBusyActionId(postId);
    await supabase
      .from('activity_posts')
      .update({
        club_name: editingPostClub.trim(),
        event_date: editingPostDate.trim(),
        content: editingPostContent.trim(),
      })
      .eq('id', postId);
    setBusyActionId('');
    setEditingPostId('');
    await loadAll();
  }

  async function handleDeletePost(postId) {
    if (!window.confirm('¿Borrar esta convocatoria?')) return;
    setBusyActionId(postId);
    await supabase.from('activity_posts').delete().eq('id', postId);
    setBusyActionId('');
    await loadAll();
  }

  async function handleReactPost(post, reactionType) {
    if (!sessionUser) return setPostFeedback('Inicia sesión para reaccionar.');
    const existing = reactions.find((r) => r.post_id === post.id && r.user_id === sessionUser.id);
    setBusyActionId(`react-${post.id}`);
    if (existing && existing.reaction_type === reactionType) await supabase.from('activity_reactions').delete().eq('id', existing.id);
    else if (existing) await supabase.from('activity_reactions').update({ reaction_type: reactionType }).eq('id', existing.id);
    else await supabase.from('activity_reactions').insert([{ post_id: post.id, user_id: sessionUser.id, reaction_type: reactionType }]);
    const { data: postReactions } = await supabase.from('activity_reactions').select('reaction_type').eq('post_id', post.id);
    await supabase
      .from('activity_posts')
      .update({
        going_count: (postReactions || []).filter((r) => r.reaction_type === 'going').length,
        interested_count: (postReactions || []).filter((r) => r.reaction_type === 'interested').length,
        kudos_count: (postReactions || []).filter((r) => r.reaction_type === 'kudos').length,
      })
      .eq('id', post.id);
    setBusyActionId('');
    await loadAll();
  }

  function handleInviteFromPost(post) {
    const host = post.profile_id ? profiles.find((p) => p.id === post.profile_id) : null;
    if (host && isOwnProfile(host)) {
      setPostFeedback('Esta convocatoria es tuya; no puedes invitarte a ti mismo.');
      return;
    }
    if (host && host.approval_status === 'approved') {
      setTargetProfileId(host.id);
    } else if (availableTargets.length > 0) {
      setTargetProfileId(availableTargets[0].id);
    }
    setRequestDiscipline(post.discipline || DISCIPLINES[0]);
    setZoneNote(post.club_name || post.zone_note || '');
    setRequestMessage(`Técnica suave, 3 rounds (${post.activity_type}).`);
    setActiveTab('Encuentros');
  }

  async function handleSendRequest(e) {
    e.preventDefault();
    if (sendingRequest) return;
    setRequestError('');
    setRequestFeedback('');
    const target = availableTargets.find((p) => p.id === targetProfileId);
    if (!sessionUser || !target) return setRequestError('Selecciona otro socio.');
    if (isOwnProfile(target)) return setRequestError('No puedes enviarte una invitación a ti mismo.');
    if (requestDate && requestDate < todayIso) return setRequestError('Elige una fecha de hoy en adelante.');
    setSendingRequest(true);
    const { error } = await supabase.from('sparring_requests').insert([
      {
        requester_user_id: sessionUser.id,
        requester_name: myProfile?.full_name || sessionUser.email,
        target_profile_id: target.id,
        target_name: target.full_name,
        discipline: requestDiscipline,
        agreed_date: requestDate,
        agreed_time: requestTime,
        agreed_place: zoneNote,
        zone_note: zoneNote,
        message: requestMessage,
        status: 'Pendiente',
      },
    ]);
    setSendingRequest(false);
    if (error) return setRequestError(error.message);
    setRequestMessage('');
    setRequestFeedback('Invitación enviada.');
    await loadAll();
  }

  async function handleSendFeedback(e) {
    e.preventDefault();
    setFeedbackStatus('');
    if (!sessionUser) return setFeedbackStatus('Inicia sesión en Mi carta para enviar tu sugerencia al admin.');
    if (!feedbackMessage.trim()) return setFeedbackStatus('Escribe tu sugerencia o detalle.');
    setSendingFeedback(true);
    const { error } = await supabase.from('feedback_messages').insert([
      {
        sender_user_id: sessionUser.id,
        sender_email: (sessionUser.email || '').trim().toLowerCase(),
        sender_name: myProfile?.full_name || sessionUser.email || 'Usuario',
        category: feedbackCategory,
        message: feedbackMessage.trim(),
        status: 'Nuevo',
      },
    ]);
    setSendingFeedback(false);
    if (error) return setFeedbackStatus(error.message);
    setFeedbackMessage('');
    setFeedbackStatus('Enviado al administrador.');
    if (isAdmin) await loadAll();
  }

  async function handleUpdateRequestStatus(req, status) {
    setBusyActionId(req.id);
    await supabase.from('sparring_requests').update({ status }).eq('id', req.id);
    setBusyActionId('');
    await loadAll();
  }

  async function handleSaveEditRequest(reqId) {
    setBusyActionId(reqId);
    await supabase
      .from('sparring_requests')
      .update({
        status: editingReqStatus,
        agreed_date: editingReqDate,
        agreed_time: editingReqTime,
        agreed_place: editingReqPlace,
        zone_note: editingReqPlace,
        message: editingReqMessage,
      })
      .eq('id', reqId);
    setBusyActionId('');
    setEditingReqId('');
    setAdminNotice('Encuentro actualizado.');
    await loadAll();
  }

  async function handleDeleteRequest(reqId) {
    if (!window.confirm('¿Borrar este encuentro?')) return;
    setBusyActionId(reqId);
    await supabase.from('sparring_requests').delete().eq('id', reqId);
    setBusyActionId('');
    setAdminNotice('Encuentro eliminado.');
    await loadAll();
  }

  const adminFilteredProfiles = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return profiles.filter((p) => {
      const okF = adminFilter === 'all' || (adminFilter === 'no_photo' ? !(p.photo_url || '').trim() : (p.approval_status || 'pending') === adminFilter);
      return okF && (!q || `${p.full_name || ''} ${p.email || ''} ${p.borough || ''}`.toLowerCase().includes(q));
    });
  }, [profiles, adminFilter, adminSearch]);

  const unreadFeedbackCount = useMemo(
    () => feedbackMessages.filter((m) => (m.status || 'Nuevo') === 'Nuevo').length,
    [feedbackMessages]
  );

  return (
    <div data-paint={paintTick} style={themeStyle} className="min-h-screen pb-28 md:pb-12">
      {showSplash && (
        <BrandSplashScreen
          brandName={uiCopy.brandName}
          brandSubtitle={uiCopy.brandSubtitle}
          theme={uiTheme}
          onSkip={() => setShowSplash(false)}
        />
      )}

      <header style={{ backgroundColor: uiTheme.surfaceColor }} className="sticky top-0 z-30 border-b border-[#e0d4bc]/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-2.5">
          <button type="button" onClick={() => setActiveTab('Inicio')} className="flex items-center gap-2 text-left">
            <img src="/logo.jpeg" alt={uiCopy.brandName} className="h-8 w-8 rounded-lg border border-[#d6c29a] object-cover" />
            <div>
              <h1 className="text-sm font-black uppercase tracking-wider">{uiCopy.brandName}</h1>
              <p className="text-[10px] font-bold opacity-70">{uiCopy.brandSubtitle}</p>
            </div>
          </button>
          <nav className="hidden items-center gap-1 md:flex">
            {tabs.map((tab) => (
              <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={`rounded-full px-3 py-1.5 text-xs font-extrabold uppercase ${activeTab === tab.id ? 'bg-[#161513] text-[#f7f2e7]' : 'opacity-75'}`}>
                {tab.label}
              </button>
            ))}
          </nav>
          <span className="rounded-full border border-[#d6c7aa] bg-white px-2.5 py-1 text-[11px] font-bold text-[#161513]">{profiles.length}</span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-4">
        {safetyNotice && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-[#d6c29a] bg-[#fbf8f1] px-4 py-2 text-xs font-bold text-[#161513]">
            <span>{safetyNotice}</span>
            <button type="button" onClick={() => setSafetyNotice('')} className="text-[11px] font-extrabold text-[#8d7443]">Cerrar</button>
          </div>
        )}

        {activeTab === 'Inicio' && (
          <div className="space-y-4">
            <section style={{ backgroundColor: uiTheme.surfaceColor }} className="rounded-3xl border border-[#e0d4bc] p-6">
              <p style={{ color: uiTheme.accentColor }} className="text-[10px] font-extrabold uppercase tracking-[0.2em]">{uiCopy.heroEyebrow}</p>
              <h2 className="mt-1.5 text-3xl font-black">{uiCopy.heroTitle}</h2>
              <p className="mt-2.5 text-sm opacity-85">{uiCopy.heroSubtitle}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => setActiveTab('Tablero')} className="rounded-full bg-[#161513] px-4 py-2 text-xs font-extrabold uppercase text-[#f7f2e7]">Ver tablero</button>
                <button type="button" onClick={() => { setSelectedRole('Clubes'); setActiveTab('Comunidad'); }} className="rounded-full border border-[#c6a769] bg-white px-4 py-2 text-xs font-extrabold uppercase text-[#161513]">Clubes ({clubsCount})</button>
                <button type="button" onClick={() => setActiveTab('Mi carta')} className="rounded-full border border-[#161513]/20 bg-white px-4 py-2 text-xs font-extrabold uppercase text-[#161513]">{myProfile ? 'Mi carta' : 'Registrar usuario o club'}</button>
              </div>
            </section>

            <section style={{ backgroundColor: uiTheme.surfaceColor }} className="rounded-3xl border border-[#e0d4bc] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider">Contacta con nosotros</h3>
                  <p className="text-xs opacity-75">Sugerencias, mejoras o fallos: llega directo y en privado al administrador.</p>
                </div>
                <span className="rounded-full border border-[#c6a769] bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#8d7443]">Privado · Admin</span>
              </div>
              <form onSubmit={handleSendFeedback} className="mt-3 space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  <select
                    value={feedbackCategory}
                    onChange={(e) => setFeedbackCategory(e.target.value)}
                    className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-xs font-bold text-[#161513]"
                  >
                    {FEEDBACK_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                  {!sessionUser && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('Mi carta')}
                      className="rounded-xl border border-[#161513]/20 bg-white px-3 py-2 text-xs font-bold text-[#161513] underline underline-offset-2"
                    >
                      Inicia sesión para enviar
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={feedbackMessage}
                  onChange={(e) => setFeedbackMessage(e.target.value)}
                  placeholder="Cuéntanos qué mejorar, reportar o proponer para CombatCV..."
                  className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]"
                />
                {feedbackStatus && <p className="text-xs font-bold text-[#8d7443]">{feedbackStatus}</p>}
                <button
                  type="submit"
                  disabled={sendingFeedback}
                  className="rounded-full bg-[#161513] px-4 py-2 text-xs font-extrabold uppercase text-[#f7f2e7]"
                >
                  {sendingFeedback ? 'Enviando...' : 'Enviar al admin'}
                </button>
              </form>
            </section>
          </div>
        )}

        {activeTab === 'Tablero' && (
          <div className="space-y-3">
            <section style={{ backgroundColor: uiTheme.surfaceColor }} className="space-y-2.5 rounded-2xl border border-[#e0d4bc] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-black uppercase">Convocar Open Mat o Entrenar juntos</h2>
                  {draftNotice && <p className="text-[11px] font-bold text-[#8d7443]">{draftNotice}</p>}
                </div>
                <select value={postFilterType} onChange={(e) => setPostFilterType(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-1.5 text-xs font-bold text-[#161513]">
                  <option value="Todas">Todas</option>
                  {ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <form onSubmit={handleCreatePost} className="space-y-2.5">
                <div className="grid gap-2 sm:grid-cols-3">
                  <select value={postType} onChange={(e) => setPostType(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]">{ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
                  <select value={postDiscipline} onChange={(e) => setPostDiscipline(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]">{DISCIPLINES.map((d) => <option key={d} value={d}>{d}</option>)}</select>
                  <select value={postZone} onChange={(e) => setPostZone(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]">{CDMX_BOROUGHS.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}</select>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input type="text" value={postClub} onChange={(e) => setPostClub(e.target.value)} placeholder="Club o gimnasio anfitrión" className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                  <input type="text" value={postDate} onChange={(e) => setPostDate(e.target.value)} placeholder="Día y hora (ej. Sábado 11:00)" className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                </div>
                <textarea rows={2} value={postContent} onChange={(e) => setPostContent(e.target.value)} placeholder="Detalles de la sesión, rounds o cupo..." className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                {postFeedback && <p className="text-xs font-bold text-[#8d7443]">{postFeedback}</p>}
                <button type="submit" disabled={posting} className="rounded-full bg-[#161513] px-4 py-2 text-xs font-extrabold uppercase text-[#f7f2e7]">{posting ? 'Publicando...' : 'Publicar'}</button>
              </form>
            </section>

            {filteredPosts.length === 0 && (
              <div style={{ backgroundColor: uiTheme.surfaceColor }} className="rounded-2xl border border-[#e0d4bc] p-5 text-center">
                <p className="text-sm font-bold">No hay convocatorias con este filtro.</p>
                <button type="button" onClick={() => setPostFilterType('Todas')} className="mt-2.5 rounded-full bg-[#161513] px-4 py-1.5 text-xs font-bold text-[#f7f2e7]">Ver todas</button>
              </div>
            )}

            {filteredPosts.map((post) => {
              const myReaction = sessionUser ? reactions.find((r) => r.post_id === post.id && r.user_id === sessionUser.id)?.reaction_type || '' : '';
              const canManagePost = Boolean(sessionUser && (isAdmin || (myProfile && post.profile_id === myProfile.id)));
              const postHost = post.profile_id ? profiles.find((p) => p.id === post.profile_id) : null;
              const isOwnPost = Boolean(postHost && isOwnProfile(postHost));
              return (
                <article key={post.id} style={{ backgroundColor: uiTheme.surfaceColor }} className="rounded-2xl border border-[#e0d4bc] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-black">{post.club_name || post.author_name}</p>
                      <p className="text-xs opacity-75">{post.discipline} · {post.zone_note}{post.event_date ? ` · ${post.event_date}` : ''}</p>
                    </div>
                    <span className="rounded-full bg-[#161513] px-2.5 py-1 text-[10px] font-bold uppercase text-[#f3d18a]">{post.activity_type}</span>
                  </div>
                  {editingPostId === post.id ? (
                    <div className="mt-2.5 space-y-2 rounded-xl border border-[#d6c29a] bg-white p-3 text-[#161513]">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input type="text" value={editingPostClub} onChange={(e) => setEditingPostClub(e.target.value)} className="rounded-lg border px-3 py-1.5 text-xs" />
                        <input type="text" value={editingPostDate} onChange={(e) => setEditingPostDate(e.target.value)} className="rounded-lg border px-3 py-1.5 text-xs" />
                      </div>
                      <textarea rows={2} value={editingPostContent} onChange={(e) => setEditingPostContent(e.target.value)} className="w-full rounded-lg border px-3 py-1.5 text-xs" />
                      <div className="flex gap-2">
                        <button type="button" onClick={() => handleSaveEditPost(post.id)} className="rounded-full bg-[#161513] px-3 py-1 text-xs font-bold text-[#f3d18a]">Guardar</button>
                        <button type="button" onClick={() => setEditingPostId('')} className="rounded-full border px-3 py-1 text-xs">Cancelar</button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm opacity-90">{post.content}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e0d4bc] pt-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" disabled={busyActionId === `react-${post.id}`} onClick={() => handleReactPost(post, 'going')} className={`rounded-full px-3 py-1 text-xs font-bold ${myReaction === 'going' ? 'bg-[#161513] text-[#f3d18a] ring-2 ring-[#c6a769]' : 'bg-[#161513]/85 text-[#f7f2e7]'}`}>Voy · {post.going_count || 0}</button>
                      <button type="button" disabled={busyActionId === `react-${post.id}`} onClick={() => handleReactPost(post, 'interested')} className={`rounded-full border px-3 py-1 text-xs font-bold text-[#161513] ${myReaction === 'interested' ? 'border-[#161513] bg-[#efe7d6] ring-2 ring-[#c6a769]' : 'bg-white'}`}>Interesa · {post.interested_count || 0}</button>
                      <button type="button" disabled={busyActionId === `react-${post.id}`} onClick={() => handleReactPost(post, 'kudos')} className={`rounded-full border px-3 py-1 text-xs font-bold text-[#161513] ${myReaction === 'kudos' ? 'border-[#161513] bg-[#efe7d6] ring-2 ring-[#c6a769]' : 'bg-white'}`}>Apoyo · {post.kudos_count || 0}</button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {!isOwnPost && availableTargets.length > 0 && (
                        <button type="button" onClick={() => handleInviteFromPost(post)} className="rounded-full border border-[#c6a769] bg-white px-3 py-1 text-xs font-extrabold text-[#161513]">Invitar club</button>
                      )}
                      {canManagePost && (
                        <>
                          <button type="button" onClick={() => { setEditingPostId(post.id); setEditingPostClub(post.club_name || post.author_name || ''); setEditingPostDate(post.event_date || ''); setEditingPostContent(post.content || ''); }} className="rounded-full border bg-white px-2.5 py-1 text-xs font-bold text-[#161513]">Editar</button>
                          <button type="button" onClick={() => handleDeletePost(post.id)} className="rounded-full border border-rose-700/30 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">Borrar</button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {(activeTab === 'Comunidad' || activeTab === 'Mapa') && (
          <section className="space-y-3">
            <div className="grid gap-2 rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-3 sm:grid-cols-4">
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Buscar..." className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
              <select value={selectedBorough} onChange={(e) => setSelectedBorough(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]">
                <option value="Todas">Todas las alcaldías</option>
                {CDMX_BOROUGHS.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
              </select>
              <select value={selectedDiscipline} onChange={(e) => setSelectedDiscipline(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]">
                <option value="Todas">Todas las disciplinas</option>
                {DISCIPLINES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]">
                <option value="Todos">Todos</option>
                <option value="Clubes">Clubes ({clubsCount})</option>
                {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                {PROFILE_TAGS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            {activeTab === 'Comunidad' && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] px-3.5 py-2.5 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ['Todos', 'Todos'],
                    ['Clubes', `Clubes (${clubsCount})`],
                    ['Atleta', 'Atletas'],
                    ['Coach', 'Coaches'],
                    ['Competidor', 'Competidores'],
                  ].map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => { setShowRanking(false); setSelectedRole(val); }}
                      className={`rounded-full px-3 py-1 font-bold ${!showRanking && selectedRole === val ? 'bg-[#161513] text-[#f3d18a]' : 'border border-[#d6c7aa] bg-white text-[#161513]'}`}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowRanking((v) => !v)}
                    className={`rounded-full px-3 py-1 font-bold ${showRanking ? 'bg-[#161513] text-[#f3d18a]' : 'border border-[#c6a769] bg-white text-[#8d7443]'}`}
                  >
                    Constancia
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  {blockedIds.length > 0 && (
                    <button type="button" onClick={handleClearBlocked} className="font-bold text-rose-700 underline underline-offset-2">
                      Mostrar bloqueados ({blockedIds.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setRegisterAccountType('club');
                      setRole('Gimnasio / Dojo');
                      setActiveTab('Mi carta');
                    }}
                    className="font-extrabold text-[#8d7443] underline underline-offset-2"
                  >
                    + Registrar club
                  </button>
                </div>
              </div>
            )}
            {activeTab === 'Mapa' ? (
              <CdmxLeafletMap isActive={activeTab === 'Mapa'} profiles={filteredProfiles} selectedBorough={selectedBorough} onSelectProfile={setSelectedProfile} />
            ) : showRanking ? (
              <div style={{ backgroundColor: uiTheme.surfaceColor }} className="space-y-2 rounded-2xl border border-[#e0d4bc] p-4">
                <p className="text-xs font-black uppercase tracking-wider text-[#8d7443]">Top constancia y participación (sin premios al daño)</p>
                {consistencyRanking.map((row, idx) => (
                  <button
                    key={row.profile.id}
                    type="button"
                    onClick={() => setSelectedProfile(row.profile)}
                    className="flex w-full items-center justify-between rounded-xl border border-[#e0d4bc] bg-white px-3.5 py-2.5 text-left text-xs text-[#161513]"
                  >
                    <span className="truncate font-black">#{idx + 1} · {row.profile.full_name}</span>
                    <span className="shrink-0 font-bold text-[#8d7443]">{row.posts} conv. · {row.requests} entr.</span>
                  </button>
                ))}
              </div>
            ) : filteredProfiles.length === 0 ? (
              <div style={{ backgroundColor: uiTheme.surfaceColor }} className="rounded-2xl border border-[#e0d4bc] p-5 text-center">
                <p className="text-sm font-bold">No hay cartas con estos filtros.</p>
                <button
                  type="button"
                  onClick={() => { setSearchQuery(''); setSelectedBorough('Todas'); setSelectedDiscipline('Todas'); setSelectedRole('Todos'); }}
                  className="mt-2.5 rounded-full bg-[#161513] px-4 py-1.5 text-xs font-bold text-[#f7f2e7]"
                >
                  Limpiar filtros
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredProfiles.map((p) => (
                  <CommunityRowCard
                    key={p.id}
                    profile={p}
                    requestsCount={requestsCountByProfile[p.id] || 0}
                    postsCount={postsCountByProfile[p.id] || 0}
                    profileTags={profileTagsMap[p.id] || []}
                    isMine={isOwnProfile(p)}
                    onOpen={setSelectedProfile}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'Encuentros' && (
          <div className="space-y-4">
            <section style={{ backgroundColor: uiTheme.surfaceColor }} className="rounded-2xl border border-[#e0d4bc] p-4">
              <h2 className="text-base font-black uppercase">Invitar a entrenar juntos</h2>
              {availableTargets.length === 0 ? (
                <p className="mt-2.5 text-xs opacity-75">No hay otros socios aprobados disponibles para invitar.</p>
              ) : (
                <form onSubmit={handleSendRequest} className="mt-3 space-y-2.5">
                  <select value={targetProfileId} onChange={(e) => setTargetProfileId(e.target.value)} className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]">
                    {availableTargets.map((p) => <option key={p.id} value={p.id}>{p.full_name} ({p.borough || 'CDMX'})</option>)}
                  </select>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <select value={requestDiscipline} onChange={(e) => setRequestDiscipline(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]">{DISCIPLINES.map((d) => <option key={d} value={d}>{d}</option>)}</select>
                    <input type="date" min={todayIso} value={requestDate} onChange={(e) => setRequestDate(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                    <input type="time" value={requestTime} onChange={(e) => setRequestTime(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                  </div>
                  <input type="text" value={zoneNote} onChange={(e) => setZoneNote(e.target.value)} placeholder="Gimnasio o zona" className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                  <textarea rows={2} value={requestMessage} onChange={(e) => setRequestMessage(e.target.value)} placeholder="Mensaje corto (ej. sparring suave, 3 rounds)" className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                  {requestError && <p className="text-xs font-bold text-rose-700">{requestError}</p>}
                  {requestFeedback && <p className="text-xs font-bold text-emerald-700">{requestFeedback}</p>}
                  <button type="submit" disabled={sendingRequest} className="rounded-full bg-[#161513] px-4 py-2 text-xs font-extrabold uppercase text-[#f7f2e7]">{sendingRequest ? 'Enviando...' : 'Enviar'}</button>
                </form>
              )}
            </section>

            <section style={{ backgroundColor: uiTheme.surfaceColor }} className="space-y-2.5 rounded-2xl border border-[#e0d4bc] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <button type="button" onClick={() => setInboxMode('received')} className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold uppercase ${inboxMode === 'received' ? 'bg-[#161513] text-[#f7f2e7]' : 'bg-white text-[#161513]'}`}>Recibidas ({receivedRequests.length})</button>
                  <button type="button" onClick={() => setInboxMode('sent')} className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold uppercase ${inboxMode === 'sent' ? 'bg-[#161513] text-[#f7f2e7]' : 'bg-white text-[#161513]'}`}>Enviadas ({sentRequests.length})</button>
                </div>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-1.5 text-xs font-bold text-[#161513]">
                  <option value="Todas">Todas</option>
                  {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {filteredRequests.map((r) => (
                <div key={r.id} className="rounded-xl border border-[#e0d4bc] bg-white p-3.5 text-[#161513]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold">{inboxMode === 'received' ? `De: ${r.requester_name}` : `Para: ${r.target_name}`}</p>
                    <span className="rounded-full bg-[#161513] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#f3d18a]">{r.status || 'Pendiente'}</span>
                  </div>
                  <p className="text-xs opacity-75">{r.discipline} · {r.agreed_date || '—'} · {r.agreed_time || '—'} · {r.agreed_place || r.zone_note || 'CDMX'}</p>
                  {r.message && <p className="mt-1.5 text-xs text-[#3a352c]">“{r.message}”</p>}
                  {r.status === 'Aceptada' && (
                    <p className="mt-2 rounded-lg border border-[#d6c29a] bg-[#fbf8f1] px-2.5 py-1.5 text-xs font-bold text-[#8d7443]">
                      Cita confirmada: {r.agreed_date || '—'} a las {r.agreed_time || '—'} en {r.agreed_place || r.zone_note || 'CDMX'}
                    </p>
                  )}
                  {inboxMode === 'received' && (r.status || 'Pendiente') === 'Pendiente' && (
                    <div className="mt-2 flex gap-2">
                      <button type="button" disabled={busyActionId === r.id} onClick={() => handleUpdateRequestStatus(r, 'Aceptada')} className="rounded-full bg-emerald-700 px-3 py-1 text-xs font-bold text-white">Aceptar</button>
                      <button type="button" disabled={busyActionId === r.id} onClick={() => handleUpdateRequestStatus(r, 'Declinada')} className="rounded-full border px-3 py-1 text-xs font-bold">Declinar</button>
                    </div>
                  )}
                </div>
              ))}
            </section>
          </div>
        )}

        {activeTab === 'Mi carta' && (
          <section style={{ backgroundColor: uiTheme.surfaceColor }} className="space-y-4 rounded-2xl border border-[#e0d4bc] p-4">
            {!sessionUser ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setAuthError('');
                  const cleanEmail = authEmail.trim().toLowerCase();
                  if (!cleanEmail.includes('@')) return setAuthError('Escribe un correo válido.');
                  setAuthBusy(true);
                  const fn = authMode === 'register' ? supabase.auth.signUp : supabase.auth.signInWithPassword;
                  const { error } = await fn.call(supabase.auth, { email: cleanEmail, password: authPassword });
                  setAuthBusy(false);
                  if (error) setAuthError(error.message);
                  else await loadAll();
                }}
                className="space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#e0d4bc] bg-white p-1.5 text-[#161513]">
                  <button
                    type="button"
                    onClick={() => { setRegisterAccountType('user'); setRole('Atleta'); }}
                    className={`rounded-xl py-2 text-xs font-extrabold uppercase ${registerAccountType === 'user' ? 'bg-[#161513] text-[#f3d18a]' : 'text-[#6f6758]'}`}
                  >
                    Registrar usuario
                  </button>
                  <button
                    type="button"
                    onClick={() => { setRegisterAccountType('club'); setRole('Gimnasio / Dojo'); }}
                    className={`rounded-xl py-2 text-xs font-extrabold uppercase ${registerAccountType === 'club' ? 'bg-[#161513] text-[#f3d18a]' : 'text-[#6f6758]'}`}
                  >
                    Registrar club
                  </button>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setAuthMode('login')} className={`flex-1 rounded-full py-2 text-xs font-bold uppercase ${authMode === 'login' ? 'bg-[#161513] text-[#f7f2e7]' : 'bg-white'}`}>Entrar</button>
                  <button type="button" onClick={() => setAuthMode('register')} className={`flex-1 rounded-full py-2 text-xs font-bold uppercase ${authMode === 'register' ? 'bg-[#161513] text-[#f7f2e7]' : 'bg-white'}`}>Registrarse</button>
                </div>
                <input type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="tu@correo.com" className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                <input type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="Contraseña" className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                {authError && <p className="text-xs text-rose-700">{authError}</p>}
                <button type="submit" disabled={authBusy} className="w-full rounded-full bg-[#161513] py-2.5 text-xs font-extrabold uppercase text-[#f7f2e7]">
                  {authMode === 'register' ? (registerAccountType === 'club' ? 'Crear cuenta de club' : 'Crear cuenta') : 'Entrar'}
                </button>
              </form>
            ) : myProfile && !editingId ? (
              <div className="space-y-3">
                {myProfile.approval_status === 'pending' && (
                  <div className="rounded-xl border border-[#d6c29a] bg-white px-3.5 py-2.5 text-xs font-bold text-[#8d7443]">
                    {uiCopy.pendingBannerText}
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-bold opacity-75">{sessionUser.email}</p>
                  <button type="button" onClick={() => supabase.auth.signOut()} className="rounded-full border border-[#161513]/20 bg-white px-3 py-1 text-xs font-bold text-[#161513]">Salir</button>
                </div>
                <CombatPosterCard
                  profile={myProfile}
                  requestsCount={requestsCountByProfile[myProfile.id] || 0}
                  postsCount={postsCountByProfile[myProfile.id] || 0}
                  profileTags={profileTagsMap[myProfile.id] || []}
                  canManage
                  isMine
                  onSparrow={() => setActiveTab('Encuentros')}
                  onShare={async (p) => {
                    await navigator.clipboard?.writeText(getCardShareUrl(p.id));
                    setCopiedId(p.id);
                    setTimeout(() => setCopiedId(''), 2000);
                  }}
                  onEdit={handleStartEdit}
                  onDelete={async (p) => {
                    if (!window.confirm('¿Borrar?')) return;
                    await supabase.from('profiles').delete().eq('id', p.id);
                    await loadAll();
                  }}
                  copiedId={copiedId}
                />
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-black uppercase">{editingId ? 'Editar carta' : registerAccountType === 'club' ? 'Alta de club / gimnasio' : 'Mi carta'}</h2>
                  <div className="flex gap-2">
                    {editingId && <button type="button" onClick={() => setEditingId('')} className="rounded-full border border-[#161513]/20 bg-white px-3 py-1 text-xs font-bold text-[#161513]">Cancelar</button>}
                    <button type="button" onClick={() => supabase.auth.signOut()} className="rounded-full border border-[#161513]/20 bg-white px-3 py-1 text-xs font-bold text-[#161513]">Salir</button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => { setRegisterAccountType('user'); if (role === 'Gimnasio / Dojo') setRole('Atleta'); }}
                    className={`rounded-xl border py-2 text-xs font-bold ${registerAccountType === 'user' ? 'border-[#161513] bg-[#161513] text-[#f3d18a]' : 'border-[#d6c7aa] bg-white text-[#161513]'}`}
                  >
                    Usuario (Atleta / Coach)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setRegisterAccountType('club'); setRole('Gimnasio / Dojo'); }}
                    className={`rounded-xl border py-2 text-xs font-bold ${registerAccountType === 'club' ? 'border-[#161513] bg-[#161513] text-[#f3d18a]' : 'border-[#d6c7aa] bg-white text-[#161513]'}`}
                  >
                    Club / Gimnasio
                  </button>
                </div>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={registerAccountType === 'club' ? 'Nombre del club o gimnasio' : 'Nombre completo'} className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                <div className="grid gap-2 sm:grid-cols-3">
                  <select
                    value={registerAccountType === 'club' ? 'Gimnasio / Dojo' : role}
                    onChange={(e) => { setRole(e.target.value); setRegisterAccountType(e.target.value === 'Gimnasio / Dojo' ? 'club' : 'user'); }}
                    className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]"
                  >
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <select value={skillLevel} onChange={(e) => setSkillLevel(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]">{SKILL_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}</select>
                  <select
                    value={primaryDiscipline}
                    onChange={(e) => {
                      const next = e.target.value;
                      setPrimaryDiscipline(next);
                      setSelectedDisciplines((prev) => (prev.includes(next) ? prev : [next, ...prev]));
                    }}
                    className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]"
                  >
                    {DISCIPLINES.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="rounded-xl border border-[#e0d4bc] bg-white p-3 text-[#161513]">
                  <p className="text-[11px] font-extrabold uppercase text-[#8d7443]">Disciplinas / deportes (puedes elegir varios)</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {DISCIPLINES.map((disc) => {
                      const active = selectedDisciplines.includes(disc);
                      return (
                        <button
                          key={disc}
                          type="button"
                          onClick={() => toggleDiscipline(disc)}
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            active ? 'bg-[#161513] text-[#f3d18a]' : 'border border-[#d6c7aa] bg-[#fbf8f1] text-[#161513]'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}{disc}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {registerAccountType !== 'club' && (
                  <div className="rounded-xl border border-[#e0d4bc] bg-white p-3 text-[#161513]">
                    <p className="text-[11px] font-extrabold uppercase text-[#8d7443]">Roles / facetas en tu perfil (puedes elegir varias)</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {PROFILE_TAGS.map((tag) => {
                        const active = selectedTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => toggleProfileTag(tag)}
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              active ? 'bg-[#161513] text-[#f3d18a]' : 'border border-[#d6c7aa] bg-[#fbf8f1] text-[#161513]'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}{tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div className="grid gap-2 sm:grid-cols-3">
                  <input type="text" value={fightRecord} onChange={(e) => setFightRecord(e.target.value)} placeholder="Récord" className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                  <input type="text" value={weightClass} onChange={(e) => setWeightClass(e.target.value)} placeholder={registerAccountType === 'club' ? 'Cupo / tatami' : 'Peso'} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                  <input type="text" value={gymName} onChange={(e) => setGymName(e.target.value)} placeholder={registerAccountType === 'club' ? 'Sede o alias del club' : 'Gimnasio base'} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                </div>
                <select value={borough} onChange={(e) => setBorough(e.target.value)} className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]">
                  {CDMX_BOROUGHS.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
                </select>
                <div className="space-y-2 rounded-xl border border-[#d6c7aa] bg-white p-3 text-[#161513]">
                  <div className="flex items-center justify-between gap-2">
                    <input type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} className="block w-full text-xs" />
                    {(photoPreview || photoUrl) && (
                      <button type="button" onClick={() => { setPhotoFile(null); setPhotoPreview(''); setPhotoUrl(''); }} className="shrink-0 rounded-full border border-rose-700/30 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">Quitar foto</button>
                    )}
                  </div>
                  <input type="url" value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="O URL de foto" className="w-full rounded-xl border border-[#e0d4bc] bg-[#fbf8f1] px-3 py-1.5 text-xs" />
                </div>
                <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder={registerAccountType === 'club' ? 'Horarios de Open Mat, promoción del club o invitación a interclubes...' : 'Bio'} className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm text-[#161513]" />
                {saveError && <p className="text-xs text-rose-700">{saveError}</p>}
                <button type="submit" disabled={saving || uploadingPhoto} className="w-full rounded-full bg-[#161513] py-2.5 text-xs font-extrabold uppercase text-[#f7f2e7]">{uploadingPhoto ? 'Subiendo foto...' : saving ? 'Guardando...' : 'Guardar'}</button>
              </form>
            )}
          </section>
        )}

        {activeTab === 'Admin' && isAdmin && (
          <section style={{ backgroundColor: uiTheme.surfaceColor }} className="space-y-4 rounded-2xl border border-[#c6a769] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black uppercase">Admin Total</h2>
              <div className="flex flex-wrap gap-1.5">
                {[
                  ['perfiles', 'Perfiles'],
                  ['diseno', 'Colores y letras'],
                  ['textos', 'Palabras'],
                  ['tablero', 'Tablero'],
                  ['encuentros', 'Encuentros'],
                  ['reportes', `Reportes (${reports.length})`],
                  ['buzon', `Buzón (${unreadFeedbackCount})`],
                ].map(([id, label]) => (
                  <button key={id} type="button" onClick={() => setAdminSection(id)} className={`rounded-full px-3 py-1 text-xs font-bold ${adminSection === id ? 'bg-[#161513] text-[#f3d18a]' : 'border border-[#e0d4bc] bg-white text-[#161513]'}`}>{label}</button>
                ))}
              </div>
            </div>
            {adminNotice && <p className="text-xs font-bold text-[#8d7443]">{adminNotice}</p>}
            {adminSection === 'buzon' && (
              <div className="space-y-2.5">
                {feedbackMessages.length === 0 ? (
                  <p className="rounded-xl border border-[#e0d4bc] bg-white p-3.5 text-xs text-[#6f6758]">No hay sugerencias ni mensajes en el buzón.</p>
                ) : (
                  feedbackMessages.map((msg) => (
                    <div key={msg.id} className="rounded-xl border border-[#e0d4bc] bg-white p-3.5 text-[#161513]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-bold">{msg.sender_name || msg.sender_email || 'Usuario'} · <span className="text-[#8d7443]">{msg.category}</span></p>
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${(msg.status || 'Nuevo') === 'Nuevo' ? 'bg-[#161513] text-[#f3d18a]' : 'bg-[#efe7d6] text-[#6f6758]'}`}>
                          {msg.status || 'Nuevo'}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#3a352c]">{msg.message}</p>
                      <p className="mt-1 text-[10px] opacity-70">{msg.sender_email} · {new Date(msg.created_at).toLocaleString()}</p>
                      <div className="mt-2.5 flex gap-2">
                        {(msg.status || 'Nuevo') !== 'Leído' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await supabase.from('feedback_messages').update({ status: 'Leído' }).eq('id', msg.id);
                              setAdminNotice('Mensaje marcado como leído.');
                              await loadAll();
                            }}
                            className="rounded-full bg-emerald-700 px-3 py-1 text-xs font-bold text-white"
                          >
                            Marcar leído
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm('¿Borrar este mensaje del buzón?')) return;
                            await supabase.from('feedback_messages').delete().eq('id', msg.id);
                            setAdminNotice('Mensaje eliminado.');
                            await loadAll();
                          }}
                          className="rounded-full border border-rose-700/30 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700"
                        >
                          Borrar
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
            {adminSection === 'reportes' && (
              <div className="space-y-2.5">
                {reports.length === 0 ? (
                  <p className="rounded-xl border border-[#e0d4bc] bg-white p-3.5 text-xs text-[#6f6758]">No hay reportes locales registrados.</p>
                ) : (
                  reports.map((rep) => (
                    <div key={rep.id} className="rounded-xl border border-[#e0d4bc] bg-white p-3.5 text-[#161513]">
                      <p className="text-sm font-bold">{rep.profileName}</p>
                      <p className="text-xs opacity-75">Reportado por: {rep.reporter} · {new Date(rep.createdAt).toLocaleString()}</p>
                    </div>
                  ))
                )}
              </div>
            )}
            {adminSection === 'diseno' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(uiTheme));
                  await supabase.from('app_settings').upsert({ key: 'ui_theme', value: uiTheme, updated_at: new Date().toISOString() }, { onConflict: 'key' });
                  setThemeSavedNotice('Guardado.');
                  setTimeout(() => setThemeSavedNotice(''), 2500);
                }}
                className="space-y-3 rounded-2xl border border-[#e0d4bc] bg-white p-4 text-[#161513]"
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <label className="text-xs font-bold">Fondo<input type="color" value={uiTheme.bgColor} onChange={(e) => setUiTheme((p) => ({ ...p, bgColor: e.target.value }))} className="mt-1 h-9 w-full rounded-lg border" /></label>
                  <label className="text-xs font-bold">Tarjetas<input type="color" value={uiTheme.surfaceColor} onChange={(e) => setUiTheme((p) => ({ ...p, surfaceColor: e.target.value }))} className="mt-1 h-9 w-full rounded-lg border" /></label>
                  <label className="text-xs font-bold">Acento<input type="color" value={uiTheme.accentColor} onChange={(e) => setUiTheme((p) => ({ ...p, accentColor: e.target.value }))} className="mt-1 h-9 w-full rounded-lg border" /></label>
                  <label className="text-xs font-bold">Texto<input type="color" value={uiTheme.inkColor} onChange={(e) => setUiTheme((p) => ({ ...p, inkColor: e.target.value }))} className="mt-1 h-9 w-full rounded-lg border" /></label>
                </div>
                <div className="flex gap-2">
                  <select value={uiTheme.fontId} onChange={(e) => setUiTheme((p) => ({ ...p, fontId: e.target.value }))} className="rounded-lg border bg-[#faf6ee] px-3 py-2 text-xs font-bold">
                    {FONT_OPTIONS.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
                  </select>
                  <button type="submit" className="rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]">Guardar estilo</button>
                </div>
                {themeSavedNotice && <p className="text-xs font-bold text-[#8d7443]">{themeSavedNotice}</p>}
              </form>
            )}
            {adminSection === 'textos' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  localStorage.setItem(COPY_STORAGE_KEY, JSON.stringify(uiCopy));
                  await supabase.from('app_settings').upsert({ key: 'ui_copy', value: uiCopy, updated_at: new Date().toISOString() }, { onConflict: 'key' });
                  setCopySavedNotice('Guardado.');
                  setTimeout(() => setCopySavedNotice(''), 2500);
                }}
                className="space-y-2.5 rounded-2xl border border-[#e0d4bc] bg-white p-4 text-[#161513]"
              >
                <div className="grid gap-2 sm:grid-cols-2">
                  <input type="text" value={uiCopy.brandName} onChange={(e) => setUiCopy((p) => ({ ...p, brandName: e.target.value }))} placeholder="Nombre de la app" className="rounded-xl border px-3 py-2 text-sm" />
                  <input type="text" value={uiCopy.brandSubtitle} onChange={(e) => setUiCopy((p) => ({ ...p, brandSubtitle: e.target.value }))} placeholder="Subtítulo superior" className="rounded-xl border px-3 py-2 text-sm" />
                </div>
                <input type="text" value={uiCopy.heroEyebrow} onChange={(e) => setUiCopy((p) => ({ ...p, heroEyebrow: e.target.value }))} placeholder="Etiqueta Inicio" className="w-full rounded-xl border px-3 py-2 text-sm" />
                <input type="text" value={uiCopy.heroTitle} onChange={(e) => setUiCopy((p) => ({ ...p, heroTitle: e.target.value }))} placeholder="Título Inicio" className="w-full rounded-xl border px-3 py-2 text-sm" />
                <textarea rows={2} value={uiCopy.heroSubtitle} onChange={(e) => setUiCopy((p) => ({ ...p, heroSubtitle: e.target.value }))} placeholder="Subtítulo Inicio" className="w-full rounded-xl border px-3 py-2 text-sm" />
                <input type="text" value={uiCopy.pendingBannerText} onChange={(e) => setUiCopy((p) => ({ ...p, pendingBannerText: e.target.value }))} placeholder="Aviso pendiente" className="w-full rounded-xl border px-3 py-2 text-sm" />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    ['tabInicio', 'Pestaña Inicio'],
                    ['tabTablero', 'Pestaña Tablero'],
                    ['tabComunidad', 'Pestaña Comunidad'],
                    ['tabEncuentros', 'Pestaña Encuentros'],
                    ['tabMapa', 'Pestaña Mapa'],
                    ['tabCarta', 'Pestaña Mi carta'],
                    ['tabAdmin', 'Pestaña Admin'],
                  ].map(([k, ph]) => (
                    <input key={k} type="text" value={uiCopy[k]} onChange={(e) => setUiCopy((p) => ({ ...p, [k]: e.target.value }))} placeholder={ph} className="rounded-xl border px-2.5 py-1.5 text-xs" />
                  ))}
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]">Guardar para todos</button>
                  <button type="button" onClick={() => setUiCopy(DEFAULT_UI_COPY)} className="rounded-lg border bg-[#faf6ee] px-3 py-2 text-xs font-bold">Restaurar</button>
                </div>
                {copySavedNotice && <p className="text-xs font-bold text-[#8d7443]">{copySavedNotice}</p>}
              </form>
            )}
            {adminSection === 'perfiles' && (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input type="text" value={adminSearch} onChange={(e) => setAdminSearch(e.target.value)} placeholder="Buscar..." className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-xs text-[#161513]" />
                  <select value={adminFilter} onChange={(e) => setAdminFilter(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-xs font-bold text-[#161513]">
                    <option value="all">Todas</option>
                    <option value="pending">Pendientes</option>
                    <option value="approved">Aprobadas</option>
                    <option value="no_photo">Sin foto</option>
                  </select>
                </div>
                <div className="space-y-2.5">
                  {adminFilteredProfiles.map((p) => {
                    const cleanEmail = (p.email || '').trim().toLowerCase();
                    const isProfileAdmin = cleanEmail && adminEmails.includes(cleanEmail);
                    return (
                      <div key={p.id} className="rounded-xl border border-[#e0d4bc] bg-white p-3.5 text-[#161513]">
                        <p className="text-sm font-bold">{p.full_name} · {p.borough || 'CDMX'}</p>
                        <p className="text-xs opacity-70">{p.role} · {p.primary_discipline}{cleanEmail ? ` · ${cleanEmail}` : ''}</p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {p.approval_status !== 'approved' && (
                            <button type="button" onClick={async () => { await supabase.from('profiles').update({ approval_status: 'approved' }).eq('id', p.id); setAdminNotice('Aprobado.'); await loadAll(); }} className="rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white">Aprobar</button>
                          )}
                          <button type="button" onClick={() => handleStartEdit(p)} className="rounded-full bg-[#161513] px-3 py-1.5 text-xs font-bold text-[#f7f2e7]">Editar</button>
                          <button type="button" onClick={async () => { if (!window.confirm('¿Borrar?')) return; await supabase.from('profiles').delete().eq('id', p.id); await loadAll(); }} className="rounded-full border border-rose-700/30 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700">Eliminar</button>
                          {cleanEmail !== ADMIN_EMAIL.toLowerCase() && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (isProfileAdmin) await supabase.from('admin_users').delete().eq('email', cleanEmail);
                                else await supabase.from('admin_users').upsert({ email: cleanEmail }, { onConflict: 'email' });
                                setAdminNotice(isProfileAdmin ? 'Admin quitado.' : 'Admin asignado.');
                                await loadAll();
                              }}
                              className="rounded-full border border-[#c6a769] bg-[#f7f2e7] px-3 py-1.5 text-xs font-bold"
                            >
                              {isProfileAdmin ? 'Quitar admin' : 'Hacer admin'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
            {adminSection === 'tablero' && (
              <div className="space-y-2.5">
                {posts.map((post) => (
                  <div key={post.id} className="rounded-xl border border-[#e0d4bc] bg-white p-3.5 text-[#161513]">
                    <p className="text-sm font-bold">{post.club_name || post.author_name} · {post.activity_type}</p>
                    <p className="text-xs opacity-80">{post.content}</p>
                    <div className="mt-2 flex gap-2">
                      <button type="button" onClick={() => { setEditingPostId(post.id); setEditingPostClub(post.club_name || post.author_name || ''); setEditingPostDate(post.event_date || ''); setEditingPostContent(post.content || ''); setActiveTab('Tablero'); }} className="rounded-full bg-[#161513] px-3 py-1 text-xs font-bold text-[#f7f2e7]">Editar</button>
                      <button type="button" onClick={() => handleDeletePost(post.id)} className="rounded-full border border-rose-700/30 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">Borrar</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {adminSection === 'encuentros' && (
              <div className="space-y-2.5">
                {requests.map((req) => (
                  <div key={req.id} className="rounded-xl border border-[#e0d4bc] bg-white p-3.5 text-[#161513]">
                    {editingReqId === req.id ? (
                      <div className="space-y-2">
                        <div className="grid gap-2 sm:grid-cols-3">
                          <select value={editingReqStatus} onChange={(e) => setEditingReqStatus(e.target.value)} className="rounded-lg border px-2 py-1.5 text-xs">
                            {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                          <input type="date" value={editingReqDate} onChange={(e) => setEditingReqDate(e.target.value)} className="rounded-lg border px-2 py-1.5 text-xs" />
                          <input type="time" value={editingReqTime} onChange={(e) => setEditingReqTime(e.target.value)} className="rounded-lg border px-2 py-1.5 text-xs" />
                        </div>
                        <input type="text" value={editingReqPlace} onChange={(e) => setEditingReqPlace(e.target.value)} placeholder="Lugar" className="w-full rounded-lg border px-3 py-1.5 text-xs" />
                        <input type="text" value={editingReqMessage} onChange={(e) => setEditingReqMessage(e.target.value)} placeholder="Mensaje" className="w-full rounded-lg border px-3 py-1.5 text-xs" />
                        <div className="flex gap-2">
                          <button type="button" onClick={() => handleSaveEditRequest(req.id)} className="rounded-full bg-[#161513] px-3 py-1 text-xs font-bold text-[#f3d18a]">Guardar</button>
                          <button type="button" onClick={() => setEditingReqId('')} className="rounded-full border px-3 py-1 text-xs">Cancelar</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-sm font-bold">{req.requester_name} → {req.target_name} · {req.status || 'Pendiente'}</p>
                        <p className="text-xs opacity-80">{req.discipline} · {req.agreed_date || '—'} · {req.agreed_time || '—'} · {req.agreed_place || req.zone_note || 'CDMX'}</p>
                        <div className="mt-2 flex gap-2">
                          <button type="button" onClick={() => { setEditingReqId(req.id); setEditingReqStatus(req.status || 'Pendiente'); setEditingReqDate(req.agreed_date || ''); setEditingReqTime(req.agreed_time || '12:00'); setEditingReqPlace(req.agreed_place || req.zone_note || ''); setEditingReqMessage(req.message || ''); }} className="rounded-full bg-[#161513] px-3 py-1 text-xs font-bold text-[#f7f2e7]">Editar</button>
                          <button type="button" onClick={() => handleDeleteRequest(req.id)} className="rounded-full border border-rose-700/30 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">Borrar</button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <footer className="mt-8 border-t border-[#e0d4bc]/80 pt-4 text-center text-[11px] opacity-75">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <button type="button" onClick={() => setLegalModal('privacy')} className="underline underline-offset-2">
              Aviso de privacidad
            </button>
            <button type="button" onClick={() => setLegalModal('cookies')} className="underline underline-offset-2">
              Aviso de cookies
            </button>
            <button type="button" onClick={() => setLegalModal('prefs')} className="underline underline-offset-2">
              Preferencias de cookies
            </button>
          </div>
        </footer>

        {legalModal && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center"
            onClick={() => setLegalModal('')}
          >
            <div
              style={{ backgroundColor: uiTheme.surfaceColor, color: uiTheme.inkColor }}
              className="w-full max-w-md rounded-3xl border border-[#d6c29a] p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black uppercase">
                  {legalModal === 'privacy' && 'Aviso de privacidad'}
                  {legalModal === 'cookies' && 'Aviso de cookies'}
                  {legalModal === 'prefs' && 'Preferencias de cookies'}
                </h3>
                <button
                  type="button"
                  onClick={() => setLegalModal('')}
                  className="rounded-full bg-[#161513] px-3 py-1 text-[11px] font-bold text-[#f7f2e7]"
                >
                  Cerrar
                </button>
              </div>

              {legalModal === 'privacy' && (
                <p className="mt-3 text-xs leading-relaxed opacity-85">
                  {uiCopy.brandName} trata los datos de perfil, convocatorias y encuentros únicamente para la operación de la comunidad y moderación.
                </p>
              )}

              {legalModal === 'cookies' && (
                <p className="mt-3 text-xs leading-relaxed opacity-85">
                  Se usan cookies y almacenamiento local esenciales para mantener la sesión, el tema visual y tus preferencias.
                </p>
              )}

              {legalModal === 'prefs' && (
                <div className="mt-3 space-y-2.5 text-xs">
                  <label className="flex items-center justify-between rounded-xl border border-[#e0d4bc] bg-white px-3 py-2 text-[#161513]">
                    <span className="font-bold">Esenciales (sesión y seguridad)</span>
                    <input type="checkbox" checked disabled />
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-[#e0d4bc] bg-white px-3 py-2 text-[#161513]">
                    <span className="font-bold">Preferencias (tema y filtros)</span>
                    <input
                      type="checkbox"
                      checked={cookiePrefs.preferences}
                      onChange={(e) => setCookiePrefs((p) => ({ ...p, preferences: e.target.checked }))}
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-[#e0d4bc] bg-white px-3 py-2 text-[#161513]">
                    <span className="font-bold">Métricas de uso</span>
                    <input
                      type="checkbox"
                      checked={cookiePrefs.analytics}
                      onChange={(e) => setCookiePrefs((p) => ({ ...p, analytics: e.target.checked }))}
                    />
                  </label>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => saveCookiePrefs({ preferences: false, analytics: false })}
                      className="flex-1 rounded-full border border-[#161513]/25 bg-white py-2 font-bold text-[#161513]"
                    >
                      Solo esenciales
                    </button>
                    <button
                      type="button"
                      onClick={() => saveCookiePrefs(cookiePrefs)}
                      className="flex-1 rounded-full bg-[#161513] py-2 font-extrabold text-[#f7f2e7]"
                    >
                      Guardar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {selectedProfile && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-2.5 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm sm:items-center sm:p-4"
          onClick={closeProfileModal}
        >
          <div
            className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-[28px] border border-[#dfd2b8] bg-[#f7f2e7] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-[#e0d4bc] bg-[#fbf8f1]/95 px-4 py-2.5 backdrop-blur">
              <span className="truncate text-xs font-black uppercase tracking-wider text-[#161513]">
                {selectedProfile.full_name}
              </span>
              <button
                type="button"
                onClick={closeProfileModal}
                className="shrink-0 rounded-full bg-[#161513] px-4 py-1.5 text-xs font-extrabold uppercase text-[#f7f2e7] active:scale-95"
              >
                Cerrar
              </button>
            </div>
            <div className="overflow-y-auto overscroll-contain p-3 pb-6 [scrollbar-width:none]">
              <CombatPosterCard
                profile={selectedProfile}
                requestsCount={requestsCountByProfile[selectedProfile.id] || 0}
                postsCount={postsCountByProfile[selectedProfile.id] || 0}
                profileTags={profileTagsMap[selectedProfile.id] || []}
                canManage={Boolean(sessionUser && (isAdmin || selectedProfile.user_id === sessionUser.id))}
                isMine={isOwnProfile(selectedProfile)}
                reportedId={reportedId}
                onBlock={handleBlockProfile}
                onReport={handleReportProfile}
                onSparrow={(p) => { closeProfileModal(); setTargetProfileId(p.id); setActiveTab('Encuentros'); }}
                onShare={async (p) => { await navigator.clipboard?.writeText(getCardShareUrl(p.id)); setCopiedId(p.id); setTimeout(() => setCopiedId(''), 2000); }}
                onEdit={handleStartEdit}
                onDelete={async (p) => { if (!window.confirm('¿Borrar?')) return; await supabase.from('profiles').delete().eq('id', p.id); closeProfileModal(); await loadAll(); }}
                copiedId={copiedId}
              />
            </div>
          </div>
        </div>
      )}

      <nav style={{ backgroundColor: uiTheme.surfaceColor }} className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-[#e0d4bc] px-1 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        {tabs.map((tab) => (
          <button key={tab.id} type="button" onClick={() => { closeProfileModal(); setActiveTab(tab.id); }} className={`flex flex-1 flex-col items-center rounded-xl py-1.5 text-[10px] font-extrabold ${activeTab === tab.id ? 'bg-[#161513] text-[#f7f2e7]' : 'opacity-75'}`}>
            <span>{tab.icon}</span>
            <span className="mt-0.5 truncate">{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
