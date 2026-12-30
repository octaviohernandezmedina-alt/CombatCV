import { useEffect, useMemo, useState } from 'react';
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
          <p className="truncate text-xs font-black text-[#f3d18a]">
            {recordText}
          </p>
          <p className="text-[9px] font-bold uppercase tracking-wider text-white/75">
            Récord
          </p>
        </div>
        <div className="border-r border-white/15 px-1.5">
          <p className="text-sm font-black text-[#f3d18a]">{requestsCount}</p>
          <p className="text-[9px] font-bold uppercase tracking-wider text-white/75">
            Entrenos
          </p>
        </div>
        <div className="border-r border-white/15 px-1.5">
          <p className="truncate text-xs font-black text-[#f3d18a]">
            {profile.weight_class || '—'}
          </p>
          <p className="text-[9px] font-bold uppercase tracking-wider text-white/75">
            Peso
          </p>
        </div>
        <div className="px-1.5">
          <p className="truncate text-xs font-black text-[#f3d18a]">
            {profile.city_zone || 'CDMX'}
          </p>
          <p className="text-[9px] font-bold uppercase tracking-wider text-white/75">
            Base
          </p>
        </div>
      </div>

      <div className="mt-3.5 text-center">
        <h3 className="text-xl font-black tracking-tight text-[#161513]">
          {profile.full_name}
        </h3>
        {profile.nickname && (
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#8d7443]">
            “{profile.nickname}”
          </p>
        )}
        <p className="mt-0.5 text-xs text-[#6f6758]">
          {codeTag} · {profileDisciplines.join(' · ') || profile.primary_discipline}
          {profile.height_cm ? ` · ${profile.height_cm} cm` : ''}
        </p>

        {(profile.gym_name || profile.schedule_note) && (
          <div className="mt-2 rounded-xl border border-[#e3d7be] bg-[#fbf8f1] px-3 py-2 text-xs text-[#3a352c]">
            {profile.gym_name && (
              <p className="font-bold">Gimnasio: {profile.gym_name}</p>
            )}
            {profile.schedule_note && (
              <p className="text-[#6f6758]">Horarios: {profile.schedule_note}</p>
            )}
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
            {isRejected
              ? 'Perfil rechazado por administrador.'
              : PENDING_BIO_DEFAULT}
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

function CommunityRowCard({
  profile,
  requestsCount = 0,
  postsCount = 0,
  isMine = false,
  onOpen,
}) {
  const levelLabel = getMedalLabel(profile.skill_level);
  const isFeatured = levelLabel === 'Profesional';
  const recordText = (profile.fight_record || DEFAULT_RECORD).trim();
  const profileDisciplines = getProfileDisciplines(profile);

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
          <p
            className={`truncate text-xs ${
              isFeatured ? 'text-white/75' : 'text-[#6f6758]'
            }`}
          >
            {profileDisciplines.join(' · ') || profile.primary_discipline} · {recordText}
            {profile.weight_class ? ` · ${profile.weight_class}` : ''} ·{' '}
            {profile.gym_name || profile.city_zone || 'CDMX'}
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 rounded-xl bg-[#161513] px-2 py-2 text-center text-[11px] font-bold text-[#f7f2e7]">
        <span className="truncate">{postsCount} conv.</span>
        <span className="truncate border-x border-white/15">
          {requestsCount} entr.
        </span>
        <span className="truncate text-[#f3d18a]">{levelLabel}</span>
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
  const [postZone, setPostZone] = useState('CDMX');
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
  const [cityZone, setCityZone] = useState('CDMX');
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
    () =>
      sessionUser
        ? profiles.find((p) => p.user_id === sessionUser.id) || null
        : null,
    [profiles, sessionUser]
  );

  const senderDisplayName = useMemo(() => {
    if (!sessionUser) return '';
    return (myProfile?.full_name || sessionUser.email || 'Socio CombatCV').trim();
  }, [sessionUser, myProfile]);

  const availableTargets = useMemo(
    () =>
      profiles.filter(
        (p) => p.approval_status === 'approved' && p.id !== myProfile?.id
      ),
    [profiles, myProfile]
  );

  const adminAnalytics = useMemo(() => {
    const totalProfiles = profiles.length;
    const approvedProfiles = profiles.filter(
      (p) => p.approval_status === 'approved'
    ).length;
    const withPhotoCount = profiles.filter((p) =>
      Boolean(p.photo_url?.trim())
    ).length;
    const photoAdoptionPct = totalProfiles
      ? Math.round((withPhotoCount / totalProfiles) * 100)
      : 0;
    const totalPosts = posts.length;
    const totalReactions = posts.reduce(
      (acc, post) =>
        acc +
        (post.going_count || 0) +
        (post.interested_count || 0) +
        (post.kudos_count || 0),
      0
    );
    const totalRequests = requests.length;
    const acceptedRequests = requests.filter(
      (r) => r.status === 'Aceptada'
    ).length;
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
      const next = exists
        ? prev.filter((item) => item !== discipline)
        : [...prev, discipline];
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
    if (!isAdmin) {
      setAdminNotice('Solo un administrador puede asignar roles.');
      return;
    }

    let clean = (profile.email || '').trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      const typed = window.prompt(
        `Escribe el correo de inicio de sesión para hacer admin a ${profile.full_name}:`
      );
      clean = (typed || '').trim().toLowerCase();
      if (!clean || !clean.includes('@')) {
        setAdminNotice('Correo inválido. No se asignó el rol.');
        return;
      }
      await supabase
        .from('profiles')
        .update({ email: clean })
        .eq('id', profile.id);
    }

    setBusyActionId(`grant-${profile.id}`);
    const { error } = await supabase
      .from('admin_users')
      .upsert({ email: clean }, { onConflict: 'email' });
    setBusyActionId('');
    if (error) {
      setAdminNotice(`Error al asignar admin: ${error.message}`);
      return;
    }
    setAdminNotice(
      `${profile.full_name} (${clean}) ahora es administrador. Pídele cerrar sesión y volver a entrar.`
    );
    await loadAll();
  }

  async function handleRevokeAdmin(emailInput) {
    const clean = (emailInput || '').trim().toLowerCase();
    setAdminNotice('');
    if (!isAdmin || !clean) return;
    if (clean === ADMIN_EMAIL.toLowerCase()) {
      setAdminNotice('No puedes quitar el admin principal.');
      return;
    }
    setBusyActionId(`revoke-${clean}`);
    const { error } = await supabase
      .from('admin_users')
      .delete()
      .eq('email', clean);
    setBusyActionId('');
    if (error) {
      setAdminNotice(`Error al quitar admin: ${error.message}`);
      return;
    }
    setAdminNotice(`Se quitó el rol de admin a ${clean}.`);
    await loadAll();
  }

  async function handleSaveUiCopy(e) {
    e.preventDefault();
    setCopySavedNotice('Guardando para todos...');
    const { error } = await supabase.from('app_settings').upsert(
      {
        key: 'ui_copy',
        value: uiCopy,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    if (error) {
      setCopySavedNotice(`Error al guardar: ${error.message}`);
      return;
    }
    try {
      localStorage.setItem(COPY_STORAGE_KEY, JSON.stringify(uiCopy));
    } catch {
      // ignore
    }
    setCopySavedNotice('Guardado para todos los socios.');
    setTimeout(() => setCopySavedNotice(''), 2500);
  }

  async function handleResetUiCopy() {
    setUiCopy(DEFAULT_UI_COPY);
    setCopySavedNotice('Restaurando...');
    const { error } = await supabase.from('app_settings').upsert(
      {
        key: 'ui_copy',
        value: DEFAULT_UI_COPY,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    if (error) {
      setCopySavedNotice(`Error al restaurar: ${error.message}`);
      return;
    }
    try {
      localStorage.setItem(COPY_STORAGE_KEY, JSON.stringify(DEFAULT_UI_COPY));
    } catch {
      // ignore
    }
    setCopySavedNotice('Textos restaurados para todos.');
    setTimeout(() => setCopySavedNotice(''), 2500);
  }

  async function loadAll() {
    setLoadingProfiles(true);
    setProfilesError('');

    const [pRes, postRes, reqRes, settingsRes, adminsRes, reactRes] =
      await Promise.all([
        supabase
          .from('profiles')
          .select('id, user_id, email, full_name, nickname, fight_record, role, skill_level, primary_discipline, disciplines, weight_class, height_cm, gym_name, schedule_note, city_zone, photo_url, bio, approval_status')
          .order('created_at', { ascending: false }),
        supabase
          .from('activity_posts')
          .select('id, author_name, author_role, profile_id, discipline, activity_type, zone_note, content, kudos_count, club_name, event_date, level_tag, interested_count, going_count, created_at')
          .order('created_at', { ascending: false }),
        supabase
          .from('sparring_requests')
          .select('id, requester_user_id, requester_name, target_profile_id, target_name, discipline, zone_note, message, status, agreed_time, agreed_date, agreed_place')
          .order('created_at', { ascending: false }),
        supabase
          .from('app_settings')
          .select('value')
          .eq('key', 'ui_copy')
          .maybeSingle(),
        supabase.from('admin_users').select('email'),
        supabase
          .from('activity_reactions')
          .select('id, post_id, user_id, reaction_type'),
      ]);

    if (!adminsRes.error) {
      const list = (adminsRes.data || []).map((r) =>
        String(r.email || '').toLowerCase()
      );
      setAdminEmails(
        Array.from(new Set([ADMIN_EMAIL.toLowerCase(), ...list.filter(Boolean)]))
      );
    }

    if (!reactRes.error) {
      setReactions(reactRes.data || []);
    }

    if (!settingsRes.error && settingsRes.data?.value) {
      const mergedCopy = { ...DEFAULT_UI_COPY, ...settingsRes.data.value };
      setUiCopy(mergedCopy);
      try {
        localStorage.setItem(COPY_STORAGE_KEY, JSON.stringify(mergedCopy));
      } catch {
        // ignore
      }
    }

    if (pRes.error) {
      setProfilesError(pRes.error.message);
    } else {
      const list = pRes.data || [];
      setProfiles(list);
      const params = new URLSearchParams(window.location.search);
      const cardId = params.get('card');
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
    const stillValid = availableTargets.some((p) => p.id === targetProfileId);
    if (!stillValid) {
      setTargetProfileId(availableTargets[0].id);
    }
  }, [availableTargets, targetProfileId]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessionUser(data.session?.user || null);
    });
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
      (p) =>
        p.approval_status === 'approved' ||
        (sessionUser && p.user_id === sessionUser.id)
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
        (adminFilter === 'no_photo'
          ? !(p.photo_url || '').trim()
          : status === adminFilter);
      const discText = getProfileDisciplines(p).join(' ');
      const text = `${p.full_name || ''} ${p.nickname || ''} ${p.email || ''} ${p.gym_name || ''} ${discText}`.toLowerCase();
      return okFilter && (!q || text.includes(q));
    });
  }, [profiles, adminFilter, adminSearch]);

  const pendingCount = useMemo(
    () =>
      profiles.filter((p) => (p.approval_status || 'pending') === 'pending')
        .length,
    [profiles]
  );

  const requestsCountByProfile = useMemo(() => {
    const map = {};
    for (const req of requests) {
      if (req.target_profile_id) {
        map[req.target_profile_id] = (map[req.target_profile_id] || 0) + 1;
      }
    }
    return map;
  }, [requests]);

  const postsCountByProfile = useMemo(() => {
    const map = {};
    for (const post of posts) {
      if (post.profile_id) {
        map[post.profile_id] = (map[post.profile_id] || 0) + 1;
      }
    }
    return map;
  }, [posts]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleCommunityProfiles.filter((p) => {
      const profileDisciplines = getProfileDisciplines(p);
      const okDisc =
        selectedDiscipline === 'Todas' ||
        profileDisciplines.includes(selectedDiscipline);
      const okRole = selectedRole === 'Todos' || (p.role || 'Atleta') === selectedRole;
      const text = `${p.full_name || ''} ${p.nickname || ''} ${p.fight_record || ''} ${p.gym_name || ''} ${p.city_zone || ''} ${p.bio || ''} ${profileDisciplines.join(' ')}`.toLowerCase();
      return okDisc && okRole && (!q || text.includes(q));
    });
  }, [visibleCommunityProfiles, searchQuery, selectedDiscipline, selectedRole]);

  const receivedRequests = useMemo(() => {
    if (!sessionUser) return [];
    if (isAdmin && !myProfile) return requests;
    return requests.filter(
      (r) => myProfile && r.target_profile_id === myProfile.id
    );
  }, [requests, sessionUser, myProfile, isAdmin]);

  const pendingReceivedCount = useMemo(
    () =>
      receivedRequests.filter((r) => (r.status || 'Pendiente') === 'Pendiente')
        .length,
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
      setAuthError('Usa un correo válido y contraseña de al menos 6 caracteres.');
      return;
    }

    setAuthBusy(true);
    if (authMode === 'register') {
      const cleanEmail = authEmail.trim().toLowerCase();
      const isAdminEmail = cleanEmail === ADMIN_EMAIL.toLowerCase();
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: authPassword,
      });
      setAuthBusy(false);
      if (error) {
        setAuthError(error.message);
        return;
      }
      if (data?.user) {
        const { error: insertErr } = await supabase.from('profiles').insert([
          {
            user_id: data.user.id,
            email: cleanEmail,
            full_name: isAdminEmail
              ? 'Administrador General'
              : cleanEmail.split('@')[0],
            fight_record: DEFAULT_RECORD,
            role: isAdminEmail ? 'Coach' : 'Atleta',
            skill_level: isAdminEmail ? 'Profesional' : 'Principiante',
            primary_discipline: DISCIPLINES[0],
            disciplines: [DISCIPLINES[0]],
            city_zone: 'CDMX',
            bio: isAdminEmail
              ? 'Administración general de CombatCV.'
              : PENDING_BIO_DEFAULT,
            approval_status: isAdminEmail ? 'approved' : 'pending',
          },
        ]);
        if (insertErr) {
          setAuthError(`Cuenta creada, pero falló el perfil: ${insertErr.message}`);
          return;
        }
        await loadAll();
      }
      setAuthMessage(
        isAdminEmail ? 'Cuenta de administrador creada.' : uiCopy.pendingBannerText
      );
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: authEmail.trim(),
        password: authPassword,
      });
      setAuthBusy(false);
      if (error) {
        setAuthError(error.message);
        return;
      }
      if (data?.user?.email) {
        await supabase
          .from('profiles')
          .update({ email: data.user.email.toLowerCase() })
          .eq('user_id', data.user.id);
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
    setCityZone('CDMX');
    setPhotoUrl('');
    setPhotoFile(null);
    setBio('');
  }

  function handleStartEdit(profile) {
    if (!canManageProfile(profile)) return;
    const initialDiscs = getProfileDisciplines(profile);
    setSelectedProfile(null);
    setEditingId(profile.id);
    setFullName(profile.full_name || '');
    setNickname(profile.nickname || '');
    setFightRecord(profile.fight_record || DEFAULT_RECORD);
    setRole(profile.role || ROLES[0]);
    setSkillLevel(getMedalLabel(profile.skill_level));
    setPrimaryDiscipline(initialDiscs[0] || DISCIPLINES[0]);
    setSelectedDisciplines(
      initialDiscs.length > 0 ? initialDiscs : [DISCIPLINES[0]]
    );
    setWeightClass(profile.weight_class || '');
    setHeightCm(profile.height_cm || '');
    setGymName(profile.gym_name || '');
    setScheduleNote(profile.schedule_note || '');
    setCityZone(profile.city_zone || 'CDMX');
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
    if (error) {
      setAdminNotice(`Error al eliminar: ${error.message}`);
      setSaveError(error.message);
      return;
    }
    if (selectedProfile?.id === profile.id) closeModal();
    if (editingId === profile.id) resetProfileForm();
    setAdminNotice('Carta eliminada.');
    setSaveMessage('Carta eliminada.');
    await loadAll();
  }

  async function handleSetApproval(profileId, nextStatus) {
    setAdminNotice('');
    if (!isAdmin) {
      setAdminNotice('Debes iniciar sesión como Administrador General.');
      return;
    }
    const target = profiles.find((p) => p.id === profileId);

    if (nextStatus === 'rejected') {
      const ok = window.confirm(
        `¿Rechazar y eliminar automáticamente la cuenta de ${target?.full_name || 'este socio'}?`
      );
      if (!ok) return;

      setBusyActionId(profileId);
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', profileId);
      setBusyActionId('');
      if (error) {
        setAdminNotice(`Error al rechazar/eliminar: ${error.message}`);
        return;
      }
      if (selectedProfile?.id === profileId) closeModal();
      if (editingId === profileId) resetProfileForm();
      setAdminNotice('Cuenta rechazada y eliminada automáticamente.');
      await loadAll();
      return;
    }

    const updates = { approval_status: nextStatus };
    if (nextStatus === 'approved' && target?.bio === PENDING_BIO_DEFAULT) {
      updates.bio = 'Disponible para entrenar juntos en CDMX.';
    }

    setBusyActionId(profileId);
    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', profileId);
    setBusyActionId('');
    if (error) {
      setAdminNotice(`Error al actualizar cuenta: ${error.message}`);
      return;
    }
    setAdminNotice('Cuenta aprobada y visible en Comunidad.');
    await loadAll();
  }

  async function uploadSelectedPhoto() {
    if (!photoFile) return photoUrl.trim();
    if (!photoFile.type.startsWith('image/')) {
      throw new Error('Selecciona una imagen válida.');
    }
    if (photoFile.size > 5 * 1024 * 1024) {
      throw new Error('La foto debe pesar máximo 5 MB.');
    }
    setUploadingPhoto(true);
    const ext = (photoFile.name.split('.').pop() || 'jpg').toLowerCase();
    const path = `cards/${sessionUser.id}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from('profile-photos')
      .upload(path, photoFile, { cacheControl: '3600', upsert: false });
    setUploadingPhoto(false);
    if (error) throw new Error(error.message);
    return supabase.storage.from('profile-photos').getPublicUrl(path).data?.publicUrl || '';
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSaveError('');
    setSaveMessage('');

    if (!sessionUser) {
      setSaveError('Primero inicia sesión con tu correo.');
      return;
    }
    if (!editingId && myProfile && !isAdmin) {
      setSaveError('Tu correo ya tiene una carta creada. Solo puedes editarla.');
      return;
    }
    if (!fullName.trim()) {
      setSaveError('Escribe tu nombre completo.');
      return;
    }

    setSaving(true);
    let finalPhotoUrl = photoUrl.trim();
    try {
      finalPhotoUrl = await uploadSelectedPhoto();
    } catch (err) {
      setSaving(false);
      setSaveError(err.message);
      return;
    }

    const safeDisciplines =
      selectedDisciplines.length > 0 ? selectedDisciplines : [primaryDiscipline];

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
      city_zone: cityZone.trim() || 'CDMX',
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

    if (error) {
      setSaveError(error.message);
      return;
    }

    const wasEditing = Boolean(editingId);
    resetProfileForm();
    setSaveMessage(
      wasEditing
        ? 'Carta actualizada.'
        : isAdmin
        ? 'Carta creada y aprobada.'
        : uiCopy.pendingBannerText
    );
    await loadAll();
    setActiveTab('Comunidad');
  }

  async function handleCreatePost(e) {
    e.preventDefault();
    setPostFeedback('');
    const author = (postAuthor.trim() || myProfile?.full_name || sessionUser?.email || '').trim();
    if (!author || !postContent.trim()) {
      setPostFeedback('Escribe tu nombre y los detalles de la convocatoria.');
      return;
    }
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
        zone_note: (postZone.trim() || myProfile?.city_zone || 'CDMX').trim(),
        content: postContent.trim(),
      },
    ]);
    setPosting(false);
    if (error) {
      setPostFeedback(`No se pudo publicar: ${error.message}`);
      return;
    }
    setPostClub('');
    setPostDate('');
    setPostContent('');
    setPostFeedback('Convocatoria publicada en el tablero.');
    await loadAll();
  }

  function startEditPost(post) {
    setPostFeedback('');
    setEditingPostId(post.id);
    setEditingPostClub(post.club_name || '');
    setEditingPostDate(post.event_date || '');
    setEditingPostContent(post.content || '');
  }

  async function handleSaveEditPost(postId) {
    setPostFeedback('');
    if (!editingPostContent.trim()) {
      setPostFeedback('La convocatoria no puede quedar vacía.');
      return;
    }
    setBusyActionId(postId);
    const { error } = await supabase
      .from('activity_posts')
      .update({
        club_name: editingPostClub.trim(),
        event_date: editingPostDate.trim(),
        content: editingPostContent.trim(),
      })
      .eq('id', postId);
    setBusyActionId('');
    if (error) {
      setPostFeedback(`No se pudo editar: ${error.message}`);
      return;
    }
    setEditingPostId('');
    setPostFeedback('Convocatoria actualizada.');
    await loadAll();
  }

  async function handleReactPost(post, reactionType) {
    setPostFeedback('');
    if (!sessionUser) {
      setPostFeedback('Inicia sesión en Mi carta para reaccionar.');
      return;
    }

    const existing = reactions.find(
      (r) => r.post_id === post.id && r.user_id === sessionUser.id
    );

    setBusyActionId(`react-${post.id}`);
    if (existing && existing.reaction_type === reactionType) {
      const { error } = await supabase
        .from('activity_reactions')
        .delete()
        .eq('id', existing.id);
      if (error) {
        setBusyActionId('');
        setPostFeedback(`No se pudo quitar la reacción: ${error.message}`);
        return;
      }
    } else if (existing) {
      const { error } = await supabase
        .from('activity_reactions')
        .update({ reaction_type: reactionType })
        .eq('id', existing.id);
      if (error) {
        setBusyActionId('');
        setPostFeedback(`No se pudo cambiar la reacción: ${error.message}`);
        return;
      }
    } else {
      const { error } = await supabase.from('activity_reactions').insert([
        {
          post_id: post.id,
          user_id: sessionUser.id,
          reaction_type: reactionType,
        },
      ]);
      if (error) {
        setBusyActionId('');
        setPostFeedback(`No se pudo reaccionar: ${error.message}`);
        return;
      }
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

    if (hostProfile && myProfile && hostProfile.id === myProfile.id) {
      setRequestError('No puedes enviarte una invitación para entrenar juntos a tu propio club.');
      setActiveTab('Encuentros');
      return;
    }

    if (hostProfile) {
      setTargetProfileId(hostProfile.id);
    }
    setRequestError('');
    setRequestDiscipline(post.discipline || DISCIPLINES[0]);
    setZoneNote(post.club_name || post.zone_note || '');
    setRequestMessage(
      `Técnica suave, 3 rounds (${post.activity_type}${post.club_name ? ` · ${post.club_name}` : ''}).`
    );
    setActiveTab('Encuentros');
  }

  async function handleDeletePost(post) {
    if (!canManagePost(post)) return;
    if (!window.confirm('¿Borrar esta publicación del tablero?')) return;
    setBusyActionId(post.id);
    const { error } = await supabase.from('activity_posts').delete().eq('id', post.id);
    setBusyActionId('');
    if (error) {
      setPostFeedback(`No se pudo borrar: ${error.message}`);
      return;
    }
    if (editingPostId === post.id) setEditingPostId('');
    setPostFeedback('Publicación eliminada.');
    await loadAll();
  }

  async function handleSendRequest(e) {
    e.preventDefault();
    setRequestError('');
    setRequestFeedback('');

    if (!sessionUser) {
      setRequestError('Inicia sesión en Mi carta para enviar invitaciones privadas.');
      return;
    }
    const sender = senderDisplayName;
    if (!sender) {
      setRequestError('No se pudo identificar tu perfil.');
      return;
    }
    const target = availableTargets.find((p) => p.id === targetProfileId);
    if (!target) {
      setRequestError('Selecciona otro club o perfil distinto.');
      return;
    }
    if (myProfile && target.id === myProfile.id) {
      setRequestError('No puedes enviarte una invitación para entrenar juntos a ti mismo.');
      return;
    }
    if (
      !requestDate.trim() ||
      !requestTime.trim() ||
      !zoneNote.trim() ||
      !requestMessage.trim()
    ) {
      setRequestError(
        'Completa fecha (calendario), hora, lugar o gimnasio y descripción.'
      );
      return;
    }

    setSendingRequest(true);
    const { error } = await supabase.from('sparring_requests').insert([
      {
        requester_user_id: sessionUser.id,
        requester_name: sender,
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
    if (error) {
      setRequestError(error.message);
      return;
    }
    setRequestDate('');
    setRequestMessage('');
    setInboxMode('sent');
    setRequestFeedback('Invitación enviada con fecha, hora, lugar y descripción.');
    await loadAll();
  }

  function openAcceptForm(req) {
    setRequestError('');
    setAcceptingRequestId(req.id);
    setAcceptDate(req.agreed_date || '');
    setAcceptTime(req.agreed_time || '12:00');
    setAcceptPlace(req.agreed_place || req.zone_note || myProfile?.gym_name || '');
  }

  async function handleConfirmAccept(requestId) {
    setRequestError('');
    setRequestFeedback('');

    if (!acceptDate.trim() || !acceptTime.trim() || !acceptPlace.trim()) {
      setRequestError('Confirma fecha, hora y lugar para aceptar.');
      return;
    }

    setBusyActionId(requestId);
    const { error } = await supabase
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

    if (error) {
      setRequestError(`No se pudo aceptar: ${error.message}`);
      return;
    }

    setAcceptingRequestId('');
    setRequestFeedback('Invitación aceptada y confirmada.');
    await loadAll();
  }

  async function handleDeclineRequest(requestId) {
    setRequestError('');
    setRequestFeedback('');
    setBusyActionId(requestId);
    const { error } = await supabase
      .from('sparring_requests')
      .update({ status: 'Declinada' })
      .eq('id', requestId);
    setBusyActionId('');
    if (error) {
      setRequestError(`No se pudo declinar: ${error.message}`);
      return;
    }
    setAcceptingRequestId('');
    setRequestFeedback('Invitación declinada.');
    await loadAll();
  }

  function startRequestForProfile(profile) {
    if (myProfile && profile.id === myProfile.id) {
      setRequestError('No puedes enviarte una invitación para entrenar juntos a ti mismo.');
      setActiveTab('Encuentros');
      return;
    }
    const discs = getProfileDisciplines(profile);
    setRequestError('');
    setSelectedProfile(null);
    setTargetProfileId(profile.id);
    setRequestDiscipline(discs[0] || DISCIPLINES[0]);
    setZoneNote(profile.gym_name || '');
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

  const previewDisciplines =
    selectedDisciplines.length > 0 ? selectedDisciplines : [primaryDiscipline];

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
    city_zone: cityZone.trim() || 'CDMX',
    photo_url: photoPreview || photoUrl.trim(),
    bio: bio.trim() || 'Disponible para entrenar juntos en CDMX.',
    approval_status: isAdmin ? 'approved' : myProfile?.approval_status || 'pending',
  };

  function getTabBadge(tabId) {
    if (tabId === 'Encuentros' && pendingReceivedCount > 0) {
      return pendingReceivedCount;
    }
    if (tabId === 'Admin' && pendingCount > 0) {
      return pendingCount;
    }
    return 0;
  }

  return (
    <div data-paint={paintTick} className="min-h-screen bg-[#f4efe4] pb-28 text-[#161513] md:pb-12">
      <header className="sticky top-0 z-30 border-b border-[#e0d4bc] bg-[#fbf8f1]/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('Inicio')}
            className="flex min-w-0 items-center gap-2 text-left"
          >
            <img
              src="/logo.jpeg"
              alt="CombatCV"
              className="h-8 w-8 shrink-0 rounded-lg border border-[#d6c29a] object-cover"
            />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-black uppercase tracking-wider">
                CombatCV
              </h1>
              <p className="truncate text-[10px] font-bold text-[#6f6758]">
                CDMX · Open Mats
              </p>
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
        {sessionUser && pendingReceivedCount > 0 && activeTab !== 'Encuentros' && (
          <div className="mb-3.5 flex items-center justify-between gap-2 rounded-2xl border border-[#c6a769] bg-[#f7f2e7] px-4 py-2.5">
            <p className="text-xs font-bold text-[#161513]">
              Tienes {pendingReceivedCount}{' '}
              {pendingReceivedCount === 1
                ? 'invitación pendiente'
                : 'invitaciones pendientes'}{' '}
              para entrenar juntos.
            </p>
            <button
              type="button"
              onClick={() => {
                setInboxMode('received');
                setActiveTab('Encuentros');
              }}
              className="shrink-0 rounded-full bg-[#161513] px-3 py-1 text-[11px] font-extrabold uppercase text-[#f3d18a]"
            >
              Ver
            </button>
          </div>
        )}

        {activeTab === 'Inicio' && (
          <section className="rounded-3xl border border-[#e0d4bc] bg-[#fbf8f1] p-5 sm:p-7">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#8d7443]">
              {uiCopy.heroEyebrow}
            </p>
            <h2 className="mt-1.5 text-2xl font-black tracking-tight sm:text-4xl">
              {uiCopy.heroTitle}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#5c5447]">
              {uiCopy.heroSubtitle}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('Tablero')}
                className="rounded-full bg-[#161513] px-4 py-2.5 text-xs font-extrabold uppercase text-[#f7f2e7]"
              >
                Ver Open Mats
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('Comunidad')}
                className="rounded-full border border-[#161513]/20 bg-white px-4 py-2.5 text-xs font-extrabold uppercase"
              >
                Comunidad
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('Mi carta')}
                className="rounded-full border border-[#c6a769] bg-[#f7f2e7] px-4 py-2.5 text-xs font-extrabold uppercase"
              >
                {sessionUser ? 'Mi carta' : 'Entrar'}
              </button>
            </div>
          </section>
        )}

        {activeTab === 'Tablero' && (
          <div className="space-y-3.5">
            <div className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-black uppercase">
                  Convocar Open Mat o Entrenar juntos
                </h2>
                <select
                  value={postFilterType}
                  onChange={(e) => setPostFilterType(e.target.value)}
                  className="rounded-xl border border-[#d6c7aa] bg-white px-2.5 py-1.5 text-xs font-bold"
                >
                  <option value="Todas">Todas las convocatorias</option>
                  {ACTIVITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <form onSubmit={handleCreatePost} className="mt-3 space-y-2.5">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={postClub || myProfile?.gym_name || myProfile?.full_name || ''}
                    onChange={(e) => setPostClub(e.target.value)}
                    placeholder="Club / gimnasio anfitrión"
                    className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={postAuthor || myProfile?.full_name || ''}
                    onChange={(e) => setPostAuthor(e.target.value)}
                    placeholder="Coach o responsable"
                    className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <select
                    value={postType}
                    onChange={(e) => setPostType(e.target.value)}
                    className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                  >
                    {ACTIVITY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <select
                    value={postDiscipline}
                    onChange={(e) => setPostDiscipline(e.target.value)}
                    className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                  >
                    {DISCIPLINES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <select
                    value={postLevelTag}
                    onChange={(e) => setPostLevelTag(e.target.value)}
                    className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                  >
                    <option value="Todos los niveles">Todos los niveles</option>
                    <option value="Intermedio / Avanzado">Intermedio / Avanzado</option>
                    <option value="Competidores">Competidores</option>
                  </select>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={postDate}
                    onChange={(e) => setPostDate(e.target.value)}
                    placeholder="Día y hora (ej. Sábado 11:00)"
                    className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={postZone}
                    onChange={(e) => setPostZone(e.target.value)}
                    placeholder="Zona / Alcaldía (CDMX)"
                    className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  rows={3}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="Detalles del entreno, equipo requerido, rounds o cupo..."
                  className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                />
                {postFeedback && (
                  <p className="text-xs font-bold text-[#8d7443]">{postFeedback}</p>
                )}
                <button
                  type="submit"
                  disabled={posting}
                  className="w-full rounded-full bg-[#161513] px-4 py-2.5 text-xs font-extrabold uppercase text-[#f7f2e7] sm:w-auto"
                >
                  {posting ? 'Publicando...' : 'Publicar convocatoria'}
                </button>
              </form>
            </div>

            {filteredPosts.map((post) => {
              const isEditingThisPost = editingPostId === post.id;
              const myReaction = sessionUser
                ? reactions.find(
                    (r) => r.post_id === post.id && r.user_id === sessionUser.id
                  )?.reaction_type || ''
                : '';
              const isReactingThis = busyActionId === `react-${post.id}`;

              return (
                <article
                  key={post.id}
                  className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-black">
                        {post.club_name || post.author_name}
                      </p>
                      <p className="truncate text-xs text-[#6f6758]">
                        {post.discipline} · {post.zone_note}
                        {post.event_date ? ` · ${post.event_date}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#161513] px-2.5 py-1 text-[10px] font-bold uppercase text-[#f3d18a]">
                      {post.activity_type}
                    </span>
                  </div>

                  <p className="mt-1.5 text-[11px] font-semibold text-[#8d7443]">
                    Coach: {post.author_name} · {post.level_tag || 'Todos los niveles'}
                  </p>

                  {isEditingThisPost ? (
                    <div className="mt-2.5 space-y-2 rounded-xl border border-[#d6c29a] bg-white p-3">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={editingPostClub}
                          onChange={(e) => setEditingPostClub(e.target.value)}
                          placeholder="Club / gimnasio"
                          className="rounded-xl border border-[#d6c7aa] px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={editingPostDate}
                          onChange={(e) => setEditingPostDate(e.target.value)}
                          placeholder="Día y hora"
                          className="rounded-xl border border-[#d6c7aa] px-3 py-1.5 text-xs"
                        />
                      </div>
                      <textarea
                        rows={3}
                        value={editingPostContent}
                        onChange={(e) => setEditingPostContent(e.target.value)}
                        className="w-full rounded-xl border border-[#d6c7aa] px-3 py-2 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyActionId === post.id}
                          onClick={() => handleSaveEditPost(post.id)}
                          className="rounded-full bg-[#161513] px-3.5 py-1.5 text-xs font-bold text-[#f3d18a]"
                        >
                          Guardar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPostId('')}
                          className="rounded-full border border-[#161513]/20 bg-[#f7f2e7] px-3.5 py-1.5 text-xs font-semibold"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm leading-relaxed text-[#3a352c]">
                      {post.content}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e0d4bc] pt-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={isReactingThis}
                        onClick={() => handleReactPost(post, 'going')}
                        className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          myReaction === 'going'
                            ? 'bg-[#161513] text-[#f3d18a] ring-2 ring-[#c6a769]'
                            : 'bg-[#161513]/85 text-[#f7f2e7]'
                        }`}
                      >
                        Voy · {post.going_count || 0}
                      </button>
                      <button
                        type="button"
                        disabled={isReactingThis}
                        onClick={() => handleReactPost(post, 'interested')}
                        className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                          myReaction === 'interested'
                            ? 'border-[#161513] bg-[#efe7d6] text-[#161513] ring-2 ring-[#c6a769]'
                            : 'border-[#161513]/20 bg-white text-[#161513]'
                        }`}
                      >
                        Interesa · {post.interested_count || 0}
                      </button>
                      <button
                        type="button"
                        disabled={isReactingThis}
                        onClick={() => handleReactPost(post, 'kudos')}
                        className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                          myReaction === 'kudos'
                            ? 'border-[#161513] bg-[#efe7d6] text-[#161513] ring-2 ring-[#c6a769]'
                            : 'border-[#161513]/20 bg-white text-[#161513]'
                        }`}
                      >
                        Apoyo · {post.kudos_count || 0}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleInviteFromPost(post)}
                        className="rounded-full border border-[#c6a769] bg-[#f7f2e7] px-3 py-1.5 text-xs font-extrabold"
                      >
                        Invitar club
                      </button>
                      {canManagePost(post) && (
                        <>
                          <button
                            type="button"
                            onClick={() => startEditPost(post)}
                            className="rounded-full border border-[#161513]/20 bg-white px-2.5 py-1.5 text-xs font-bold"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            disabled={busyActionId === post.id}
                            onClick={() => handleDeletePost(post)}
                            className="rounded-full border border-rose-700/30 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700"
                          >
                            Borrar
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {activeTab === 'Comunidad' && (
          <section className="space-y-3.5">
            <div className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
              <h2 className="text-lg font-black">Comunidad</h2>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar nombre, apodo o gym..."
                  className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                />
                <select
                  value={selectedDiscipline}
                  onChange={(e) => setSelectedDiscipline(e.target.value)}
                  className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                >
                  <option value="Todas">Disciplinas</option>
                  {DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                >
                  <option value="Todos">Roles</option>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loadingProfiles && (
              <p className="text-sm text-[#6f6758]">Cargando cartas...</p>
            )}
            {profilesError && (
              <p className="text-sm text-rose-700">{profilesError}</p>
            )}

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
              <h2 className="text-base font-black uppercase">
                Invitar a entrenar juntos (privado)
              </h2>
              {!sessionUser ? (
                <p className="mt-2 text-sm text-[#6f6758]">
                  Inicia sesión en <strong>Mi carta</strong> para enviar y recibir invitaciones privadas.
                </p>
              ) : availableTargets.length === 0 ? (
                <p className="mt-2 text-sm text-[#6f6758]">
                  No hay otros perfiles aprobados disponibles todavía.
                </p>
              ) : (
                <form onSubmit={handleSendRequest} className="mt-3 space-y-2.5">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-[#d6c7aa] bg-[#f3ede0] px-3 py-2 text-sm">
                      <span className="truncate font-bold text-[#161513]">
                        {senderDisplayName}
                      </span>
                      <span className="shrink-0 rounded-full bg-[#161513] px-2 py-0.5 text-[9px] font-bold uppercase text-[#f3d18a]">
                        Tu nombre fijo
                      </span>
                    </div>
                    <select
                      value={targetProfileId}
                      onChange={(e) => setTargetProfileId(e.target.value)}
                      className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                    >
                      {availableTargets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name} ({getProfileDisciplines(p).join(', ') || p.primary_discipline})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <select
                      value={requestDiscipline}
                      onChange={(e) => setRequestDiscipline(e.target.value)}
                      className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                    >
                      {DISCIPLINES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={requestDate}
                      onChange={(e) => setRequestDate(e.target.value)}
                      required
                      className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="time"
                      value={requestTime}
                      onChange={(e) => setRequestTime(e.target.value)}
                      required
                      className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    value={zoneNote}
                    onChange={(e) => setZoneNote(e.target.value)}
                    placeholder="Lugar o gimnasio (obligatorio, ej. Libra por Libra)"
                    required
                    className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                  />
                  <textarea
                    rows={2}
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    placeholder="Descripción obligatoria (ej. técnica suave, 3 rounds)"
                    required
                    className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                  />
                  {requestError && (
                    <p className="text-xs font-semibold text-rose-700">
                      {requestError}
                    </p>
                  )}
                  {requestFeedback && (
                    <p className="text-xs font-semibold text-emerald-700">
                      {requestFeedback}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={sendingRequest}
                    className="w-full rounded-full bg-[#161513] px-4 py-2.5 text-xs font-extrabold uppercase text-[#f7f2e7] sm:w-auto"
                  >
                    {sendingRequest ? 'Enviando...' : 'Enviar invitación'}
                  </button>
                </form>
              )}
            </section>

            <section className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setInboxMode('received')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold uppercase ${
                      inboxMode === 'received'
                        ? 'bg-[#161513] text-[#f7f2e7]'
                        : 'bg-white text-[#6f6758]'
                    }`}
                  >
                    <span>Recibidas ({receivedRequests.length})</span>
                    {pendingReceivedCount > 0 && (
                      <span className="rounded-full bg-[#c6a769] px-1.5 py-0.5 text-[10px] font-black text-[#161513]">
                        {pendingReceivedCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setInboxMode('sent')}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold uppercase ${
                      inboxMode === 'sent'
                        ? 'bg-[#161513] text-[#f7f2e7]'
                        : 'bg-white text-[#6f6758]'
                    }`}
                  >
                    Enviadas ({sentRequests.length})
                  </button>
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-1.5 text-xs font-bold"
                >
                  <option value="Todas">Todas</option>
                  {REQUEST_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {!sessionUser ? (
                <p className="mt-3 text-sm text-[#6f6758]">
                  Solo tú ves tus invitaciones cuando inicias sesión.
                </p>
              ) : filteredRequests.length === 0 ? (
                <p className="mt-3 text-sm text-[#6f6758]">
                  {inboxMode === 'received'
                    ? 'No tienes invitaciones recibidas.'
                    : 'No has enviado invitaciones.'}
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {filteredRequests.map((req) => {
                    const status = req.status || 'Pendiente';
                    const isAcceptingThis = acceptingRequestId === req.id;
                    const placeText = req.agreed_place || req.zone_note || 'CDMX';
                    return (
                      <li
                        key={req.id}
                        className="rounded-xl border border-[#e0d4bc] bg-white p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold">
                            {inboxMode === 'received'
                              ? `De: ${req.requester_name}`
                              : `Para: ${req.target_name}`}
                          </p>
                          <span className="rounded-full bg-[#161513] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#f3d18a]">
                            {status}
                          </span>
                        </div>
                        <p className="text-xs text-[#6f6758]">
                          {req.discipline}
                          {req.agreed_date ? ` · ${req.agreed_date}` : ''}
                          {req.agreed_time ? ` · ${req.agreed_time}` : ''}
                          {` · ${placeText}`}
                        </p>
                        {req.message && (
                          <p className="mt-1.5 text-xs text-[#3a352c]">
                            “{req.message}”
                          </p>
                        )}

                        {status === 'Aceptada' && (
                          <div className="mt-2.5 rounded-xl border border-[#d6c29a] bg-[#fbf8f1] px-3 py-2 text-xs text-[#161513]">
                            <p className="font-black uppercase tracking-wider text-[#8d7443]">
                              Encuentro confirmado
                            </p>
                            <p className="mt-0.5 font-semibold">
                              {req.agreed_date || '—'} · {req.agreed_time || '—'} · {placeText}
                            </p>
                          </div>
                        )}

                        {inboxMode === 'received' && status === 'Pendiente' && (
                          <div className="mt-2.5 space-y-2.5">
                            {!isAcceptingThis ? (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  disabled={busyActionId === req.id}
                                  onClick={() => openAcceptForm(req)}
                                  className="flex-1 rounded-full bg-[#161513] px-3 py-1.5 text-xs font-bold text-[#f3d18a]"
                                >
                                  Aceptar
                                </button>
                                <button
                                  type="button"
                                  disabled={busyActionId === req.id}
                                  onClick={() => handleDeclineRequest(req.id)}
                                  className="flex-1 rounded-full border border-[#161513]/20 bg-[#f7f2e7] px-3 py-1.5 text-xs font-semibold"
                                >
                                  Declinar
                                </button>
                              </div>
                            ) : (
                              <div className="space-y-2 rounded-xl border border-[#d6c29a] bg-[#fbf8f1] p-3">
                                <p className="text-xs font-black uppercase text-[#8d7443]">
                                  Confirma fecha, hora y lugar
                                </p>
                                <div className="grid gap-2 sm:grid-cols-2">
                                  <input
                                    type="date"
                                    value={acceptDate}
                                    onChange={(e) => setAcceptDate(e.target.value)}
                                    className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-xs font-semibold"
                                  />
                                  <input
                                    type="time"
                                    value={acceptTime}
                                    onChange={(e) => setAcceptTime(e.target.value)}
                                    className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-xs font-semibold"
                                  />
                                </div>
                                <input
                                  type="text"
                                  value={acceptPlace}
                                  onChange={(e) => setAcceptPlace(e.target.value)}
                                  placeholder="Lugar o gimnasio"
                                  className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-xs"
                                />
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    disabled={busyActionId === req.id}
                                    onClick={() => handleConfirmAccept(req.id)}
                                    className="flex-1 rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white"
                                  >
                                    {busyActionId === req.id
                                      ? 'Guardando...'
                                      : 'Confirmar y aceptar'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyActionId === req.id}
                                    onClick={() => setAcceptingRequestId('')}
                                    className="rounded-full border border-[#161513]/20 bg-white px-3 py-1.5 text-xs font-semibold"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}

        {activeTab === 'Mi carta' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
              {!sessionUser ? (
                <div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className={`flex-1 rounded-full px-4 py-2 text-xs font-bold uppercase ${
                        authMode === 'login'
                          ? 'bg-[#161513] text-[#f7f2e7]'
                          : 'bg-white text-[#6f6758]'
                      }`}
                    >
                      Entrar
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode('register')}
                      className={`flex-1 rounded-full px-4 py-2 text-xs font-bold uppercase ${
                        authMode === 'register'
                          ? 'bg-[#161513] text-[#f7f2e7]'
                          : 'bg-white text-[#6f6758]'
                      }`}
                    >
                      Registrarse
                    </button>
                  </div>
                  <form onSubmit={handleAuthSubmit} className="mt-3 space-y-2.5">
                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Contraseña (mín. 6)"
                      className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full rounded-full bg-[#161513] px-4 py-2.5 text-xs font-extrabold uppercase text-[#f7f2e7]"
                    >
                      {authBusy
                        ? 'Procesando...'
                        : authMode === 'register'
                        ? 'Crear cuenta'
                        : 'Entrar'}
                    </button>
                  </form>
                  {authError && (
                    <p className="mt-2 text-xs font-semibold text-rose-700">
                      {authError}
                    </p>
                  )}
                  {authMessage && (
                    <p className="mt-2 text-xs font-semibold text-emerald-700">
                      {authMessage}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{sessionUser.email}</p>
                    <p
                      className={`text-xs font-semibold ${
                        isAdmin || myProfile?.approval_status === 'approved'
                          ? 'text-emerald-700'
                          : 'text-[#8d7443]'
                      }`}
                    >
                      {isAdmin
                        ? 'Administrador activo.'
                        : myProfile?.approval_status === 'approved'
                        ? 'Perfil aprobado y visible en Comunidad.'
                        : uiCopy.pendingBannerText}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {myProfile && !editingId && (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(myProfile)}
                        className="rounded-full bg-[#161513] px-3.5 py-2 text-xs font-extrabold uppercase text-[#f7f2e7]"
                      >
                        Editar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="rounded-full border border-[#161513]/20 bg-white px-3.5 py-2 text-xs font-bold"
                    >
                      Salir
                    </button>
                  </div>
                </div>
              )}
            </section>

            {sessionUser && (editingId || !myProfile || isAdmin) && (
              <div className="space-y-4">
                <section className="rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-4">
                  <h2 className="text-base font-black uppercase">
                    {editingId ? 'Editar carta' : 'Completar mi carta'}
                  </h2>
                  <form onSubmit={handleSaveProfile} className="mt-3 space-y-2.5">
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Nombre completo"
                        className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        placeholder="Apodo (opcional)"
                        className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={fightRecord}
                        onChange={(e) => setFightRecord(e.target.value)}
                        placeholder="Récord (0 - 0 - 0)"
                        className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <select
                        value={skillLevel}
                        onChange={(e) => setSkillLevel(e.target.value)}
                        className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                      >
                        {SKILL_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <p className="mb-1.5 text-xs font-bold text-[#6f6758]">
                        Disciplinas (elige una o varias; la primera es principal)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {DISCIPLINES.map((discipline) => {
                          const active = selectedDisciplines.includes(discipline);
                          return (
                            <button
                              key={discipline}
                              type="button"
                              onClick={() => toggleDiscipline(discipline)}
                              className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                                active
                                  ? 'border-[#161513] bg-[#161513] text-[#f7f2e7]'
                                  : 'border-[#d6c7aa] bg-white text-[#161513]'
                              }`}
                            >
                              {discipline}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        value={weightClass}
                        onChange={(e) => setWeightClass(e.target.value)}
                        placeholder="Peso (ej. 70 kg / Gallo)"
                        className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={heightCm}
                        onChange={(e) => setHeightCm(e.target.value)}
                        placeholder="Estatura (ej. 175)"
                        className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        value={gymName}
                        onChange={(e) => setGymName(e.target.value)}
                        placeholder="Gimnasio base"
                        className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={scheduleNote}
                        onChange={(e) => setScheduleNote(e.target.value)}
                        placeholder="Horarios (ej. Lun-Vie 19:00)"
                        className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={cityZone}
                        onChange={(e) => setCityZone(e.target.value)}
                        placeholder="Zona (CDMX)"
                        className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="space-y-2 rounded-xl border border-[#d6c7aa] bg-white p-3">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                        className="block w-full text-xs"
                      />
                      <input
                        type="url"
                        value={photoUrl}
                        onChange={(e) => setPhotoUrl(e.target.value)}
                        placeholder="O URL de foto (opcional)"
                        className="w-full rounded-xl border border-[#e0d4bc] bg-[#fbf8f1] px-3 py-1.5 text-xs"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Bio, estilo y disponibilidad..."
                      className="w-full rounded-xl border border-[#d6c7aa] bg-white px-3 py-2 text-sm"
                    />
                    {saveError && (
                      <p className="text-xs font-semibold text-rose-700">
                        {saveError}
                      </p>
                    )}
                    {saveMessage && (
                      <p className="text-xs font-semibold text-emerald-700">
                        {saveMessage}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={saving || uploadingPhoto}
                      className="w-full rounded-full bg-[#161513] px-4 py-2.5 text-xs font-extrabold uppercase text-[#f7f2e7]"
                    >
                      {uploadingPhoto
                        ? 'Subiendo foto...'
                        : saving
                        ? 'Guardando...'
                        : editingId
                        ? 'Actualizar carta'
                        : 'Guardar mi carta'}
                    </button>
                  </form>
                </section>

                <CombatPosterCard
                  profile={previewProfile}
                  requestsCount={editingId ? requestsCountByProfile[editingId] || 0 : 0}
                  postsCount={editingId ? postsCountByProfile[editingId] || 0 : 0}
                  onSparrow={() => setActiveTab('Encuentros')}
                  onShare={handleShareCard}
                  copiedId={copiedId}
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'Admin' && isAdmin && (
          <section className="space-y-4 rounded-2xl border border-[#c6a769] bg-[#fbf8f1] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black uppercase">Admin General</h2>
              <span className="text-xs text-[#6f6758]">
                {pendingCount} pend. · {noPhotoCount} sin foto · {profiles.length} total
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-[#e0d4bc] bg-white p-3">
                <p className="text-[10px] font-bold uppercase text-[#6f6758]">Cartas</p>
                <p className="mt-0.5 text-xl font-black">{adminAnalytics.totalProfiles}</p>
                <p className="text-[10px] text-[#6f6758]">
                  {adminAnalytics.approvedProfiles} aprobadas
                </p>
              </div>
              <div className="rounded-xl border border-[#e0d4bc] bg-white p-3">
                <p className="text-[10px] font-bold uppercase text-[#6f6758]">Con foto</p>
                <p className="mt-0.5 text-xl font-black">{adminAnalytics.photoAdoptionPct}%</p>
                <p className="text-[10px] text-[#6f6758]">
                  {adminAnalytics.withPhotoCount} registros
                </p>
              </div>
              <div className="rounded-xl border border-[#e0d4bc] bg-white p-3">
                <p className="text-[10px] font-bold uppercase text-[#6f6758]">Tablero</p>
                <p className="mt-0.5 text-xl font-black">{adminAnalytics.totalPosts}</p>
                <p className="text-[10px] text-[#6f6758]">
                  {adminAnalytics.totalReactions} reacciones
                </p>
              </div>
              <div className="rounded-xl border border-[#e0d4bc] bg-white p-3">
                <p className="text-[10px] font-bold uppercase text-[#6f6758]">Entrenos</p>
                <p className="mt-0.5 text-xl font-black">{adminAnalytics.totalRequests}</p>
                <p className="text-[10px] text-[#6f6758]">
                  {adminAnalytics.acceptedRequests} aceptados
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSaveUiCopy}
              className="space-y-2.5 rounded-2xl border border-[#e0d4bc] bg-white p-3.5"
            >
              <h3 className="text-xs font-black uppercase tracking-wider text-[#8d7443]">
                Textos globales de portada (para todos los socios)
              </h3>
              <input
                type="text"
                value={uiCopy.heroEyebrow}
                onChange={(e) =>
                  setUiCopy((prev) => ({ ...prev, heroEyebrow: e.target.value }))
                }
                placeholder="Etiqueta superior"
                className="w-full rounded-xl border border-[#d6c7aa] bg-[#fbf8f1] px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={uiCopy.heroTitle}
                onChange={(e) =>
                  setUiCopy((prev) => ({ ...prev, heroTitle: e.target.value }))
                }
                placeholder="Título principal"
                className="w-full rounded-xl border border-[#d6c7aa] bg-[#fbf8f1] px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={uiCopy.heroSubtitle}
                onChange={(e) =>
                  setUiCopy((prev) => ({ ...prev, heroSubtitle: e.target.value }))
                }
                placeholder="Subtítulo de portada"
                className="w-full rounded-xl border border-[#d6c7aa] bg-[#fbf8f1] px-3 py-2 text-sm"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="rounded-full bg-[#161513] px-4 py-2 text-xs font-extrabold uppercase text-[#f3d18a]"
                >
                  Guardar para todos
                </button>
                <button
                  type="button"
                  onClick={handleResetUiCopy}
                  className="rounded-full border border-[#d6c7aa] bg-[#fbf8f1] px-3.5 py-2 text-xs font-bold"
                >
                  Restaurar
                </button>
              </div>
              {copySavedNotice && (
                <p className="text-xs font-bold text-[#8d7443]">{copySavedNotice}</p>
              )}
            </form>

            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                placeholder="Buscar socio, apodo o gym..."
                className="rounded-xl border border-[#d6c7aa] bg-white px-3 py-1.5 text-xs"
              />
              <select
                value={adminFilter}
                onChange={(e) => setAdminFilter(e.target.value)}
                className="rounded-xl border border-[#d6c7aa] bg-white px-2.5 py-1.5 text-xs font-bold"
              >
                <option value="all">Todas</option>
                <option value="pending">Pendientes</option>
                <option value="approved">Aprobadas</option>
                <option value="rejected">Rechazadas</option>
                <option value="no_photo">Sin foto ({noPhotoCount})</option>
              </select>
            </div>
            {adminNotice && (
              <p className="text-xs font-bold text-[#8d7443]">{adminNotice}</p>
            )}
            <div className="space-y-2.5">
              {adminFilteredProfiles.map((p) => {
                const isApproved = p.approval_status === 'approved';
                const hasPhoto = Boolean((p.photo_url || '').trim());
                const discs = getProfileDisciplines(p);
                const cleanEmail = (p.email || '').trim().toLowerCase();
                const isProfileAdmin =
                  cleanEmail && adminEmails.includes(cleanEmail);
                const isPrimaryAdmin =
                  cleanEmail === ADMIN_EMAIL.toLowerCase();

                return (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[#e0d4bc] bg-white p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold">
                        {p.full_name}
                        {!hasPhoto && (
                          <span className="ml-2 rounded-full bg-[#f7f2e7] px-2 py-0.5 text-[10px] text-[#8d7443]">
                            Sin foto
                          </span>
                        )}
                        {isProfileAdmin && (
                          <span className="ml-2 rounded-full bg-[#161513] px-2 py-0.5 text-[10px] text-[#f3d18a]">
                            Admin
                          </span>
                        )}
                      </p>
                      <span className="shrink-0 rounded-full bg-[#161513] px-2 py-0.5 text-[10px] uppercase text-[#f3d18a]">
                        {p.approval_status || 'pending'}
                      </span>
                    </div>
                    <p className="text-xs text-[#6f6758]">
                      {p.role} · {discs.join(', ') || p.primary_discipline} · {p.fight_record || DEFAULT_RECORD}
                      {cleanEmail ? ` · ${cleanEmail}` : ''}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {!isApproved && (
                        <>
                          <button
                            type="button"
                            disabled={busyActionId === p.id}
                            onClick={() => handleSetApproval(p.id, 'approved')}
                            className="flex-1 rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white"
                          >
                            Aprobar
                          </button>
                          <button
                            type="button"
                            disabled={busyActionId === p.id}
                            onClick={() => handleSetApproval(p.id, 'rejected')}
                            className="flex-1 rounded-full border border-[#161513]/20 bg-[#f7f2e7] px-3 py-1.5 text-xs font-semibold"
                          >
                            Rechazar
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={busyActionId === p.id}
                        onClick={() => handleStartEdit(p)}
                        className="rounded-full bg-[#161513] px-3 py-1.5 text-xs font-bold text-[#f7f2e7]"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === p.id}
                        onClick={() => handleDeleteProfile(p)}
                        className="rounded-full border border-rose-700/30 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700"
                      >
                        Eliminar
                      </button>
                      {!isPrimaryAdmin && (
                        <button
                          type="button"
                          disabled={busyActionId === p.id}
                          onClick={() =>
                            isProfileAdmin
                              ? handleRevokeAdmin(cleanEmail)
                              : handleGrantAdminForProfile(p)
                          }
                          className="rounded-full border border-[#c6a769] bg-[#f7f2e7] px-3 py-1.5 text-xs font-bold text-[#161513]"
                        >
                          {isProfileAdmin ? 'Quitar admin' : 'Hacer admin'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Pie legal ultra discreto (estilo Durga) */}
        <footer className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-2 text-[10px] text-[#7a7263]/80">
          <span>© {new Date().getFullYear()} CombatCV · CDMX</span>
          <button
            type="button"
            onClick={() => setLegalModal('privacy')}
            className="underline decoration-[#d6c7aa] underline-offset-2 hover:text-[#161513]"
          >
            Aviso de privacidad
          </button>
          <button
            type="button"
            onClick={() => setLegalModal('cookies')}
            className="underline decoration-[#d6c7aa] underline-offset-2 hover:text-[#161513]"
          >
            Aviso de cookies
          </button>
          <button
            type="button"
            onClick={() => setLegalModal('prefs')}
            className="underline decoration-[#d6c7aa] underline-offset-2 hover:text-[#161513]"
          >
            Preferencias de cookies
          </button>
        </footer>
      </main>

      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setLegalModal('')}
        >
          <div
            className="max-h-[82vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#e0d4bc] bg-[#fbf8f1] p-5 text-xs text-[#3a352c] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#e0d4bc] pb-2.5">
              <h3 className="text-sm font-black text-[#161513]">
                {legalModal === 'privacy'
                  ? 'Aviso de privacidad'
                  : legalModal === 'cookies'
                  ? 'Aviso de cookies'
                  : 'Preferencias de cookies'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal('')}
                className="rounded-full bg-[#161513] px-3 py-1 text-[10px] font-bold text-[#f3d18a]"
              >
                Cerrar
              </button>
            </div>

            {legalModal === 'privacy' && (
              <div className="mt-3 space-y-2 leading-relaxed">
                <p>
                  <strong>Responsable:</strong> CombatCV (red interclubes CDMX) · Contacto:{' '}
                  {ADMIN_EMAIL}.
                </p>
                <p>
                  <strong>Datos recabados:</strong> correo de acceso, datos de carta deportiva
                  (nombre, disciplina, récord, gimnasio y foto opcional), convocatorias y
                  solicitudes privadas de entrenamiento.
                </p>
                <p>
                  <strong>Finalidad:</strong> validar perfiles, publicar convocatorias,
                  compartir cartas y coordinar invitaciones entre socios.
                </p>
                <p>
                  <strong>Derechos ARCO:</strong> puedes solicitar acceso, rectificación,
                  cancelación o eliminación de tu cuenta y carta escribiendo a {ADMIN_EMAIL}.
                </p>
              </div>
            )}

            {legalModal === 'cookies' && (
              <div className="mt-3 space-y-2 leading-relaxed">
                <p>
                  CombatCV utiliza almacenamiento local y cookies técnicas estrictamente
                  necesarias para mantener tu sesión activa, recordar tus preferencias y
                  cargar la configuración de portada.
                </p>
                <p>
                  No vendemos datos ni usamos publicidad intrusiva. Puedes ajustar las
                  categorías opcionales en <strong>Preferencias de cookies</strong>.
                </p>
              </div>
            )}

            {legalModal === 'prefs' && (
              <div className="mt-3 space-y-3">
                <label className="flex items-start justify-between gap-3 rounded-xl border border-[#e0d4bc] bg-white p-3">
                  <div>
                    <p className="font-bold text-[#161513]">Esenciales (siempre activas)</p>
                    <p className="text-[11px] text-[#6f6758]">
                      Sesión de autenticación, seguridad y funcionamiento básico.
                    </p>
                  </div>
                  <input type="checkbox" checked disabled className="mt-1" />
                </label>

                <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#e0d4bc] bg-white p-3">
                  <div>
                    <p className="font-bold text-[#161513]">Funcionales</p>
                    <p className="text-[11px] text-[#6f6758]">
                      Respaldo local de textos de portada y ajustes de interfaz.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={cookiePrefs.functional}
                    onChange={(e) =>
                      setCookiePrefs((prev) => ({
                        ...prev,
                        functional: e.target.checked,
                      }))
                    }
                    className="mt-1"
                  />
                </label>

                <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#e0d4bc] bg-white p-3">
                  <div>
                    <p className="font-bold text-[#161513]">Métricas internas</p>
                    <p className="text-[11px] text-[#6f6758]">
                      Conteos agregados de uso dentro de la comunidad.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={cookiePrefs.analytics}
                    onChange={(e) =>
                      setCookiePrefs((prev) => ({
                        ...prev,
                        analytics: e.target.checked,
                      }))
                    }
                    className="mt-1"
                  />
                </label>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      saveCookiePrefs({ functional: false, analytics: false })
                    }
                    className="rounded-full border border-[#d6c7aa] bg-white px-3.5 py-2 text-[11px] font-bold"
                  >
                    Solo esenciales
                  </button>
                  <button
                    type="button"
                    onClick={() => saveCookiePrefs(cookiePrefs)}
                    className="rounded-full bg-[#161513] px-4 py-2 text-[11px] font-extrabold text-[#f3d18a]"
                  >
                    Guardar preferencias
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedProfile && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={closeModal}
        >
          <div
            className="max-h-[90vh] w-full max-w-md overflow-y-auto pb-[env(safe-area-inset-bottom)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full bg-[#161513] px-4 py-1.5 text-xs font-bold uppercase text-[#f7f2e7]"
              >
                Cerrar
              </button>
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

      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-[#e0d4bc] bg-[#fbf8f1]/95 px-1 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        {tabs.map((tab) => {
          const badge = getTabBadge(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-1 py-1.5 text-[10px] font-extrabold ${
                activeTab === tab.id
                  ? 'bg-[#161513] text-[#f7f2e7]'
                  : 'text-[#6f6758]'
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
