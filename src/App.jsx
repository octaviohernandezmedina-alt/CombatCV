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
const SKILL_LEVELS = [
  'Principiante',
  'Intermedio',
  'Avanzado',
  'Competidor',
  'Profesional',
];
const ACTIVITY_TYPES = [
  'Open Mat',
  'Entrenar juntos',
  'Interclub',
  'Seminario',
  'Aviso de gym',
];
const REQUEST_STATUSES = ['Pendiente', 'Aceptada', 'Declinada'];
const ADMIN_EMAIL = 'octaviohernandezmedina@gmail.com';
const PENDING_BIO_DEFAULT = 'Pendiente de validación por administrador.';
const DEFAULT_RECORD = '0 - 0 - 0';
const COPY_STORAGE_KEY = 'combatcv_ui_copy_v1';
const COOKIE_PREFS_KEY = 'combatcv_cookie_prefs_v1';

const DEFAULT_UI_COPY = {
  heroEyebrow: 'Red interclubes',
  heroTitle: 'Open mats, entrenar juntos y cartas de combate en CDMX.',
  heroSubtitle:
    'Publica convocatorias entre gimnasios, reacciona a sesiones de otros clubes, envía invitaciones privadas y gestiona tu carta validada.',
  pendingBannerText:
    'Tu perfil ha sido creado, ahora espera a que un administrador te valide.',
};

const DEFAULT_COOKIE_PREFS = {
  essential: true,
  functional: true,
  analytics: false,
  updatedAt: '',
};

const BASE_TABS = [
  { id: 'Inicio', label: 'Inicio', icon: '⌂' },
  { id: 'Tablero', label: 'Tablero', icon: '◫' },
  { id: 'Comunidad', label: 'Comunidad', icon: '◉' },
  { id: 'Encuentros', label: 'Encuentros', icon: '⇄' },
  { id: 'Mapa', label: 'Mapa', icon: '◎' },
  { id: 'Mi carta', label: 'Mi carta', icon: '▣' },
];

function loadSavedCopy() {
  try {
    const raw = localStorage.getItem(COPY_STORAGE_KEY);
    if (!raw) return DEFAULT_UI_COPY;
    return { ...DEFAULT_UI_COPY, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_UI_COPY;
  }
}

function loadCookiePrefs() {
  try {
    const raw = localStorage.getItem(COOKIE_PREFS_KEY);
    if (!raw) return DEFAULT_COOKIE_PREFS;
    return { ...DEFAULT_COOKIE_PREFS, ...JSON.parse(raw), essential: true };
  } catch {
    return DEFAULT_COOKIE_PREFS;
  }
}

function getProfileDisciplines(profile) {
  if (Array.isArray(profile?.disciplines) && profile.disciplines.length > 0) {
    return profile.disciplines;
  }
  return profile?.primary_discipline ? [profile.primary_discipline] : [];
}

function getLevelNumber(level) {
  const map = {
    Principiante: '01',
    Marfil: '01',
    Intermedio: '02',
    Bronce: '02',
    Avanzado: '03',
    Plata: '03',
    Competidor: '04',
    Oro: '04',
    Profesional: '05',
    Rainbow: '05',
  };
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

function ensureLeafletLoaded() {
  return new Promise((resolve, reject) => {
    if (window.L) {
      resolve(window.L);
      return;
    }
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    const existingScript = document.getElementById('leaflet-js');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.L));
      existingScript.addEventListener('error', () => reject(new Error('Leaflet load error')));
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

function CdmxLeafletMap({
  isActive,
  profiles,
  selectedBorough,
  onSelectBorough,
  onSelectProfile,
  onInviteProfile,
  requestsCountByProfile,
  postsCountByProfile,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const [mapStatus, setMapStatus] = useState('loading');
  const [focusedProfile, setFocusedProfile] = useState(null);

  const groupedByBorough = useMemo(() => {
    const map = {};
    for (const b of CDMX_BOROUGHS) map[b.name] = [];
    for (const p of profiles) {
      const key = p.borough && BOROUGH_COORDS[p.borough] ? p.borough : 'Cuauhtémoc';
      if (!map[key]) map[key] = [];
      map[key].push(p);
    }
    return map;
  }, [profiles]);

  useEffect(() => {
    if (!isActive) return;
    let cancelled = false;
    ensureLeafletLoaded()
      .then((L) => {
        if (cancelled || !mapContainerRef.current) return;
        if (!mapInstanceRef.current) {
          const map = L.map(mapContainerRef.current, {
            center: [19.41, -99.15],
            zoom: 11,
            minZoom: 10,
            maxZoom: 17,
            zoomControl: true,
          });
          L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; OpenStreetMap &copy; CARTO',
            subdomains: 'abcd',
            maxZoom: 19,
          }).addTo(map);
          layerGroupRef.current = L.layerGroup().addTo(map);
          mapInstanceRef.current = map;
        }
        setMapStatus('ready');
        setTimeout(() => {
          mapInstanceRef.current?.invalidateSize();
        }, 120);
      })
      .catch(() => {
        if (!cancelled) setMapStatus('error');
      });

    return () => {
      cancelled = true;
    };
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

    CDMX_BOROUGHS.forEach((b) => {
      const count = (groupedByBorough[b.name] || []).length;
      const isSelected = selectedBorough === b.name;

      L.circle([b.lat, b.lng], {
        radius: isSelected ? 1750 : 1200,
        color: isSelected ? '#161513' : '#b8924a',
        weight: isSelected ? 2.5 : 1.2,
        fillColor: '#c6a769',
        fillOpacity: isSelected ? 0.22 : 0.08,
      })
        .on('click', () => onSelectBorough(isSelected ? 'Todas' : b.name))
        .addTo(group);

      const badgeIcon = L.divIcon({
        className: 'combatcv-borough-pin',
        html: `<div style="
          display:inline-flex;align-items:center;gap:5px;
          padding:4px 9px;border-radius:999px;
          background:${isSelected ? '#161513' : '#fbf8f1'};
          color:${isSelected ? '#f3d18a' : '#161513'};
          border:1.5px solid ${isSelected ? '#f3d18a' : '#c6a769'};
          font-size:10px;font-weight:800;white-space:nowrap;
          box-shadow:0 4px 12px rgba(22,21,19,0.22);
          transform:translate(-50%,-50%);cursor:pointer;
        ">
          <span>${b.name}</span>
          ${count > 0 ? `<span style="background:#c6a769;color:#161513;padding:0 5px;border-radius:999px;font-size:9px;">${count}</span>` : ''}
        </div>`,
        iconSize: [120, 28],
        iconAnchor: [60, 14],
      });

      L.marker([b.lat, b.lng], { icon: badgeIcon })
        .on('click', () => onSelectBorough(isSelected ? 'Todas' : b.name))
        .addTo(group);
    });

    const visiblePins =
      selectedBorough && selectedBorough !== 'Todas'
        ? profiles.filter((p) => (p.borough || 'Cuauhtémoc') === selectedBorough)
        : profiles;

    visiblePins.forEach((p) => {
      const base = getBoroughCoords(p.borough, p.map_lat, p.map_lng);
      const offset = getDeterministicOffset(p.id || p.full_name);
      const lat = base.lat + offset.dLat;
      const lng = base.lng + offset.dLng;
      const isFocused = focusedProfile?.id === p.id;
      const dim = isFocused ? 42 : 34;

      const memberIcon = L.divIcon({
        className: 'combatcv-member-pin',
        html: `<div style="
          width:${dim}px;height:${dim}px;border-radius:999px;
          border:2.5px solid ${isFocused ? '#161513' : '#c6a769'};
          background:#161513;color:#f3d18a;
          display:flex;align-items:center;justify-content:center;
          font-size:11px;font-weight:900;overflow:hidden;
          box-shadow:0 6px 16px rgba(0,0,0,0.3);cursor:pointer;
        ">
          ${
            p.photo_url
              ? `<img src="${p.photo_url}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:top;filter:grayscale(1) contrast(1.25);" />`
              : (p.full_name || 'CC').slice(0, 2).toUpperCase()
          }
        </div>`,
        iconSize: [dim, dim],
        iconAnchor: [dim / 2, dim / 2],
      });

      L.marker([lat, lng], { icon: memberIcon })
        .on('click', () => setFocusedProfile(p))
        .addTo(group);
    });
  }, [profiles, selectedBorough, groupedByBorough, mapStatus, focusedProfile, isActive, onSelectBorough]);

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-3xl border border-[#d6c29a] bg-[#f7f2e7] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e0d4bc] bg-[#fbf8f1] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#c6a769]" />
            <p className="text-xs font-black uppercase tracking-wider text-[#161513]">
              Mapa CDMX · {selectedBorough && selectedBorough !== 'Todas' ? selectedBorough : '16 Alcaldías'}
            </p>
          </div>
          <p className="text-[10px] font-semibold text-[#6f6758]">
            Zona orientativa por alcaldía
          </p>
        </div>

        <div className="relative h-[400px] w-full sm:h-[450px]">
          <div
            ref={mapContainerRef}
            className="h-full w-full"
            style={{
              filter: 'sepia(0.14) saturate(0.88) contrast(1.02)',
            }}
          />
          {mapStatus === 'loading' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#f4efe4]/90 text-xs font-bold text-[#6f6758]">
              Cargando calles y alcaldías de CDMX...
            </div>
          )}
          {mapStatus === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#f4efe4] p-4 text-center">
              <p className="text-xs font-bold text-[#161513]">
                No se pudo cargar el callejero externo. Usa el selector de alcaldías abajo.
              </p>
            </div>
          )}
        </div>
      </div>

      {focusedProfile && (
        <div className="rounded-2xl border border-[#c6a769] bg-[#fbf8f1] p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <AvatarBadge profile={focusedProfile} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-black text-[#161513]">
                  {focusedProfile.full_name}
                  {focusedProfile.nickname ? ` “${focusedProfile.nickname}”` : ''}
                </p>
                <p className="truncate text-xs text-[#6f6758]">
                  {focusedProfile.borough || focusedProfile.city_zone || 'CDMX'} · {getProfileDisciplines(focusedProfile).join(' · ') || focusedProfile.primary_discipline}
                </p>
                <p className="text-[11px] font-semibold text-[#8d7443]">
                  {focusedProfile.gym_name || 'Gimnasio por confirmar'} · {postsCountByProfile[focusedProfile.id] || 0} conv. · {requestsCountByProfile[focusedProfile.id] || 0} entr.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFocusedProfile(null)}
              className="rounded-full border border-[#d6c7aa] bg-white px-2.5 py-1 text-[10px] font-bold"
            >
              Cerrar
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onSelectProfile(focusedProfile)}
              className="rounded-full bg-[#161513] px-3.5 py-1.5 text-xs font-extrabold uppercase text-[#f7f2e7]"
            >
              Ver carta
            </button>
            <button
              type="button"
              onClick={() => onInviteProfile(focusedProfile)}
              className="rounded-full border border-[#c6a769] bg-[#f7f2e7] px-3.5 py-1.5 text-xs font-extrabold uppercase text-[#161513]"
            >
              Invitar a entrenar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function AvatarBadge({ profile, size = 'md' }) {
  const initials = (profile.full_name || 'CC')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const dims = size === 'sm' ? 'h-12 w-12 text-sm' : 'h-16 w-16 text-lg';

  if (profile.photo_url) {
    return (
      <img
        src={profile.photo_url}
        alt={profile.full_name}
        className={`${dims} shrink-0 rounded-full border-2 border-[#c6a769] object-cover object-top grayscale contrast-125`}
      />
    );
  }
  return (
    <div
      className={`${dims} flex shrink-0 items-center justify-center rounded-full border-2 border-[#c6a769] bg-[#161513] font-black text-[#f7f3ea]`}
    >
      {initials}
    </div>
  );
}

function CombatPosterCard({
  profile,
  requestsCount = 0,
  postsCount = 0,
  canManage = false,
  isMine = false,
  onSparrow,
  onShare,
  onEdit,
  onDelete,
  copiedId,
}) {
  const levelCode = getLevelNumber(profile.skill_level);
  const levelLabel = getMedalLabel(profile.skill_level);
  const codeTag = `COMBAT-${String(profile.id || '0000').slice(0, 4).toUpperCase()}`;
  const isApproved = profile.approval_status === 'approved';
  const isRejected = profile.approval_status === 'rejected';
  const cleanBio =
    profile.bio && profile.bio !== PENDING_BIO_DEFAULT ? profile.bio : '';
  const recordText = (profile.fight_record || DEFAULT_RECORD).trim();
  const profileDisciplines = getProfileDisciplines(profile);
  const locationLabel = profile.borough || profile.city_zone || 'CDMX';

  return (
    <article className="mx-auto w-full max-w-md rounded-3xl border border-[#dfd2b8] bg-[#f7f2e7] p-4 text-[#161513] shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#161513] text-xs font-black text-[#f7f2e7]">
            {(profile.full_name || 'C')[0].toUpperCase()}
          </span>
          <span className="truncate rounded-full bg-[#161513] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#f7f2e7]">
            {levelLabel}
          </span>
        </div>
        {isMine && (
          <span className="shrink-0 rounded-full border border-[#161513]/20 bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase">
            Tú
          </span>
        )}
      </div>

      <div className="relative mt-3 aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#d6c7aa] bg-[#1e1d1a]">
        {profile.photo_url ? (
          <img
            src={profile.photo_url}
            alt={profile.full_name}
            className="h-full w-full object-cover object-top grayscale contrast-125"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#181715]">
            <span className="text-6xl font-black text-[#f7f2e7]/20">
              {(profile.full_name || 'CC').slice(0, 2).toUpperCase()}
            </span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white">
          <div>
            <p className="text-3xl font-black leading-none">{postsCount}</p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">
              Convocatorias
            </p>
          </div>
          <span className="rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
            LVL {levelCode}
          </span>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-4 rounded-2xl bg-[#161513] py-3 text-center text-[#f7f2e7]">
        <div className="border-r border-white/15 px-1.5">
          <p className="truncate text-xs font-black text-[#f3d18a]">{recordText}</p>
          <p className="text-[9px] font-bold uppercase tracking-wider text-white/75">Récord</p>
        </div>
        <div className="border-r border-white/15 px-1.5">
          <p className="text-sm font-black text-[#f3d18a]">{requestsCount}</p>
          <p className="text-[9px] font-bold uppercase tracking-wider text-white/75">Entrenos</p>
        </div>
        <div className="border-r border-white/15 px-1.5">
          <p className="truncate text-xs font-black text-[#f3d18a]">{profile.weight_class || '—'}</p>
          <p className="text-[9px] font-bold uppercase tracking-wider text-white/75">Peso</p>
        </div>
        <div className="px-1.5">
          <p className="truncate text-xs font-black text-[#f3d18a]">{locationLabel}</p>
          <p className="text-[9px] font-bold uppercase tracking-wider text-white/75">Alcaldía</p>
        </div>
      </div>

      <div className="mt-3.5 text-center">
        <h3 className="text-xl font-black tracking-tight text-[#161513]">{profile.full_name}</h3>
        {profile.nickname && (
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#8d7443]">“{profile.nickname}”</p>
        )}
        <p className="mt-0.5 text-xs text-[#6f6758]">
          {codeTag} · {profileDisciplines.join(' · ') || profile.primary_discipline}
          {profile.height_cm ? ` · ${profile.height_cm} cm` : ''}
        </p>

        {(profile.gym_name || profile.schedule_note) && (
          <div className="mt-2 rounded-xl border border-[#e3d7be] bg-[#fbf8f1] px-3 py-2 text-xs text-[#3a352c]">
            {profile.gym_name && <p className="font-bold">Gimnasio: {profile.gym_name}</p>}
            {profile.schedule_note && <p className="text-[#6f6758]">Horarios: {profile.schedule_note}</p>}
          </div>
        )}

        {!isApproved && (
          <p
            className={`mt-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
              isRejected
                ? 'border-rose-700/30 bg-rose-50 text-rose-800'
                : 'border-[#e3d7be] bg-[#fbf8f1] text-[#6f6758]'
            }`}
          >
            {isRejected ? 'Perfil rechazado por administrador.' : PENDING_BIO_DEFAULT}
          </p>
        )}

        {cleanBio && (
          <p className="mt-2 rounded-xl border border-[#e3d7be] bg-[#fbf8f1] px-3 py-2 text-xs leading-relaxed text-[#3a352c]">
            {cleanBio}
          </p>
        )}
      </div>

      <div className="mt-3.5 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          {isMine ? (
            <div className="flex items-center justify-center rounded-full border border-[#d6c7aa] bg-[#ece3d1] px-3 py-2.5 text-[11px] font-extrabold uppercase text-[#6f6758]">
              Tu carta
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSparrow(profile)}
              className="rounded-full bg-[#161513] px-3 py-2.5 text-xs font-black uppercase text-[#f7f2e7]"
            >
              Entrenar juntos
            </button>
          )}
          <button
            type="button"
            onClick={() => onShare(profile)}
            className="rounded-full border border-[#161513]/25 bg-white px-3 py-2.5 text-xs font-extrabold uppercase text-[#161513]"
          >
            {copiedId === profile.id ? 'Copiada' : 'Compartir'}
          </button>
        </div>

        {canManage && (onEdit || onDelete) && (
          <div className="grid grid-cols-2 gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(profile)}
                className="rounded-full border border-[#161513]/20 bg-[#efe7d6] px-3 py-2 text-xs font-bold text-[#161513]"
              >
                Editar
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(profile)}
                className="rounded-full border border-rose-700/30 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
              >
                Borrar
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function CommunityRowCard({ profile, requestsCount = 0, postsCount = 0, isMine = false, onOpen }) {
  const levelLabel = getMedalLabel(profile.skill_level);
  const isFeatured = levelLabel === 'Profesional';
  const recordText = (profile.fight_record || DEFAULT_RECORD).trim();
  const profileDisciplines = getProfileDisciplines(profile);
  const locationLabel = profile.borough || profile.city_zone || 'CDMX';

  return (
    <button
      type="button"
      onClick={() => onOpen(profile)}
      className={`w-full rounded-2xl border p-3.5 text-left transition active:scale-[0.99] ${
        isFeatured
          ? 'border-[#5a9d96] bg-gradient-to-r from-[#1a2426] via-[#203638] to-[#2a2736] text-[#f7f2e7]'
          : 'border-[#e0d4bc] bg-[#fbf8f1] text-[#161513]'
      }`}
    >
      <div className="flex items-center gap-3">
        <AvatarBadge profile={profile} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-black">
              {profile.full_name}
              {profile.nickname ? ` “${profile.nickname}”` : ''}
            </p>
            {isMine && (
              <span className="shrink-0 rounded-full bg-[#161513] px-2 py-0.5 text-[9px] font-bold uppercase text-[#f3d18a]">
                Tú
              </span>
            )}
          </div>
          <p className={`truncate text-xs ${isFeatured ? 'text-white/75' : 'text-[#6f6758]'}`}>
            {profileDisciplines.join(' · ') || profile.primary_discipline} · {recordText}
            {profile.weight_class ? ` · ${profile.weight_class}` : ''} · {profile.gym_name || locationLabel}
          </p>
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
  const [activeTab, setActiveTab] = useState('Inicio');
  const [sessionUser, setSessionUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [authError, setAuthError] = useState('');

  const [uiCopy, setUiCopy] = useState(loadSavedCopy);
  const [copySavedNotice, setCopySavedNotice] = useState('');
  const [legalModal, setLegalModal] = useState('');
  const [cookiePrefs, setCookiePrefs] = useState(loadCookiePrefs);

  const [adminEmails, setAdminEmails] = useState([ADMIN_EMAIL.toLowerCase()]);

  const [profiles, setProfiles] = useState([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [profilesError, setProfilesError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [selectedProfile, setSelectedProfile] = useState(null);

  const [posts, setPosts] = useState([]);
  const [reactions, setReactions] = useState([]);
  const [postFilterType, setPostFilterType] = useState('Todas');
  const [postAuthor, setPostAuthor] = useState('');
  const [postClub, setPostClub] = useState('');
  const [postDate, setPostDate] = useState('');
  const [postLevelTag, setPostLevelTag] = useState('Todos los niveles');
  const [postDiscipline, setPostDiscipline] = useState(DISCIPLINES[0]);
  const [postType, setPostType] = useState(ACTIVITY_TYPES[0]);
  const [postZone, setPostZone] = useState('Cuauhtémoc');
  const [postContent, setPostContent] = useState('');
  const [posting, setPosting] = useState(false);
  const [postFeedback, setPostFeedback] = useState('');
  const [editingPostId, setEditingPostId] = useState('');
  const [editingPostContent, setEditingPostContent] = useState('');
  const [editingPostClub, setEditingPostClub] = useState('');
  const [editingPostDate, setEditingPostDate] = useState('');

  const [requests, setRequests] = useState([]);
  const [inboxMode, setInboxMode] = useState('received');
  const [statusFilter, setStatusFilter] = useState('Todas');
  const [acceptingRequestId, setAcceptingRequestId] = useState('');
  const [acceptDate, setAcceptDate] = useState('');
  const [acceptTime, setAcceptTime] = useState('12:00');
  const [acceptPlace, setAcceptPlace] = useState('');

  const [adminFilter, setAdminFilter] = useState('all');
  const [adminSearch, setAdminSearch] = useState('');
  const [adminNotice, setAdminNotice] = useState('');
  const [busyActionId, setBusyActionId] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDiscipline, setSelectedDiscipline] = useState('Todas');
  const [selectedRole, setSelectedRole] = useState('Todos');
  const [selectedBorough, setSelectedBorough] = useState('Todas');
  const [mapDiscipline, setMapDiscipline] = useState('Todas');
  const [mapRole, setMapRole] = useState('Todos');

  const [editingId, setEditingId] = useState('');
  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState('');
  const [fightRecord, setFightRecord] = useState(DEFAULT_RECORD);
  const [role, setRole] = useState(ROLES[0]);
  const [skillLevel, setSkillLevel] = useState(SKILL_LEVELS[0]);
  const [primaryDiscipline, setPrimaryDiscipline] = useState(DISCIPLINES[0]);
  const [selectedDisciplines, setSelectedDisciplines] = useState([DISCIPLINES[0]]);
  const [weightClass, setWeightClass] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [gymName, setGymName] = useState('');
  const [scheduleNote, setScheduleNote] = useState('');
  const [borough, setBorough] = useState('Cuauhtémoc');
  const [cityZone, setCityZone] = useState('Cuauhtémoc · CDMX');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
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

  const isAdmin =
    Boolean(sessionUser?.email) &&
    adminEmails.includes(sessionUser.email.toLowerCase());

  const tabs = useMemo(() => {
    if (!isAdmin) return BASE_TABS;
    return [...BASE_TABS, { id: 'Admin', label: 'Admin', icon: '⚙' }];
  }, [isAdmin]);

  const myProfile = useMemo(
    () => (sessionUser ? profiles.find((p) => p.user_id === sessionUser.id) || null : null),
    [profiles, sessionUser]
  );

  const senderDisplayName = useMemo(() => {
    if (!sessionUser) return '';
    return (myProfile?.full_name || sessionUser.email || 'Socio CombatCV').trim();
  }, [sessionUser, myProfile]);

  const availableTargets = useMemo(
    () => profiles.filter((p) => p.approval_status === 'approved' && p.id !== myProfile?.id),
    [profiles, myProfile]
  );

  const adminAnalytics = useMemo(() => {
    const totalProfiles = profiles.length;
    const approvedProfiles = profiles.filter((p) => p.approval_status === 'approved').length;
    const withPhotoCount = profiles.filter((p) => Boolean(p.photo_url?.trim())).length;
    const photoAdoptionPct = totalProfiles ? Math.round((withPhotoCount / totalProfiles) * 100) : 0;
    const totalPosts = posts.length;
    const totalReactions = posts.reduce(
      (acc, post) => acc + (post.going_count || 0) + (post.interested_count || 0) + (post.kudos_count || 0),
      0
    );
    const totalRequests = requests.length;
    const acceptedRequests = requests.filter((r) => r.status === 'Aceptada').length;
    return {
      totalProfiles,
      approvedProfiles,
      photoAdoptionPct,
      withPhotoCount,
      totalPosts,
      totalReactions,
      totalRequests,
      acceptedRequests,
    };
  }, [profiles, posts, requests]);

  function saveCookiePrefs(nextPrefs) {
    const normalized = {
      essential: true,
      functional: Boolean(nextPrefs.functional),
      analytics: Boolean(nextPrefs.analytics),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setCookiePrefs(normalized);
    try {
      localStorage.setItem(COOKIE_PREFS_KEY, JSON.stringify(normalized));
    } catch {
      // ignore
    }
    setLegalModal('');
  }

  function toggleDiscipline(discipline) {
    setSelectedDisciplines((prev) => {
      const exists = prev.includes(discipline);
      const next = exists ? prev.filter((item) => item !== discipline) : [...prev, discipline];
      const safeNext = next.length > 0 ? next : [DISCIPLINES[0]];
      setPrimaryDiscipline(safeNext[0]);
      return safeNext;
    });
  }

  function canManagePost(post) {
    if (!sessionUser) return false;
    if (isAdmin) return true;
    return Boolean(myProfile && post.profile_id === myProfile.id);
  }

  async function handleGrantAdminForProfile(profile) {
    setAdminNotice('');
    if (!isAdmin) return;
    let clean = (profile.email || '').trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      const typed = window.prompt(`Correo para hacer admin a ${profile.full_name}:`);
      clean = (typed || '').trim().toLowerCase();
      if (!clean || !clean.includes('@')) return;
      await supabase.from('profiles').update({ email: clean }).eq('id', profile.id);
    }
    setBusyActionId(`grant-${profile.id}`);
    const { error } = await supabase.from('admin_users').upsert({ email: clean }, { onConflict: 'email' });
    setBusyActionId('');
    if (error) return setAdminNotice(`Error: ${error.message}`);
    setAdminNotice(`${profile.full_name} ahora es admin.`);
    await loadAll();
  }

  async function handleRevokeAdmin(emailInput) {
    const clean = (emailInput || '').trim().toLowerCase();
    if (!isAdmin || !clean || clean === ADMIN_EMAIL.toLowerCase()) return;
    setBusyActionId(`revoke-${clean}`);
    await supabase.from('admin_users').delete().eq('email', clean);
    setBusyActionId('');
    await loadAll();
  }

  async function handleSaveUiCopy(e) {
    e.preventDefault();
    setCopySavedNotice('Guardando...');
    const { error } = await supabase.from('app_settings').upsert(
      { key: 'ui_copy', value: uiCopy, updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    );
    if (error) return setCopySavedNotice(`Error: ${error.message}`);
    try {
      localStorage.setItem(COPY_STORAGE_KEY, JSON.stringify(uiCopy));
    } catch {
      // ignore
    }
    setCopySavedNotice('Guardado para todos.');
    setTimeout(() => setCopySavedNotice(''), 2500);
  }

  async function handleResetUiCopy() {
    setUiCopy(DEFAULT_UI_COPY);
    await supabase.from('app_settings').upsert(
      { key: 'ui_copy', value: DEFAULT_UI_COPY, updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    );
    setCopySavedNotice('Restaurado.');
    setTimeout(() => setCopySavedNotice(''), 2500);
  }

  async function loadAll() {
    setLoadingProfiles(true);
    setProfilesError('');
    const [pRes, postRes, reqRes, settingsRes, adminsRes, reactRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, user_id, email, full_name, nickname, fight_record, role, skill_level, primary_discipline, disciplines, weight_class, height_cm, gym_name, schedule_note, borough, map_lat, map_lng, city_zone, photo_url, bio, approval_status')
        .order('created_at', { ascending: false }),
      supabase
        .from('activity_posts')
        .select('id, author_name, author_role, profile_id, discipline, activity_type, zone_note, content, kudos_count, club_name, event_date, level_tag, interested_count, going_count, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('sparring_requests')
        .select('id, requester_user_id, requester_name, target_profile_id, target_name, discipline, zone_note, message, status, agreed_time, agreed_date, agreed_place')
        .order('created_at', { ascending: false }),
      supabase.from('app_settings').select('value').eq('key', 'ui_copy').maybeSingle(),
      supabase.from('admin_users').select('email'),
      supabase.from('activity_reactions').select('id, post_id, user_id, reaction_type'),
    ]);

    if (!adminsRes.error) {
      const list = (adminsRes.data || []).map((r) => String(r.email || '').toLowerCase());
      setAdminEmails(Array.from(new Set([ADMIN_EMAIL.toLowerCase(), ...list.filter(Boolean)])));
    }
    if (!reactRes.error) setReactions(reactRes.data || []);
    if (!settingsRes.error && settingsRes.data?.value) {
      setUiCopy({ ...DEFAULT_UI_COPY, ...settingsRes.data.value });
    }
    if (pRes.error) {
      setProfilesError(pRes.error.message);
    } else {
      const list = pRes.data || [];
      setProfiles(list);
      const cardId = new URLSearchParams(window.location.search).get('card');
      if (cardId) {
        const match = list.find((p) => String(p.id) === cardId);
        if (match) {
          setSelectedProfile(match);
          setActiveTab('Comunidad');
        }
      }
    }
    if (!postRes.error) setPosts(postRes.data || []);
    if (!reqRes.error) setRequests(reqRes.data || []);
    setLoadingProfiles(false);
  }

  useEffect(() => {
    const forcePaint = () => {
      document.documentElement.style.backgroundColor = '#f4efe4';
      document.body.style.backgroundColor = '#f4efe4';
      setPaintTick((n) => n + 1);
    };
    const t1 = setTimeout(forcePaint, 150);
    const t2 = setTimeout(forcePaint, 700);
    window.addEventListener('pageshow', forcePaint);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('pageshow', forcePaint);
    };
  }, []);

  useEffect(() => {
    if (availableTargets.length === 0) {
      setTargetProfileId('');
      return;
    }
    if (!availableTargets.some((p) => p.id === targetProfileId)) {
      setTargetProfileId(availableTargets[0].id);
    }
  }, [availableTargets, targetProfileId]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessionUser(data.session?.user || null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionUser(session?.user || null);
    });
    loadAll();
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview('');
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  const visibleCommunityProfiles = useMemo(() => {
    if (isAdmin) return profiles;
    return profiles.filter(
      (p) => p.approval_status === 'approved' || (sessionUser && p.user_id === sessionUser.id)
    );
  }, [profiles, isAdmin, sessionUser]);

  const filteredPosts = useMemo(() => {
    if (postFilterType === 'Todas') return posts;
    return posts.filter((p) => p.activity_type === postFilterType);
  }, [posts, postFilterType]);

  const noPhotoCount = useMemo(
    () => profiles.filter((p) => !(p.photo_url || '').trim()).length,
    [profiles]
  );

  const adminFilteredProfiles = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return profiles.filter((p) => {
      const status = p.approval_status || 'pending';
      const okFilter =
        adminFilter === 'all' ||
        (adminFilter === 'no_photo' ? !(p.photo_url || '').trim() : status === adminFilter);
      const discText = getProfileDisciplines(p).join(' ');
      const text = `${p.full_name || ''} ${p.nickname || ''} ${p.email || ''} ${p.gym_name || ''} ${p.borough || ''} ${discText}`.toLowerCase();
      return okFilter && (!q || text.includes(q));
    });
  }, [profiles, adminFilter, adminSearch]);

  const pendingCount = useMemo(
    () => profiles.filter((p) => (p.approval_status || 'pending') === 'pending').length,
    [profiles]
  );

  const requestsCountByProfile = useMemo(() => {
    const map = {};
    for (const req of requests) {
      if (req.target_profile_id) map[req.target_profile_id] = (map[req.target_profile_id] || 0) + 1;
    }
    return map;
  }, [requests]);

  const postsCountByProfile = useMemo(() => {
    const map = {};
    for (const post of posts) {
      if (post.profile_id) map[post.profile_id] = (map[post.profile_id] || 0) + 1;
    }
    return map;
  }, [posts]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleCommunityProfiles.filter((p) => {
      const profileDisciplines = getProfileDisciplines(p);
      const okDisc = selectedDiscipline === 'Todas' || profileDisciplines.includes(selectedDiscipline);
      const okRole = selectedRole === 'Todos' || (p.role || 'Atleta') === selectedRole;
      const okBorough = selectedBorough === 'Todas' || (p.borough || 'CDMX') === selectedBorough;
      const text = `${p.full_name || ''} ${p.nickname || ''} ${p.fight_record || ''} ${p.gym_name || ''} ${p.borough || ''} ${p.city_zone || ''} ${p.bio || ''} ${profileDisciplines.join(' ')}`.toLowerCase();
      return okDisc && okRole && okBorough && (!q || text.includes(q));
    });
  }, [visibleCommunityProfiles, searchQuery, selectedDiscipline, selectedRole, selectedBorough]);

  const mapProfiles = useMemo(() => {
    const approvedOrMine = visibleCommunityProfiles.filter(
      (p) => p.approval_status === 'approved' || (sessionUser && p.user_id === sessionUser.id)
    );
    return approvedOrMine.filter((p) => {
      const discs = getProfileDisciplines(p);
      const okDisc = mapDiscipline === 'Todas' || discs.includes(mapDiscipline);
      const okRole = mapRole === 'Todos' || (p.role || 'Atleta') === mapRole;
      return okDisc && okRole;
    });
  }, [visibleCommunityProfiles, sessionUser, mapDiscipline, mapRole]);

  const receivedRequests = useMemo(() => {
    if (!sessionUser) return [];
    if (isAdmin && !myProfile) return requests;
    return requests.filter((r) => myProfile && r.target_profile_id === myProfile.id);
  }, [requests, sessionUser, myProfile, isAdmin]);

  const pendingReceivedCount = useMemo(
    () => receivedRequests.filter((r) => (r.status || 'Pendiente') === 'Pendiente').length,
    [receivedRequests]
  );

  const sentRequests = useMemo(() => {
    if (!sessionUser) return [];
    return requests.filter((r) => r.requester_user_id === sessionUser.id);
  }, [requests, sessionUser]);

  const filteredRequests = useMemo(() => {
    const base = inboxMode === 'received' ? receivedRequests : sentRequests;
    if (statusFilter === 'Todas') return base;
    return base.filter((r) => (r.status || 'Pendiente') === statusFilter);
  }, [inboxMode, receivedRequests, sentRequests, statusFilter]);

  function canManageProfile(profile) {
    if (!sessionUser) return false;
    return isAdmin || profile.user_id === sessionUser.id;
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    if (!authEmail.trim() || authPassword.length < 6) {
      return setAuthError('Usa un correo válido y contraseña de al menos 6 caracteres.');
    }
    setAuthBusy(true);
    if (authMode === 'register') {
      const cleanEmail = authEmail.trim().toLowerCase();
      const isAdminEmail = cleanEmail === ADMIN_EMAIL.toLowerCase();
      const coords = BOROUGH_COORDS['Cuauhtémoc'];
      const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password: authPassword });
      setAuthBusy(false);
      if (error) return setAuthError(error.message);
      if (data?.user) {
        const { error: insertErr } = await supabase.from('profiles').insert([
          {
            user_id: data.user.id,
            email: cleanEmail,
            full_name: isAdminEmail ? 'Administrador General' : cleanEmail.split('@')[0],
            fight_record: DEFAULT_RECORD,
            role: isAdminEmail ? 'Coach' : 'Atleta',
            skill_level: isAdminEmail ? 'Profesional' : 'Principiante',
            primary_discipline: DISCIPLINES[0],
            disciplines: [DISCIPLINES[0]],
            borough: 'Cuauhtémoc',
            map_lat: coords.lat,
            map_lng: coords.lng,
            city_zone: 'Cuauhtémoc · CDMX',
            bio: isAdminEmail ? 'Administración general de CombatCV.' : PENDING_BIO_DEFAULT,
            approval_status: isAdminEmail ? 'approved' : 'pending',
          },
        ]);
        if (insertErr) return setAuthError(insertErr.message);
        await loadAll();
      }
      setAuthMessage(isAdminEmail ? 'Cuenta de admin creada.' : uiCopy.pendingBannerText);
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: authEmail.trim(),
        password: authPassword,
      });
      setAuthBusy(false);
      if (error) return setAuthError(error.message);
      if (data?.user?.email) {
        await supabase.from('profiles').update({ email: data.user.email.toLowerCase() }).eq('user_id', data.user.id);
      }
      setAuthMessage('Sesión iniciada.');
      await loadAll();
    }
  }

  async function handleSignOut() {
    setEditingId('');
    setAcceptingRequestId('');
    setEditingPostId('');
    if (activeTab === 'Admin') setActiveTab('Inicio');
    await supabase.auth.signOut();
  }

  function resetProfileForm() {
    setEditingId('');
    setFullName('');
    setNickname('');
    setFightRecord(DEFAULT_RECORD);
    setRole(ROLES[0]);
    setSkillLevel(SKILL_LEVELS[0]);
    setPrimaryDiscipline(DISCIPLINES[0]);
    setSelectedDisciplines([DISCIPLINES[0]]);
    setWeightClass('');
    setHeightCm('');
    setGymName('');
    setScheduleNote('');
    setBorough('Cuauhtémoc');
    setCityZone('Cuauhtémoc · CDMX');
    setPhotoUrl('');
    setPhotoFile(null);
    setBio('');
  }

  function handleStartEdit(profile) {
    if (!canManageProfile(profile)) return;
    const initialDiscs = getProfileDisciplines(profile);
    const initialBorough = profile.borough && BOROUGH_COORDS[profile.borough] ? profile.borough : 'Cuauhtémoc';
    setSelectedProfile(null);
    setEditingId(profile.id);
    setFullName(profile.full_name || '');
    setNickname(profile.nickname || '');
    setFightRecord(profile.fight_record || DEFAULT_RECORD);
    setRole(profile.role || ROLES[0]);
    setSkillLevel(getMedalLabel(profile.skill_level));
    setPrimaryDiscipline(initialDiscs[0] || DISCIPLINES[0]);
    setSelectedDisciplines(initialDiscs.length > 0 ? initialDiscs : [DISCIPLINES[0]]);
    setWeightClass(profile.weight_class || '');
    setHeightCm(profile.height_cm || '');
    setGymName(profile.gym_name || '');
    setScheduleNote(profile.schedule_note || '');
    setBorough(initialBorough);
    setCityZone(profile.city_zone || `${initialBorough} · CDMX`);
    setPhotoUrl(profile.photo_url || '');
    setPhotoFile(null);
    setBio(profile.bio === PENDING_BIO_DEFAULT ? '' : profile.bio || '');
    setSaveError('');
    setSaveMessage('');
    setActiveTab('Mi carta');
  }

  async function handleDeleteProfile(profile) {
    if (!canManageProfile(profile)) return;
    if (!window.confirm(`¿Borrar la carta de ${profile.full_name}?`)) return;
    setBusyActionId(profile.id);
    const { error } = await supabase.from('profiles').delete().eq('id', profile.id);
    setBusyActionId('');
    if (error) return setAdminNotice(error.message);
    if (selectedProfile?.id === profile.id) closeModal();
    if (editingId === profile.id) resetProfileForm();
    await loadAll();
  }

  async function handleSetApproval(profileId, nextStatus) {
    if (!isAdmin) return;
    const target = profiles.find((p) => p.id === profileId);
    if (nextStatus === 'rejected') {
      if (!window.confirm(`¿Rechazar y eliminar a ${target?.full_name || 'este socio'}?`)) return;
      setBusyActionId(profileId);
      await supabase.from('profiles').delete().eq('id', profileId);
      setBusyActionId('');
      await loadAll();
      return;
    }
    const updates = { approval_status: nextStatus };
    if (nextStatus === 'approved' && target?.bio === PENDING_BIO_DEFAULT) {
      updates.bio = 'Disponible para entrenar juntos en CDMX.';
    }
    setBusyActionId(profileId);
    await supabase.from('profiles').update(updates).eq('id', profileId);
    setBusyActionId('');
    await loadAll();
  }

  async function uploadSelectedPhoto() {
    if (!photoFile) return photoUrl.trim();
    if (!photoFile.type.startsWith('image/')) throw new Error('Selecciona una imagen válida.');
    if (photoFile.size > 5 * 1024 * 1024) throw new Error('La foto debe pesar máximo 5 MB.');
    setUploadingPhoto(true);
    const ext = (photoFile.name.split('.').pop() || 'jpg').toLowerCase();
    const path = `cards/${sessionUser.id}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('profile-photos').upload(path, photoFile);
    setUploadingPhoto(false);
    if (error) throw new Error(error.message);
    return supabase.storage.from('profile-photos').getPublicUrl(path).data?.publicUrl || '';
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSaveError('');
    setSaveMessage('');
    if (!sessionUser) return setSaveError('Primero inicia sesión.');
    if (!editingId && myProfile && !isAdmin) return setSaveError('Ya tienes una carta creada.');
    if (!fullName.trim()) return setSaveError('Escribe tu nombre completo.');

    setSaving(true);
    let finalPhotoUrl = photoUrl.trim();
    try {
      finalPhotoUrl = await uploadSelectedPhoto();
    } catch (err) {
      setSaving(false);
      return setSaveError(err.message);
    }

    const safeDisciplines = selectedDisciplines.length > 0 ? selectedDisciplines : [primaryDiscipline];
    const cleanBorough = BOROUGH_COORDS[borough] ? borough : 'Cuauhtémoc';
    const coords = BOROUGH_COORDS[cleanBorough];

    const payload = {
      full_name: fullName.trim(),
      nickname: nickname.trim(),
      fight_record: (fightRecord || DEFAULT_RECORD).trim() || DEFAULT_RECORD,
      role,
      skill_level: getMedalLabel(skillLevel),
      primary_discipline: safeDisciplines[0],
      disciplines: safeDisciplines,
      weight_class: weightClass.trim(),
      height_cm: heightCm.trim(),
      gym_name: gymName.trim(),
      schedule_note: scheduleNote.trim(),
      borough: cleanBorough,
      map_lat: coords.lat,
      map_lng: coords.lng,
      city_zone: `${cleanBorough} · CDMX`,
      photo_url: finalPhotoUrl,
      bio: bio.trim(),
    };

    const query = editingId
      ? supabase.from('profiles').update(payload).eq('id', editingId)
      : supabase.from('profiles').insert([
          {
            ...payload,
            user_id: sessionUser.id,
            email: sessionUser.email?.toLowerCase() || '',
            approval_status: isAdmin ? 'approved' : 'pending',
          },
        ]);

    const { error } = await query;
    setSaving(false);
    if (error) return setSaveError(error.message);

    resetProfileForm();
    setSaveMessage('Carta guardada.');
    await loadAll();
    setActiveTab('Comunidad');
  }

  async function handleCreatePost(e) {
    e.preventDefault();
    const author = (postAuthor.trim() || myProfile?.full_name || sessionUser?.email || '').trim();
    if (!author || !postContent.trim()) return setPostFeedback('Completa autor y detalles.');
    setPosting(true);
    const { error } = await supabase.from('activity_posts').insert([
      {
        author_name: author,
        author_role: myProfile?.role || (isAdmin ? 'Admin' : 'Atleta'),
        profile_id: myProfile?.id || null,
        club_name: (postClub.trim() || myProfile?.gym_name || author).trim(),
        event_date: postDate.trim(),
        level_tag: postLevelTag,
        discipline: postDiscipline,
        activity_type: postType,
        zone_note: (postZone.trim() || myProfile?.borough || 'Cuauhtémoc').trim(),
        content: postContent.trim(),
      },
    ]);
    setPosting(false);
    if (error) return setPostFeedback(error.message);
    setPostClub('');
    setPostDate('');
    setPostContent('');
    setPostFeedback('Convocatoria publicada.');
    await loadAll();
  }

  async function handleReactPost(post, reactionType) {
    if (!sessionUser) return setPostFeedback('Inicia sesión para reaccionar.');
    const existing = reactions.find((r) => r.post_id === post.id && r.user_id === sessionUser.id);
    setBusyActionId(`react-${post.id}`);
    if (existing && existing.reaction_type === reactionType) {
      await supabase.from('activity_reactions').delete().eq('id', existing.id);
    } else if (existing) {
      await supabase.from('activity_reactions').update({ reaction_type: reactionType }).eq('id', existing.id);
    } else {
      await supabase.from('activity_reactions').insert([
        { post_id: post.id, user_id: sessionUser.id, reaction_type: reactionType },
      ]);
    }
    const { data: postReactions } = await supabase
      .from('activity_reactions')
      .select('reaction_type')
      .eq('post_id', post.id);
    const counts = {
      going_count: (postReactions || []).filter((r) => r.reaction_type === 'going').length,
      interested_count: (postReactions || []).filter((r) => r.reaction_type === 'interested').length,
      kudos_count: (postReactions || []).filter((r) => r.reaction_type === 'kudos').length,
    };
    await supabase.from('activity_posts').update(counts).eq('id', post.id);
    setBusyActionId('');
    await loadAll();
  }

  function handleInviteFromPost(post) {
    const hostProfile =
      (post.profile_id && profiles.find((p) => p.id === post.profile_id)) ||
      profiles.find(
        (p) =>
          p.approval_status === 'approved' &&
          p.full_name?.toLowerCase() === (post.club_name || post.author_name || '').toLowerCase()
      );
    if (hostProfile) setTargetProfileId(hostProfile.id);
    setRequestDiscipline(post.discipline || DISCIPLINES[0]);
    setZoneNote(post.club_name || post.zone_note || '');
    setRequestMessage(`Técnica suave, 3 rounds (${post.activity_type}).`);
    setActiveTab('Encuentros');
  }

  async function handleSendRequest(e) {
    e.preventDefault();
    setRequestError('');
    setRequestFeedback('');
    if (!sessionUser) return setRequestError('Inicia sesión en Mi carta.');
    const target = availableTargets.find((p) => p.id === targetProfileId);
    if (!target) return setRequestError('Selecciona otro club o perfil.');
    if (!requestDate.trim() || !requestTime.trim() || !zoneNote.trim() || !requestMessage.trim()) {
      return setRequestError('Completa fecha, hora, lugar y descripción.');
    }
    setSendingRequest(true);
    const { error } = await supabase.from('sparring_requests').insert([
      {
        requester_user_id: sessionUser.id,
        requester_name: senderDisplayName,
        target_profile_id: target.id,
        target_name: target.full_name,
        discipline: requestDiscipline,
        agreed_date: requestDate.trim(),
        agreed_time: requestTime.trim(),
        agreed_place: zoneNote.trim(),
        zone_note: zoneNote.trim(),
        message: requestMessage.trim(),
        status: 'Pendiente',
      },
    ]);
    setSendingRequest(false);
    if (error) return setRequestError(error.message);
    setRequestDate('');
    setRequestMessage('');
    setInboxMode('sent');
    setRequestFeedback('Invitación enviada.');
    await loadAll();
  }

  function openAcceptForm(req) {
    setAcceptingRequestId(req.id);
    setAcceptDate(req.agreed_date || '');
    setAcceptTime(req.agreed_time || '12:00');
    setAcceptPlace(req.agreed_place || req.zone_note || myProfile?.gym_name || '');
  }

  async function handleConfirmAccept(requestId) {
    if (!acceptDate.trim() || !acceptTime.trim() || !acceptPlace.trim()) return;
    setBusyActionId(requestId);
    await supabase
      .from('sparring_requests')
      .update({
        status: 'Aceptada',
        agreed_date: acceptDate.trim(),
        agreed_time: acceptTime.trim(),
        agreed_place: acceptPlace.trim(),
        zone_note: acceptPlace.trim(),
      })
      .eq('id', requestId);
    setBusyActionId('');
    setAcceptingRequestId('');
    await loadAll();
  }

  async function handleDeclineRequest(requestId) {
    setBusyActionId(requestId);
    await supabase.from('sparring_requests').update({ status: 'Declinada' }).eq('id', requestId);
    setBusyActionId('');
    await loadAll();
  }

  function startRequestForProfile(profile) {
    const discs = getProfileDisciplines(profile);
    setSelectedProfile(null);
    setTargetProfileId(profile.id);
    setRequestDiscipline(discs[0] || DISCIPLINES[0]);
    setZoneNote(profile.gym_name || profile.borough || '');
    setActiveTab('Encuentros');
  }

  async function handleShareCard(profile) {
    const url = getCardShareUrl(profile.id);
    try {
      if (navigator.share && profile.id !== 'preview') {
        await navigator.share({ title: `CombatCV · ${profile.full_name}`, url });
      } else {
        await navigator.clipboard.writeText(url);
      }
      setCopiedId(profile.id);
      setTimeout(() => setCopiedId(''), 2200);
    } catch {
      setCopiedId('');
    }
  }

  function closeModal() {
    setSelectedProfile(null);
    const params = new URLSearchParams(window.location.search);
    if (params.has('card')) {
      window.history.replaceState({}, '', `${window.location.pathname}`);
    }
  }

  const previewDisciplines = selectedDisciplines.length > 0 ? selectedDisciplines : [primaryDiscipline];
  const previewCoords = BOROUGH_COORDS[borough] || BOROUGH_COORDS['Cuauhtémoc'];
  const previewProfile = {
    id: editingId || 'preview',
    full_name: fullName.trim() || 'Tu nombre',
    nickname: nickname.trim(),
    fight_record: (fightRecord || DEFAULT_RECORD).trim() || DEFAULT_RECORD,
    role,
    skill_level: skillLevel,
    primary_discipline: previewDisciplines[0],
    disciplines: previewDisciplines,
    weight_class: weightClass.trim(),
    height_cm: heightCm.trim(),
    gym_name: gymName.trim(),
    schedule_note: scheduleNote.trim(),
    borough,
    map_lat: previewCoords.lat,
    map_lng: previewCoords.lng,
    city_zone: `${borough} · CDMX`,
    photo_url: photoPreview || photoUrl.trim(),
    bio: bio.trim() || 'Disponible para entrenar juntos en CDMX.',
    approval_status: isAdmin ? 'approved' : myProfile?.approval_status || 'pending',
  };

  function getTabBadge(tabId) {
    if (tabId === 'Encuentros' && pendingReceivedCount > 0) return pendingReceivedCount;
    if (tabId === 'Admin' && pendingCount > 0) return pendingCount;
    return 0;
  }

  return (
    <div data-paint={paintTick} className="min-h-screen bg-[#f4efe4] pb-28 text-[#161513] md:pb-12">
      <header className="sticky top-0 z-30 border-b border-[#e0d4bc] bg-[#fbf8f1]/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-2.5">
          <button type="button" onClick={() => setActiveTab('Inicio')} className="flex min-w-0 items-center gap-2 text-left">
            <img src="/logo.jpeg" alt="CombatCV" className="h-8 w-8 shrink-0 rounded-lg border border-[#d6c29a] object-cover" />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-black uppercase tracking-wider">CombatCV</h1>
              <p className="truncate text-[10px] font-bold text-[#6f6758]">CDMX · Open Mats</p>
            </div>
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            {tabs.map((tab) => {
              const badge = getTabBadge(tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider transition ${
                    activeTab === tab.id
                      ? 'bg-[#161513] text-[#f7f2e7]'
                      : 'text-[#6f6758] hover:bg-[#ebe2d0] hover:text-[#161513]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {badge > 0 && (
                    <span className="rounded-full bg-[#c6a769] px-1.5 py-0.5 text-[10px] font-black text-[#161513]">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <span className="shrink-0 rounded-full border border-[#d6c7aa] bg-[#f7f2e7] px-2.5 py-1 text-[11px] font-bold">
            {visibleCommunityProfiles.length}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-4">
        {activeTab === 'Inicio' && (
          <section className="rounded-3xl border border-[#e0d4bc] bg-[#fbf8f1] p-5 sm:p-7">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8d7443]">{uiCopy.heroEyebrow}</p>
            <h2 className="mt-1.5 text-2xl font-black tracking-tight sm:text-4xl">{uiCopy.heroTitle}</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#5c5447]">{uiCopy.heroSubtitle}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => setActiveTab('Tablero')} className="rounded-full bg-[#161513] px-4 py-2.5 text-xs font-extrabold uppercase text-[#f7f2e7]">Ver Open Mats</button>
              <button type="button" onClick={() => setActiveTab('Mapa')} className="rounded-full border border-[#c6a769] bg-[#f7f2e7] px-4 py-2.5 text-xs font-extrabold uppercase">Mapa CDMX</button>
              <button type="button" onClick={() => setActiveTab('Comunidad')} className="rounded-full border border-[#161513]/20 bg-white px-4 py-2.5 text-xs font-extrabold uppercase">Comunidad</button>
              <button type="button" onClick={() => setActiveTab('Mi carta')} className="rounded-full border border-[#c6a769] bg-[#f7f2e7] px-4 py-2.5 text-xs font-extrabold uppercase">{sessionUser ? 'Mi carta' : 'Entrar'}</button>
            </div>
          </section>
        )}

        {activeTab === 'Tablero' && (
          <div className="space-y-3.5">
            <div className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-black uppercase">Convocar Open Mat o Entrenar juntos</h2>
                <select value={postFilterType} onChange={(e) => setPostFilterType(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-2.5 py-1.5 text-xs font-bold">
                  <option value="Todas">Todas</option>
                  {ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <form onSubmit={handleCreatePost} className="mt-3 space-y-2.5">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input type="text" value={postClub || myProfile?.gym_name || myProfile?.full_name || ''} onChange={(e) => setPostClub(e.target.value)} placeholder="Club / gimnasio" className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                  <input type="text" value={postAuthor || myProfile?.full_name || ''} onChange={(e) => setPostAuthor(e.target.value)} placeholder="Coach o responsable" className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <select value={postType} onChange={(e) => setPostType(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm">
                    {ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <select value={postDiscipline} onChange={(e) => setPostDiscipline(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm">
                    {DISCIPLINES.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <select value={postZone} onChange={(e) => setPostZone(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm">
                    {CDMX_BOROUGHS.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
                  </select>
                </div>
                <textarea rows={3} value={postContent} onChange={(e) => setPostContent(e.target.value)} placeholder="Detalles del entreno..." className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                {postFeedback && <p className="text-xs font-bold text-[#8d7443]">{postFeedback}</p>}
                <button type="submit" disabled={posting} className="rounded-full bg-[#161513] px-4 py-2.5 text-xs font-extrabold uppercase text-[#f7f2e7]">Publicar convocatoria</button>
              </form>
            </div>
            {filteredPosts.map((post) => (
              <article key={post.id} className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-black">{post.club_name || post.author_name}</p>
                    <p className="text-xs text-[#6f6758]">{post.discipline} · {post.zone_note}</p>
                  </div>
                  <span className="rounded-full bg-[#161513] px-2.5 py-1 text-[10px] font-bold uppercase text-[#f3d18a]">{post.activity_type}</span>
                </div>
                <p className="mt-2 text-sm text-[#3a352c]">{post.content}</p>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-[#e0d4bc] pt-2.5">
                  <button type="button" onClick={() => handleReactPost(post, 'going')} className="rounded-full bg-[#161513] px-3 py-1 text-xs font-bold text-[#f7f2e7]">Voy · {post.going_count || 0}</button>
                  <button type="button" onClick={() => handleInviteFromPost(post)} className="rounded-full border border-[#c6a769] bg-white px-3 py-1 text-xs font-extrabold">Invitar club</button>
                </div>
              </article>
            ))}
          </div>
        )}

        {activeTab === 'Comunidad' && (
          <section className="space-y-3.5">
            <div className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
              <h2 className="text-lg font-black">Comunidad</h2>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Buscar..." className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                <select value={selectedBorough} onChange={(e) => setSelectedBorough(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm">
                  <option value="Todas">Todas las alcaldías</option>
                  {CDMX_BOROUGHS.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
                </select>
                <select value={selectedDiscipline} onChange={(e) => setSelectedDiscipline(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm">
                  <option value="Todas">Disciplinas</option>
                  {DISCIPLINES.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm">
                  <option value="Todos">Roles</option>
                  {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-2.5">
              {filteredProfiles.map((profile) => (
                <CommunityRowCard
                  key={profile.id}
                  profile={profile}
                  requestsCount={requestsCountByProfile[profile.id] || 0}
                  postsCount={postsCountByProfile[profile.id] || 0}
                  isMine={Boolean(sessionUser && profile.user_id === sessionUser.id)}
                  onOpen={(p) => setSelectedProfile(p)}
                />
              ))}
            </div>
          </section>
        )}

        {activeTab === 'Encuentros' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
              <h2 className="text-base font-black uppercase">Invitar a entrenar juntos</h2>
              {!sessionUser ? (
                <p className="mt-2 text-sm text-[#6f6758]">Inicia sesión en <strong>Mi carta</strong>.</p>
              ) : (
                <form onSubmit={handleSendRequest} className="mt-3 space-y-2.5">
                  <select value={targetProfileId} onChange={(e) => setTargetProfileId(e.target.value)} className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm">
                    {availableTargets.map((p) => (
                      <option key={p.id} value={p.id}>{p.full_name} ({p.borough || 'CDMX'})</option>
                    ))}
                  </select>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <select value={requestDiscipline} onChange={(e) => setRequestDiscipline(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm">
                      {DISCIPLINES.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <input type="date" value={requestDate} onChange={(e) => setRequestDate(e.target.value)} required className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                    <input type="time" value={requestTime} onChange={(e) => setRequestTime(e.target.value)} required className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                  </div>
                  <input type="text" value={zoneNote} onChange={(e) => setZoneNote(e.target.value)} placeholder="Lugar o gimnasio" required className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                  <textarea rows={2} value={requestMessage} onChange={(e) => setRequestMessage(e.target.value)} placeholder="Descripción" required className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                  {requestError && <p className="text-xs font-semibold text-rose-700">{requestError}</p>}
                  {requestFeedback && <p className="text-xs font-semibold text-emerald-700">{requestFeedback}</p>}
                  <button type="submit" disabled={sendingRequest} className="rounded-full bg-[#161513] px-4 py-2.5 text-xs font-extrabold uppercase text-[#f7f2e7]">Enviar invitación</button>
                </form>
              )}
            </section>

            <section className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setInboxMode('received')} className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold uppercase ${inboxMode === 'received' ? 'bg-[#161513] text-[#f7f2e7]' : 'bg-white text-[#6f6758]'}`}>
                    Recibidas ({receivedRequests.length})
                  </button>
                  <button type="button" onClick={() => setInboxMode('sent')} className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold uppercase ${inboxMode === 'sent' ? 'bg-[#161513] text-[#f7f2e7]' : 'bg-white text-[#6f6758]'}`}>
                    Enviadas ({sentRequests.length})
                  </button>
                </div>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-1.5 text-xs font-bold">
                  <option value="Todas">Todas</option>
                  {REQUEST_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <ul className="mt-3 space-y-2.5">
                {filteredRequests.map((req) => {
                  const status = req.status || 'Pendiente';
                  const isAcceptingThis = acceptingRequestId === req.id;
                  const placeText = req.agreed_place || req.zone_note || 'CDMX';
                  return (
                    <li key={req.id} className="rounded-xl border border-[#e0d4bc] bg-white p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold">{inboxMode === 'received' ? `De: ${req.requester_name}` : `Para: ${req.target_name}`}</p>
                        <span className="rounded-full bg-[#161513] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#f3d18a]">{status}</span>
                      </div>
                      <p className="text-xs text-[#6f6758]">{req.discipline} · {req.agreed_date || '—'} · {req.agreed_time || '—'} · {placeText}</p>
                      {inboxMode === 'received' && status === 'Pendiente' && (
                        <div className="mt-2.5">
                          {!isAcceptingThis ? (
                            <div className="flex gap-2">
                              <button type="button" onClick={() => openAcceptForm(req)} className="flex-1 rounded-full bg-[#161513] px-3 py-1.5 text-xs font-bold text-[#f3d18a]">Aceptar</button>
                              <button type="button" onClick={() => handleDeclineRequest(req.id)} className="flex-1 rounded-full border border-[#161513]/20 bg-[#f7f2e7] px-3 py-1.5 text-xs font-semibold">Declinar</button>
                            </div>
                          ) : (
                            <div className="space-y-2 rounded-xl border border-[#d6c29a] bg-[#fbf8f1] p-3">
                              <div className="grid gap-2 sm:grid-cols-2">
                                <input type="date" value={acceptDate} onChange={(e) => setAcceptDate(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-xs" />
                                <input type="time" value={acceptTime} onChange={(e) => setAcceptTime(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-xs" />
                              </div>
                              <input type="text" value={acceptPlace} onChange={(e) => setAcceptPlace(e.target.value)} className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-xs" />
                              <div className="flex gap-2">
                                <button type="button" onClick={() => handleConfirmAccept(req.id)} className="flex-1 rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white">Confirmar</button>
                                <button type="button" onClick={() => setAcceptingRequestId('')} className="rounded-full border border-[#161513]/20 bg-white px-3 py-1.5 text-xs font-semibold">Cancelar</button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        )}

        {activeTab === 'Mapa' && (
          <section className="space-y-4">
            <div className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-black">Mapa de Alcaldías · CDMX</h2>
                {selectedBorough !== 'Todas' && (
                  <button type="button" onClick={() => setSelectedBorough('Todas')} className="rounded-full bg-[#161513] px-3 py-1 text-[11px] font-bold text-[#f3d18a]">Ver toda CDMX</button>
                )}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <select value={selectedBorough} onChange={(e) => setSelectedBorough(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm">
                  <option value="Todas">Todas las alcaldías (16)</option>
                  {CDMX_BOROUGHS.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
                </select>
                <select value={mapDiscipline} onChange={(e) => setMapDiscipline(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm">
                  <option value="Todas">Todas las disciplinas</option>
                  {DISCIPLINES.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <select value={mapRole} onChange={(e) => setMapRole(e.target.value)} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm">
                  <option value="Todos">Todos los roles</option>
                  {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>

            <CdmxLeafletMap
              isActive={activeTab === 'Mapa'}
              profiles={mapProfiles}
              selectedBorough={selectedBorough}
              onSelectBorough={setSelectedBorough}
              onSelectProfile={(p) => setSelectedProfile(p)}
              onInviteProfile={startRequestForProfile}
              requestsCountByProfile={requestsCountByProfile}
              postsCountByProfile={postsCountByProfile}
            />
          </section>
        )}

        {activeTab === 'Mi carta' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
              {!sessionUser ? (
                <form onSubmit={handleAuthSubmit} className="space-y-2.5">
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setAuthMode('login')} className={`flex-1 rounded-full py-2 text-xs font-bold uppercase ${authMode === 'login' ? 'bg-[#161513] text-[#f7f2e7]' : 'bg-white'}`}>Entrar</button>
                    <button type="button" onClick={() => setAuthMode('register')} className={`flex-1 rounded-full py-2 text-xs font-bold uppercase ${authMode === 'register' ? 'bg-[#161513] text-[#f7f2e7]' : 'bg-white'}`}>Registrarse</button>
                  </div>
                  <input type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="tu@correo.com" className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                  <input type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="Contraseña" className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                  {authError && <p className="text-xs text-rose-700">{authError}</p>}
                  <button type="submit" disabled={authBusy} className="w-full rounded-full bg-[#161513] py-2.5 text-xs font-extrabold uppercase text-[#f7f2e7]">{authMode === 'register' ? 'Crear cuenta' : 'Entrar'}</button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{sessionUser.email}</p>
                    <p className="text-xs text-[#6f6758]">
                      {myProfile?.gym_name ? `${myProfile.gym_name} · ` : ''}
                      {myProfile?.borough || 'CDMX'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {myProfile && !editingId && (
                      <button type="button" onClick={() => handleStartEdit(myProfile)} className="rounded-full bg-[#161513] px-3.5 py-2 text-xs font-extrabold uppercase text-[#f7f2e7]">Editar</button>
                    )}
                    <button type="button" onClick={handleSignOut} className="rounded-full border border-[#161513]/20 bg-white px-3.5 py-2 text-xs font-bold">Salir</button>
                  </div>
                </div>
              )}
            </section>

            {sessionUser && (editingId || !myProfile || isAdmin) && (
              <section className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-black uppercase">{editingId ? 'Editar carta' : 'Completar mi carta'}</h2>
                  <button type="button" onClick={() => { resetProfileForm(); setActiveTab('Comunidad'); }} className="rounded-full border border-[#161513]/20 bg-white px-3 py-1 text-xs font-bold">Volver</button>
                </div>
                <form onSubmit={handleSaveProfile} className="mt-3 space-y-2.5">
                  <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Nombre completo" className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input type="text" value={gymName} onChange={(e) => setGymName(e.target.value)} placeholder="Gimnasio base (ej. Libra por Libra)" className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                    <select value={borough} onChange={(e) => { setBorough(e.target.value); setCityZone(`${e.target.value} · CDMX`); }} className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm">
                      {CDMX_BOROUGHS.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
                    </select>
                  </div>
                  <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Bio y disponibilidad..." className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm" />
                  {saveError && <p className="text-xs text-rose-700">{saveError}</p>}
                  <button type="submit" disabled={saving} className="w-full rounded-full bg-[#161513] py-2.5 text-xs font-extrabold uppercase text-[#f7f2e7]">Guardar mi carta</button>
                </form>
              </section>
            )}

            {sessionUser && myProfile && !editingId && (
              <CombatPosterCard
                profile={myProfile}
                requestsCount={requestsCountByProfile[myProfile.id] || 0}
                postsCount={postsCountByProfile[myProfile.id] || 0}
                canManage={canManageProfile(myProfile)}
                isMine
                onSparrow={() => setActiveTab('Encuentros')}
                onShare={handleShareCard}
                onEdit={handleStartEdit}
                onDelete={handleDeleteProfile}
                copiedId={copiedId}
              />
            )}
          </div>
        )}

        {activeTab === 'Admin' && isAdmin && (
          <section className="space-y-3 rounded-2xl border border-[#c6a769] bg-[#fbf8f1] p-4">
            <h2 className="text-base font-black uppercase">Admin General</h2>
            {adminFilteredProfiles.map((p) => (
              <div key={p.id} className="rounded-xl border border-[#e0d4bc] bg-white p-3">
                <p className="text-sm font-bold">{p.full_name} · {p.borough || 'CDMX'}</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={() => handleSetApproval(p.id, 'approved')} className="rounded-full bg-emerald-700 px-3 py-1 text-xs font-bold text-white">Aprobar</button>
                  <button type="button" onClick={() => handleStartEdit(p)} className="rounded-full bg-[#161513] px-3 py-1 text-xs font-bold text-[#f7f2e7]">Editar</button>
                </div>
              </div>
            ))}
          </section>
        )}
      </main>

      {selectedProfile && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center sm:p-4" onClick={closeModal}>
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto pb-[env(safe-area-inset-bottom)]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex justify-end">
              <button type="button" onClick={closeModal} className="rounded-full bg-[#161513] px-4 py-1.5 text-xs font-bold uppercase text-[#f7f2e7]">Cerrar</button>
            </div>
            <CombatPosterCard
              profile={selectedProfile}
              requestsCount={requestsCountByProfile[selectedProfile.id] || 0}
              postsCount={postsCountByProfile[selectedProfile.id] || 0}
              canManage={canManageProfile(selectedProfile)}
              isMine={Boolean(sessionUser && selectedProfile.user_id === sessionUser.id)}
              onSparrow={startRequestForProfile}
              onShare={handleShareCard}
              onEdit={handleStartEdit}
              onDelete={handleDeleteProfile}
              copiedId={copiedId}
            />
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-[#e0d4bc] bg-[#fbf8f1]/95 px-1 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        {tabs.map((tab) => {
          const badge = getTabBadge(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => { setSelectedProfile(null); setActiveTab(tab.id); }}
              className={`relative flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-1 py-1.5 text-[10px] font-extrabold ${
                activeTab === tab.id ? 'bg-[#161513] text-[#f7f2e7]' : 'text-[#6f6758]'
              }`}
            >
              <span className="text-sm leading-none">{tab.icon}</span>
              <span className="mt-0.5 truncate">{tab.label}</span>
              {badge > 0 && (
                <span className="absolute right-1.5 top-1 rounded-full bg-[#c6a769] px-1 text-[9px] font-black text-[#161513]">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
