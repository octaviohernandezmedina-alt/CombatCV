import { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabaseClient';
import { BrandWordmark, ClubEmblem, SplashScreen } from './components/BrandSplash';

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

const DEFAULT_UI_COPY = {
  heroEyebrow: 'Red interclubes',
  heroTitle: 'Open mats, entrenar juntos y cartas de combate en CDMX.',
  heroSubtitle:
    'Publica convocatorias entre gimnasios, reacciona a sesiones de otros clubes, envía invitaciones privadas y gestiona tu carta validada.',
  pendingBannerText: 'Tienes invitaciones pendientes para entrenar juntos.',
};

const BASE_TABS = [
  { id: 'Inicio', label: 'Inicio' },
  { id: 'Tablero', label: 'Tablero' },
  { id: 'Comunidad', label: 'Comunidad' },
  { id: 'Encuentros', label: 'Encuentros' },
  { id: 'Mi carta', label: 'Mi carta' },
];

function getMedalLabel(level) {
  const map = {
    Principiante: 'Marfil',
    Intermedio: 'Bronce',
    Avanzado: 'Plata',
    Competidor: 'Oro',
    Profesional: 'Rainbow',
  };
  return map[level] || 'Marfil';
}

function getCardShareUrl(profileId) {
  const base = `${window.location.origin}${window.location.pathname}`;
  if (!profileId || profileId === 'preview') return base;
  return `${base}?card=${encodeURIComponent(profileId)}`;
}

function loadSavedCopy() {
  try {
    const raw = localStorage.getItem(COPY_STORAGE_KEY);
    if (!raw) return DEFAULT_UI_COPY;
    return { ...DEFAULT_UI_COPY, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_UI_COPY;
  }
}

function SubtleIcon({ kind }) {
  const cls = 'h-3.5 w-3.5 shrink-0 text-[#9c7a38]';
  if (kind === 'discipline') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M6 13V9a6 6 0 0 1 12 0v4" />
        <path d="M4 13h16v4a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-4Z" />
      </svg>
    );
  }
  if (kind === 'verified') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 3l7 3v6c0 5-3.2 8-7 9-3.8-1-7-4-7-9V6l7-3Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    );
  }
  if (kind === 'pin') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21Z" />
        <circle cx="12" cy="9.5" r="2.2" />
      </svg>
    );
  }
  if (kind === 'trophy') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
        <path d="M12 13v5M8 21h8M6 6H4a2 2 0 0 0 2 2M18 6h2a2 2 0 0 1-2 2" />
      </svg>
    );
  }
  if (kind === 'bolt') {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
      </svg>
    );
  }
  return (
    <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function AvatarBadge({ profile, size = 'md' }) {
  const initials = (profile.full_name || 'CC')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const dims = size === 'sm' ? 'h-11 w-11 text-xs' : 'h-16 w-16 text-lg';

  if (profile.photo_url) {
    return (
      <img
        src={profile.photo_url}
        alt={profile.full_name}
        className={`${dims} shrink-0 rounded-full border border-[#d6c29a] object-cover object-top`}
      />
    );
  }
  return (
    <div
      className={`${dims} flex shrink-0 items-center justify-center rounded-full border border-[#d6c29a] bg-[#faf6ee] font-black text-[#161513]`}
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
  const medal = getMedalLabel(profile.skill_level);
  const codeTag = `CC-${String(profile.id || '0000').slice(0, 4).toUpperCase()}`;
  const isApproved = profile.approval_status === 'approved';
  const isRejected = profile.approval_status === 'rejected';
  const cleanBio =
    profile.bio && profile.bio !== PENDING_BIO_DEFAULT ? profile.bio : '';
  const recordText = (profile.fight_record || DEFAULT_RECORD).trim();

  return (
    <article className="mx-auto flex min-h-[78vh] w-full max-w-md flex-col justify-between overflow-hidden rounded-[32px] border border-[#e6dcc8] bg-gradient-to-b from-[#ffffff] via-[#faf7f0] to-[#efe5d3] text-[#161513] shadow-[0_24px_60px_rgba(22,21,19,0.14)]">
      <div>
        <div className="relative overflow-hidden px-5 pt-5 pb-2">
          <div className="pointer-events-none absolute -right-14 top-4 h-72 w-72 rounded-full bg-[#c6a769]/25 blur-3xl" />
          <div className="pointer-events-none absolute -left-16 bottom-2 h-56 w-56 rounded-full bg-[#e6d7ba]/80 blur-3xl" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClubEmblem size="sm" />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4d7be] bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#5c5447]">
                <SubtleIcon kind="discipline" />
                {profile.primary_discipline || 'Combate'}
              </span>
            </div>
            <span className="rounded-full border border-[#e4d7be] bg-white/95 px-3 py-1 text-[10px] font-bold text-[#8d7443]">
              {isMine ? 'Tu carta' : codeTag}
            </span>
          </div>

          <div className="relative z-10 mt-4 grid grid-cols-[1.02fr_0.98fr] items-end gap-2">
            <div className="min-w-0 pb-5">
              <h3 className="break-words text-3xl font-black leading-[1.02] tracking-tight text-[#161513]">
                {profile.full_name}
              </h3>
              {profile.nickname && (
                <p className="mt-1 truncate text-xs font-bold text-[#9c7a38]">
                  “{profile.nickname}”
                </p>
              )}
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#e2d4b7] bg-white/95 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#7d6027]">
                <SubtleIcon kind="verified" />
                <span>{isApproved ? 'Verificado' : `Medalla ${medal}`}</span>
              </div>
              <p className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[#6f6758]">
                <span>{profile.role || 'Atleta'} ·</span>
                <SubtleIcon kind="pin" />
                <span>{profile.city_zone || 'CDMX'}</span>
              </p>
            </div>

            <div className="relative flex justify-end">
              {profile.photo_url ? (
                <img
                  src={profile.photo_url}
                  alt={profile.full_name}
                  className="h-64 w-full object-cover object-top [mask-image:linear-gradient(to_bottom,black_72%,transparent_100%)]"
                />
              ) : (
                <div className="flex h-64 w-full items-center justify-center rounded-t-[26px] bg-gradient-to-b from-white/75 to-transparent text-4xl font-black text-[#161513]/20">
                  {(profile.full_name || 'CC').slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="relative z-10 -mt-3 grid grid-cols-3 gap-2 px-4">
          <div className="rounded-2xl border border-white bg-white/95 p-3 text-center shadow-[0_8px_22px_rgba(22,21,19,0.06)]">
            <p className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#7a7263]">
              <SubtleIcon kind="trophy" />
              Récord
            </p>
            <p className="mt-1 truncate text-sm font-black text-[#161513]">
              {recordText}
            </p>
          </div>
          <div className="rounded-2xl border border-white bg-white/95 p-3 text-center shadow-[0_8px_22px_rgba(22,21,19,0.06)]">
            <p className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#7a7263]">
              <SubtleIcon kind="bolt" />
              Nivel
            </p>
            <p className="mt-1 truncate text-sm font-black text-[#9c7a38]">
              {profile.skill_level || 'Base'}
            </p>
          </div>
          <div className="rounded-2xl border border-white bg-white/95 p-3 text-center shadow-[0_8px_22px_rgba(22,21,19,0.06)]">
            <p className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#7a7263]">
              <SubtleIcon kind="users" />
              Entrenos
            </p>
            <p className="mt-1 text-sm font-black text-[#161513]">
              {requestsCount}
            </p>
          </div>
        </div>

        <div className="space-y-3 px-4 pt-3 text-xs">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-white bg-white/95 px-4 py-3 shadow-[0_6px_18px_rgba(22,21,19,0.05)]">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#b8924a]" />
              <div className="min-w-0">
                <p className="truncate font-bold text-[#161513]">
                  {profile.gym_name || profile.city_zone || 'CDMX'}
                </p>
                <p className="truncate text-[11px] text-[#6f6758]">
                  {postsCount} convocatorias
                  {profile.weight_class ? ` · ${profile.weight_class}` : ''}
                  {profile.height_cm ? ` · ${profile.height_cm} cm` : ''}
                </p>
              </div>
            </div>
            {profile.schedule_note && (
              <span className="shrink-0 rounded-full bg-[#faf6ee] px-2.5 py-1 text-[10px] font-semibold text-[#8d7443]">
                {profile.schedule_note}
              </span>
            )}
          </div>

          <div className="rounded-2xl border border-white bg-white/95 p-4 shadow-[0_6px_18px_rgba(22,21,19,0.05)]">
            <p className="text-[10px] font-black uppercase tracking-wider text-[#161513]">
              Acerca de
            </p>
            {!isApproved && (
              <p
                className={`mt-1.5 text-[11px] font-semibold ${
                  isRejected ? 'text-rose-700' : 'text-[#8d7443]'
                }`}
              >
                {isRejected
                  ? 'Perfil rechazado por administrador.'
                  : PENDING_BIO_DEFAULT}
              </p>
            )}
            <p className="mt-1 leading-relaxed text-[#4f493e]">
              {cleanBio ||
                `Disponible para entrenar juntos en ${profile.city_zone || 'CDMX'}.`}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2.5 p-4 pt-3 text-xs">
        <div className="grid grid-cols-2 gap-2.5">
          {isMine ? (
            <div className="flex items-center justify-center rounded-full border border-[#e5dac4] bg-white/90 px-3 py-2.5 font-bold uppercase text-[#6f6758]">
              Tu carta
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSparrow(profile)}
              className="rounded-full bg-[#161513] px-3 py-2.5 font-bold uppercase text-[#f3d18a]"
            >
              Entrenar juntos
            </button>
          )}
          <button
            type="button"
            onClick={() => onShare(profile)}
            className="rounded-full border border-[#e2d4b7] bg-white px-3 py-2.5 font-bold uppercase"
          >
            {copiedId === profile.id ? 'Copiada' : 'Compartir'}
          </button>
        </div>

        {canManage && (onEdit || onDelete) && (
          <div className="grid grid-cols-2 gap-2.5">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(profile)}
                className="rounded-full border border-[#e5dac4] bg-white/90 px-3 py-2 font-bold"
              >
                Editar
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(profile)}
                className="rounded-full border border-rose-700/20 bg-rose-50/95 px-3 py-2 font-bold text-rose-700"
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
  const medal = getMedalLabel(profile.skill_level);
  const recordText = (profile.fight_record || DEFAULT_RECORD).trim();

  return (
    <button
      type="button"
      onClick={() => onOpen(profile)}
      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#e5dac4] bg-white px-4 py-3 text-left transition hover:border-[#c6a769]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <AvatarBadge profile={profile} size="sm" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-bold text-[#161513]">
              {profile.full_name}
              {profile.nickname ? ` “${profile.nickname}”` : ''}
            </p>
            {isMine && (
              <span className="shrink-0 rounded-full bg-[#161513] px-2 py-0.5 text-[10px] font-bold text-[#f3d18a]">
                Tú
              </span>
            )}
          </div>
          <p className="truncate text-xs text-[#6f6758]">
            {profile.primary_discipline} · {recordText} ·{' '}
            {profile.gym_name || profile.city_zone || 'CDMX'}
          </p>
        </div>
      </div>

      <div className="hidden shrink-0 items-center gap-4 text-right text-xs sm:flex">
        <div>
          <p className="font-bold text-[#161513]">{postsCount}</p>
          <p className="text-[10px] text-[#7a7263]">Convoc.</p>
        </div>
        <div>
          <p className="font-bold text-[#161513]">{requestsCount}</p>
          <p className="text-[10px] text-[#7a7263]">Entrenos</p>
        </div>
        <span className="rounded-full bg-[#faf6ee] px-2.5 py-1 text-[11px] font-bold text-[#8d7443]">
          {medal}
        </span>
      </div>
    </button>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState('Inicio');
  const [uiCopy, setUiCopy] = useState(loadSavedCopy);
  const [copySavedNotice, setCopySavedNotice] = useState('');

  const [sessionUser, setSessionUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [authError, setAuthError] = useState('');

  const [profiles, setProfiles] = useState([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [profilesError, setProfilesError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [selectedProfile, setSelectedProfile] = useState(null);

  const [posts, setPosts] = useState([]);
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

  const [requests, setRequests] = useState([]);
  const [inboxMode, setInboxMode] = useState('received');
  const [statusFilter, setStatusFilter] = useState('Todas');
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

  const [requesterName, setRequesterName] = useState('');
  const [targetProfileId, setTargetProfileId] = useState('');
  const [requestDiscipline, setRequestDiscipline] = useState(DISCIPLINES[0]);
  const [zoneNote, setZoneNote] = useState('CDMX');
  const [requestMessage, setRequestMessage] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState('');
  const [requestError, setRequestError] = useState('');
  const [paintTick, setPaintTick] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1100);
    return () => clearTimeout(timer);
  }, []);

  const isAdmin =
    Boolean(sessionUser?.email) &&
    sessionUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const tabs = useMemo(() => {
    if (!isAdmin) return BASE_TABS;
    return [...BASE_TABS, { id: 'Admin', label: 'Admin' }];
  }, [isAdmin]);

  const myProfile = useMemo(
    () =>
      sessionUser
        ? profiles.find((p) => p.user_id === sessionUser.id) || null
        : null,
    [profiles, sessionUser]
  );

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
    const pendingProfiles = profiles.filter(
      (p) => (p.approval_status || 'pending') === 'pending'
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
    const pendingRequests = requests.filter(
      (r) => (r.status || 'Pendiente') === 'Pendiente'
    ).length;

    return {
      totalProfiles,
      approvedProfiles,
      pendingProfiles,
      photoAdoptionPct,
      withPhotoCount,
      totalPosts,
      totalReactions,
      totalRequests,
      acceptedRequests,
      pendingRequests,
    };
  }, [profiles, posts, requests]);

  function handleSaveUiCopy(e) {
    e.preventDefault();
    try {
      localStorage.setItem(COPY_STORAGE_KEY, JSON.stringify(uiCopy));
      setCopySavedNotice('Textos guardados.');
      setTimeout(() => setCopySavedNotice(''), 2500);
    } catch {
      setCopySavedNotice('No se pudieron guardar los textos.');
    }
  }

  function handleResetUiCopy() {
    setUiCopy(DEFAULT_UI_COPY);
    try {
      localStorage.removeItem(COPY_STORAGE_KEY);
    } catch {
      // ignore
    }
    setCopySavedNotice('Textos restaurados.');
    setTimeout(() => setCopySavedNotice(''), 2500);
  }

  async function loadAll() {
    setLoadingProfiles(true);
    setProfilesError('');

    const [pRes, postRes, reqRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, user_id, full_name, nickname, fight_record, role, skill_level, primary_discipline, weight_class, height_cm, gym_name, schedule_note, city_zone, photo_url, bio, approval_status')
        .order('created_at', { ascending: false }),
      supabase
        .from('activity_posts')
        .select('id, author_name, author_role, profile_id, discipline, activity_type, zone_note, content, kudos_count, club_name, event_date, level_tag, interested_count, going_count, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('sparring_requests')
        .select('id, requester_user_id, requester_name, target_profile_id, target_name, discipline, zone_note, message, status')
        .order('created_at', { ascending: false }),
    ]);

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
      document.documentElement.style.backgroundColor = '#f7f2e7';
      document.body.style.backgroundColor = '#f7f2e7';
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
      const text = `${p.full_name || ''} ${p.nickname || ''} ${p.gym_name || ''} ${p.primary_discipline || ''}`.toLowerCase();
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
      const okDisc =
        selectedDiscipline === 'Todas' || p.primary_discipline === selectedDiscipline;
      const okRole = selectedRole === 'Todos' || (p.role || 'Atleta') === selectedRole;
      const text = `${p.full_name || ''} ${p.nickname || ''} ${p.fight_record || ''} ${p.gym_name || ''} ${p.city_zone || ''} ${p.bio || ''}`.toLowerCase();
      return okDisc && okRole && (!q || text.includes(q));
    });
  }, [visibleCommunityProfiles, searchQuery, selectedDiscipline, selectedRole]);

  const receivedRequests = useMemo(() => {
    if (!sessionUser) return [];
    return requests.filter(
      (r) => myProfile && r.target_profile_id === myProfile.id
    );
  }, [requests, sessionUser, myProfile]);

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
      const { data, error } = await supabase.auth.signUp({
        email: authEmail.trim(),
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
            full_name: authEmail.trim().split('@')[0],
            fight_record: DEFAULT_RECORD,
            role: 'Atleta',
            skill_level: 'Principiante',
            primary_discipline: DISCIPLINES[0],
            city_zone: 'CDMX',
            bio: PENDING_BIO_DEFAULT,
            approval_status: 'pending',
          },
        ]);
        if (insertErr) {
          setAuthError(`Cuenta creada, pero falló el perfil: ${insertErr.message}`);
          return;
        }
        await loadAll();
      }
      setAuthMessage(
        'Tu perfil ha sido creado, ahora espera a que un administrador te valide.'
      );
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: authEmail.trim(),
        password: authPassword,
      });
      setAuthBusy(false);
      if (error) {
        setAuthError(error.message);
        return;
      }
      setAuthMessage('Sesión iniciada.');
      await loadAll();
    }
  }

  async function handleSignOut() {
    setEditingId('');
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
    setSelectedProfile(null);
    setEditingId(profile.id);
    setFullName(profile.full_name || '');
    setNickname(profile.nickname || '');
    setFightRecord(profile.fight_record || DEFAULT_RECORD);
    setRole(profile.role || ROLES[0]);
    setSkillLevel(profile.skill_level || SKILL_LEVELS[0]);
    setPrimaryDiscipline(profile.primary_discipline || DISCIPLINES[0]);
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
      setAdminNotice('Cuenta rechazada y eliminada.');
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
    setAdminNotice('Cuenta aprobada.');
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

    const payload = {
      full_name: fullName.trim(),
      nickname: nickname.trim(),
      fight_record: (fightRecord || DEFAULT_RECORD).trim() || DEFAULT_RECORD,
      role,
      skill_level: skillLevel,
      primary_discipline: primaryDiscipline,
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
        : 'Tu perfil ha sido creado, ahora espera a que un administrador te valide.'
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
        author_role: myProfile?.role || 'Atleta',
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
      setPostFeedback(error.message);
      return;
    }
    setPostClub('');
    setPostDate('');
    setPostContent('');
    setPostFeedback('Convocatoria publicada.');
    await loadAll();
  }

  async function handleReactPost(post, field) {
    const nextVal = (post[field] || 0) + 1;
    const { error } = await supabase
      .from('activity_posts')
      .update({ [field]: nextVal })
      .eq('id', post.id);
    if (error) {
      setPostFeedback(`No se pudo reaccionar: ${error.message}`);
      return;
    }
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
      setRequestError('No puedes enviarte una invitación a tu propio club.');
      setActiveTab('Encuentros');
      return;
    }

    if (hostProfile) setTargetProfileId(hostProfile.id);
    setRequestError('');
    setRequestDiscipline(post.discipline || DISCIPLINES[0]);
    setZoneNote(post.zone_note || 'CDMX');
    setRequestMessage(
      `Entrenar juntos / pase para ${post.activity_type} (${post.club_name || post.author_name})${
        post.event_date ? ` · ${post.event_date}` : ''
      }.`
    );
    setActiveTab('Encuentros');
  }

  async function handleDeletePost(post) {
    if (!isAdmin) return;
    const { error } = await supabase.from('activity_posts').delete().eq('id', post.id);
    if (error) {
      setPostFeedback(`No se pudo borrar: ${error.message}`);
      return;
    }
    await loadAll();
  }

  async function handleSendRequest(e) {
    e.preventDefault();
    setRequestError('');
    setRequestFeedback('');

    if (!sessionUser) {
      setRequestError('Inicia sesión en Mi carta para enviar invitaciones.');
      return;
    }
    const sender = (requesterName.trim() || myProfile?.full_name || '').trim();
    if (!sender) {
      setRequestError('Escribe tu nombre o club.');
      return;
    }
    const target = availableTargets.find((p) => p.id === targetProfileId);
    if (!target) {
      setRequestError('Selecciona otro club o perfil distinto.');
      return;
    }
    if (myProfile && target.id === myProfile.id) {
      setRequestError('No puedes enviarte una invitación a ti mismo.');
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
        zone_note: zoneNote.trim() || 'CDMX',
        message: requestMessage.trim(),
        status: 'Pendiente',
      },
    ]);
    setSendingRequest(false);
    if (error) {
      setRequestError(error.message);
      return;
    }
    setRequestMessage('');
    setInboxMode('sent');
    setRequestFeedback('Invitación enviada.');
    await loadAll();
  }

  async function handleUpdateRequestStatus(requestId, status) {
    setRequestError('');
    setRequestFeedback('');
    setBusyActionId(requestId);
    const { error } = await supabase
      .from('sparring_requests')
      .update({ status })
      .eq('id', requestId);
    setBusyActionId('');
    if (error) {
      setRequestError(`No se pudo actualizar: ${error.message}`);
      return;
    }
    setRequestFeedback(`Invitación ${status.toLowerCase()}.`);
    await loadAll();
  }

  function startRequestForProfile(profile) {
    if (myProfile && profile.id === myProfile.id) {
      setRequestError('No puedes enviarte una invitación a ti mismo.');
      setActiveTab('Encuentros');
      return;
    }
    setRequestError('');
    setSelectedProfile(null);
    setTargetProfileId(profile.id);
    setRequestDiscipline(profile.primary_discipline || DISCIPLINES[0]);
    setZoneNote(profile.city_zone || 'CDMX');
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

  const previewProfile = {
    id: editingId || 'preview',
    full_name: fullName.trim() || 'Tu nombre',
    nickname: nickname.trim(),
    fight_record: (fightRecord || DEFAULT_RECORD).trim() || DEFAULT_RECORD,
    role,
    skill_level: skillLevel,
    primary_discipline: primaryDiscipline,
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
    <div
      data-paint={paintTick}
      className="min-h-screen bg-gradient-to-b from-[#ffffff] via-[#faf6ee] to-[#f2eadc] pb-24 text-[#161513] md:pb-10"
    >
      {showSplash && <SplashScreen onSkip={() => setShowSplash(false)} />}

      <header className="sticky top-0 z-30 border-b border-[#e5dac4] bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => setActiveTab('Inicio')}
            className="flex shrink-0 items-center gap-2.5 text-left"
          >
            <ClubEmblem size="sm" />
            <BrandWordmark size="sm" />
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            {tabs.map((tab) => {
              const badge = getTabBadge(tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? 'bg-[#faf6ee] text-[#161513] ring-1 ring-[#d6c29a]'
                      : 'text-[#6f6758] hover:bg-[#faf6ee] hover:text-[#161513]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {badge > 0 && (
                    <span className="rounded-full bg-[#161513] px-1.5 py-0.5 text-[10px] font-bold text-[#f3d18a]">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <span className="shrink-0 rounded-full border border-[#e5dac4] bg-[#faf6ee] px-2.5 py-1 text-[11px] font-semibold text-[#6f6758]">
            {visibleCommunityProfiles.length} socios
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6">
        {sessionUser && pendingReceivedCount > 0 && activeTab !== 'Encuentros' && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#e5dac4] bg-white px-4 py-2.5 text-xs">
            <span className="font-semibold">
              {uiCopy.pendingBannerText} ({pendingReceivedCount})
            </span>
            <button
              type="button"
              onClick={() => {
                setInboxMode('received');
                setActiveTab('Encuentros');
              }}
              className="rounded-lg bg-[#161513] px-3 py-1 font-bold text-[#f3d18a]"
            >
              Ver
            </button>
          </div>
        )}

        {activeTab === 'Inicio' && (
          <section className="rounded-3xl border border-[#e5dac4] bg-gradient-to-b from-white via-[#faf6ee] to-[#f2eadc] p-6 sm:p-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9c7a38]">
              {uiCopy.heroEyebrow}
            </p>
            <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-4xl">
              {uiCopy.heroTitle}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5c5447]">
              {uiCopy.heroSubtitle}
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('Tablero')}
                className="rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]"
              >
                Ver tablero
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('Comunidad')}
                className="rounded-lg border border-[#e5dac4] bg-white px-4 py-2 text-xs font-bold"
              >
                Comunidad
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('Mi carta')}
                className="rounded-lg border border-[#d6c29a] bg-[#faf6ee] px-4 py-2 text-xs font-bold text-[#7d6027]"
              >
                {sessionUser ? 'Mi carta' : 'Iniciar sesión'}
              </button>
            </div>
          </section>
        )}

        {activeTab === 'Tablero' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#e5dac4] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#9c7a38]">
                    Convocatorias
                  </p>
                  <h2 className="text-lg font-black">Open Mat y entrenamientos</h2>
                </div>
                <select
                  value={postFilterType}
                  onChange={(e) => setPostFilterType(e.target.value)}
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="Todas">Todas</option>
                  {ACTIVITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <form onSubmit={handleCreatePost} className="mt-4 space-y-2.5">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={postClub || myProfile?.gym_name || myProfile?.full_name || ''}
                    onChange={(e) => setPostClub(e.target.value)}
                    placeholder="Club o gimnasio anfitrión"
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={postAuthor || myProfile?.full_name || ''}
                    onChange={(e) => setPostAuthor(e.target.value)}
                    placeholder="Coach o responsable"
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <select
                    value={postType}
                    onChange={(e) => setPostType(e.target.value)}
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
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
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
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
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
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
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={postZone}
                    onChange={(e) => setPostZone(e.target.value)}
                    placeholder="Zona (CDMX)"
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="Detalles del entreno, equipo o cupo..."
                  className="w-full rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                />
                {postFeedback && (
                  <p className="text-xs font-semibold text-[#8d7443]">{postFeedback}</p>
                )}
                <button
                  type="submit"
                  disabled={posting}
                  className="rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]"
                >
                  {posting ? 'Publicando...' : 'Publicar convocatoria'}
                </button>
              </form>
            </section>

            <div className="space-y-3">
              {filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="rounded-2xl border border-[#e5dac4] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold">
                        {post.club_name || post.author_name}
                      </p>
                      <p className="text-xs text-[#6f6758]">
                        {post.discipline} · {post.zone_note}
                        {post.event_date ? ` · ${post.event_date}` : ''}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#faf6ee] px-2.5 py-1 text-[11px] font-semibold text-[#8d7443]">
                      {post.activity_type}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#3a352c]">{post.content}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#ece3d1] pt-2.5 text-xs">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleReactPost(post, 'going_count')}
                        className="rounded-lg bg-[#161513] px-3 py-1 font-semibold text-[#f3d18a]"
                      >
                        Voy ({post.going_count || 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReactPost(post, 'interested_count')}
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-1 font-semibold"
                      >
                        Interesa ({post.interested_count || 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReactPost(post, 'kudos_count')}
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-1 font-semibold"
                      >
                        Apoyo ({post.kudos_count || 0})
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleInviteFromPost(post)}
                        className="rounded-lg border border-[#d6c29a] bg-white px-3 py-1 font-semibold text-[#7d6027]"
                      >
                        Invitar club
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post)}
                          className="font-semibold text-rose-700"
                        >
                          Borrar
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'Comunidad' && (
          <section className="space-y-4">
            <div className="rounded-2xl border border-[#e5dac4] bg-white p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#9c7a38]">
                Directorio
              </p>
              <h2 className="text-lg font-black">Comunidad</h2>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nombre, apodo o gym..."
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                />
                <select
                  value={selectedDiscipline}
                  onChange={(e) => setSelectedDiscipline(e.target.value)}
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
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
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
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
              <p className="text-sm text-[#6f6758]">Cargando socios...</p>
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
            <section className="rounded-2xl border border-[#e5dac4] bg-white p-5">
              <h2 className="text-lg font-black">Invitar a entrenar juntos</h2>
              {!sessionUser ? (
                <p className="mt-2 text-sm text-[#6f6758]">
                  Inicia sesión en <strong>Mi carta</strong> para enviar invitaciones.
                </p>
              ) : availableTargets.length === 0 ? (
                <p className="mt-2 text-sm text-[#6f6758]">
                  No hay otros perfiles aprobados disponibles todavía.
                </p>
              ) : (
                <form onSubmit={handleSendRequest} className="mt-3 space-y-2.5">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      value={requesterName || myProfile?.full_name || ''}
                      onChange={(e) => setRequesterName(e.target.value)}
                      placeholder="Tu nombre o club"
                      className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    />
                    <select
                      value={targetProfileId}
                      onChange={(e) => setTargetProfileId(e.target.value)}
                      className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    >
                      {availableTargets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name} ({p.primary_discipline})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <select
                      value={requestDiscipline}
                      onChange={(e) => setRequestDiscipline(e.target.value)}
                      className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    >
                      {DISCIPLINES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={zoneNote}
                      onChange={(e) => setZoneNote(e.target.value)}
                      placeholder="Zona o gimnasio"
                      className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    placeholder="Mensaje..."
                    className="w-full rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                  />
                  {requestError && (
                    <p className="text-xs font-semibold text-rose-700">{requestError}</p>
                  )}
                  {requestFeedback && (
                    <p className="text-xs font-semibold text-emerald-700">
                      {requestFeedback}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={sendingRequest}
                    className="rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]"
                  >
                    {sendingRequest ? 'Enviando...' : 'Enviar invitación'}
                  </button>
                </form>
              )}
            </section>

            <section className="rounded-2xl border border-[#e5dac4] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setInboxMode('received')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      inboxMode === 'received'
                        ? 'bg-[#161513] text-[#f3d18a]'
                        : 'bg-[#faf6ee] text-[#6f6758]'
                    }`}
                  >
                    Recibidas ({receivedRequests.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setInboxMode('sent')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      inboxMode === 'sent'
                        ? 'bg-[#161513] text-[#f3d18a]'
                        : 'bg-[#faf6ee] text-[#6f6758]'
                    }`}
                  >
                    Enviadas ({sentRequests.length})
                  </button>
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="Todas">Todas</option>
                  {REQUEST_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <ul className="mt-3 space-y-2.5">
                {filteredRequests.map((req) => {
                  const status = req.status || 'Pendiente';
                  return (
                    <li
                      key={req.id}
                      className="rounded-xl border border-[#ece3d1] bg-[#fcfaf5] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold">
                          {inboxMode === 'received'
                            ? `De: ${req.requester_name}`
                            : `Para: ${req.target_name}`}
                        </p>
                        <span className="rounded-full bg-[#161513] px-2.5 py-0.5 text-[10px] font-bold text-[#f3d18a]">
                          {status}
                        </span>
                      </div>
                      <p className="text-xs text-[#6f6758]">
                        {req.discipline} · {req.zone_note || 'CDMX'}
                      </p>
                      {req.message && (
                        <p className="mt-1 text-xs text-[#3a352c]">{req.message}</p>
                      )}
                      {inboxMode === 'received' && status === 'Pendiente' && (
                        <div className="mt-2.5 flex gap-2">
                          <button
                            type="button"
                            disabled={busyActionId === req.id}
                            onClick={() => handleUpdateRequestStatus(req.id, 'Aceptada')}
                            className="rounded-lg bg-[#161513] px-3 py-1.5 text-xs font-bold text-[#f3d18a]"
                          >
                            Aceptar
                          </button>
                          <button
                            type="button"
                            disabled={busyActionId === req.id}
                            onClick={() => handleUpdateRequestStatus(req.id, 'Declinada')}
                            className="rounded-lg border border-[#e5dac4] bg-white px-3 py-1.5 text-xs font-semibold"
                          >
                            Declinar
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        )}

        {activeTab === 'Mi carta' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#e5dac4] bg-white p-5">
              {!sessionUser ? (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
                        authMode === 'login'
                          ? 'bg-[#161513] text-[#f3d18a]'
                          : 'bg-[#faf6ee] text-[#6f6758]'
                      }`}
                    >
                      Entrar
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode('register')}
                      className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
                        authMode === 'register'
                          ? 'bg-[#161513] text-[#f3d18a]'
                          : 'bg-[#faf6ee] text-[#6f6758]'
                      }`}
                    >
                      Registrarse
                    </button>
                  </div>
                  <form onSubmit={handleAuthSubmit} className="space-y-2.5">
                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="w-full rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    />
                    <input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Contraseña (mín. 6)"
                      className="w-full rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]"
                    >
                      {authBusy
                        ? 'Procesando...'
                        : authMode === 'register'
                        ? 'Crear cuenta'
                        : 'Entrar'}
                    </button>
                  </form>
                  {authError && (
                    <p className="text-xs font-semibold text-rose-700">{authError}</p>
                  )}
                  {authMessage && (
                    <p className="text-xs font-semibold text-emerald-700">
                      {authMessage}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold">{sessionUser.email}</p>
                    <p className="text-xs text-[#6f6758]">
                      {isAdmin
                        ? 'Administrador General activo'
                        : myProfile?.approval_status === 'approved'
                        ? 'Perfil aprobado'
                        : PENDING_BIO_DEFAULT}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {myProfile && !editingId && (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(myProfile)}
                        className="rounded-lg bg-[#161513] px-3.5 py-2 text-xs font-bold text-[#f3d18a]"
                      >
                        Editar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3.5 py-2 text-xs font-semibold"
                    >
                      Salir
                    </button>
                  </div>
                </div>
              )}
            </section>

            {sessionUser && (editingId || !myProfile || isAdmin) && (
              <div className="grid gap-5 lg:grid-cols-[1fr_1.05fr]">
                <section className="rounded-2xl border border-[#e5dac4] bg-white p-5">
                  <h2 className="text-base font-black">
                    {editingId ? 'Editar carta' : 'Completar mi carta'}
                  </h2>
                  <form onSubmit={handleSaveProfile} className="mt-3 space-y-2.5">
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Nombre completo"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        placeholder="Apodo"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={fightRecord}
                        onChange={(e) => setFightRecord(e.target.value)}
                        placeholder="0 - 0 - 0"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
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
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      >
                        {SKILL_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <select
                        value={primaryDiscipline}
                        onChange={(e) => setPrimaryDiscipline(e.target.value)}
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      >
                        {DISCIPLINES.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={weightClass}
                        onChange={(e) => setWeightClass(e.target.value)}
                        placeholder="Peso"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={heightCm}
                        onChange={(e) => setHeightCm(e.target.value)}
                        placeholder="Estatura (cm)"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        value={gymName}
                        onChange={(e) => setGymName(e.target.value)}
                        placeholder="Gimnasio"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={scheduleNote}
                        onChange={(e) => setScheduleNote(e.target.value)}
                        placeholder="Horarios"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={cityZone}
                        onChange={(e) => setCityZone(e.target.value)}
                        placeholder="Zona (CDMX)"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="space-y-2 rounded-lg border border-[#e5dac4] bg-[#faf6ee] p-3">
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
                        placeholder="O URL de foto"
                        className="w-full rounded-lg border border-[#e5dac4] bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Bio y disponibilidad..."
                      className="w-full rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    />
                    {saveError && (
                      <p className="text-xs font-semibold text-rose-700">{saveError}</p>
                    )}
                    {saveMessage && (
                      <p className="text-xs font-semibold text-emerald-700">
                        {saveMessage}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={saving || uploadingPhoto}
                      className="rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]"
                    >
                      {uploadingPhoto
                        ? 'Subiendo foto...'
                        : saving
                        ? 'Guardando...'
                        : editingId
                        ? 'Actualizar carta'
                        : 'Guardar carta'}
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
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9c7a38]">
                  Administración
                </p>
                <h1 className="text-2xl font-black">Panel de control</h1>
                <p className="text-xs text-[#6f6758]">
                  {pendingCount} pendientes · {noPhotoCount} sin foto · {profiles.length} socios
                </p>
              </div>
              <button
                type="button"
                onClick={loadAll}
                className="rounded-lg border border-[#e5dac4] bg-white px-3.5 py-2 text-xs font-semibold"
              >
                Actualizar
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#e5dac4] bg-white p-4">
                <p className="text-[11px] text-[#7a7263]">Cartas</p>
                <p className="mt-1 text-2xl font-black">{adminAnalytics.totalProfiles}</p>
                <p className="text-[11px] text-[#6f6758]">
                  {adminAnalytics.approvedProfiles} aprobadas
                </p>
              </div>
              <div className="rounded-xl border border-[#e5dac4] bg-white p-4">
                <p className="text-[11px] text-[#7a7263]">Con foto</p>
                <p className="mt-1 text-2xl font-black">{adminAnalytics.photoAdoptionPct}%</p>
                <p className="text-[11px] text-[#6f6758]">
                  {adminAnalytics.withPhotoCount} registros
                </p>
              </div>
              <div className="rounded-xl border border-[#e5dac4] bg-white p-4">
                <p className="text-[11px] text-[#7a7263]">Tablero</p>
                <p className="mt-1 text-2xl font-black">{adminAnalytics.totalPosts}</p>
                <p className="text-[11px] text-[#6f6758]">
                  {adminAnalytics.totalReactions} reacciones
                </p>
              </div>
              <div className="rounded-xl border border-[#e5dac4] bg-white p-4">
                <p className="text-[11px] text-[#7a7263]">Entrenos</p>
                <p className="mt-1 text-2xl font-black">{adminAnalytics.totalRequests}</p>
                <p className="text-[11px] text-[#6f6758]">
                  {adminAnalytics.acceptedRequests} aceptados
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSaveUiCopy}
              className="space-y-2.5 rounded-2xl border border-[#e5dac4] bg-white p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-black">Textos de portada</h2>
                {copySavedNotice && (
                  <span className="text-xs font-semibold text-[#8d7443]">
                    {copySavedNotice}
                  </span>
                )}
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={uiCopy.heroEyebrow}
                  onChange={(e) =>
                    setUiCopy((prev) => ({ ...prev, heroEyebrow: e.target.value }))
                  }
                  placeholder="Etiqueta superior"
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={uiCopy.pendingBannerText}
                  onChange={(e) =>
                    setUiCopy((prev) => ({
                      ...prev,
                      pendingBannerText: e.target.value,
                    }))
                  }
                  placeholder="Aviso de invitaciones"
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-xs"
                />
              </div>
              <input
                type="text"
                value={uiCopy.heroTitle}
                onChange={(e) =>
                  setUiCopy((prev) => ({ ...prev, heroTitle: e.target.value }))
                }
                placeholder="Título principal"
                className="w-full rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm font-semibold"
              />
              <textarea
                rows={2}
                value={uiCopy.heroSubtitle}
                onChange={(e) =>
                  setUiCopy((prev) => ({ ...prev, heroSubtitle: e.target.value }))
                }
                placeholder="Descripción"
                className="w-full rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]"
                >
                  Guardar textos
                </button>
                <button
                  type="button"
                  onClick={handleResetUiCopy}
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-xs font-semibold"
                >
                  Restaurar
                </button>
              </div>
            </form>

            <div className="rounded-2xl border border-[#e5dac4] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-black">Todos los socios</h2>
                {adminNotice && (
                  <span className="text-xs font-semibold text-[#8d7443]">
                    {adminNotice}
                  </span>
                )}
              </div>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-[1fr_200px]">
                <input
                  type="text"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Buscar por nombre, apodo o gimnasio..."
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                />
                <select
                  value={adminFilter}
                  onChange={(e) => setAdminFilter(e.target.value)}
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                >
                  <option value="all">Todos los estados</option>
                  <option value="pending">Pendientes</option>
                  <option value="approved">Aprobados</option>
                  <option value="rejected">Rechazados</option>
                  <option value="no_photo">Sin foto ({noPhotoCount})</option>
                </select>
              </div>

              <div className="mt-4 divide-y divide-[#ece3d1]">
                {adminFilteredProfiles.map((p) => {
                  const isApproved = p.approval_status === 'approved';
                  return (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <AvatarBadge profile={p} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{p.full_name}</p>
                          <p className="truncate text-xs text-[#6f6758]">
                            {p.role} · {p.primary_discipline} ·{' '}
                            {p.fight_record || DEFAULT_RECORD}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                          {(p.approval_status || 'pending').toUpperCase()}
                        </span>
                        {!isApproved && (
                          <>
                            <button
                              type="button"
                              disabled={busyActionId === p.id}
                              onClick={() => handleSetApproval(p.id, 'approved')}
                              className="rounded-lg bg-emerald-700 px-3 py-1 text-xs font-bold text-white"
                            >
                              Aprobar
                            </button>
                            <button
                              type="button"
                              disabled={busyActionId === p.id}
                              onClick={() => handleSetApproval(p.id, 'rejected')}
                              className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-1 text-xs font-semibold"
                            >
                              Rechazar
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          disabled={busyActionId === p.id}
                          onClick={() => handleStartEdit(p)}
                          className="rounded-lg border border-[#e5dac4] bg-white px-3 py-1 text-xs font-semibold"
                        >
                          Ver / Editar
                        </button>
                        <button
                          type="button"
                          disabled={busyActionId === p.id}
                          onClick={() => handleDeleteProfile(p)}
                          className="rounded-lg border border-rose-700/25 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700"
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>

      {selectedProfile && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={closeModal}
        >
          <div
            className="max-h-[96vh] w-full max-w-md overflow-y-auto [scrollbar-width:none] pb-[env(safe-area-inset-bottom)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full bg-[#161513] px-4 py-1.5 text-xs font-bold text-[#f3d18a]"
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

      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-[#e5dac4] bg-white/95 px-1 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        {tabs.map((tab) => {
          const badge = getTabBadge(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex min-w-0 flex-1 flex-col items-center justify-center rounded-lg px-1 py-1.5 text-[10px] font-bold ${
                activeTab === tab.id
                  ? 'bg-[#faf6ee] text-[#161513] ring-1 ring-[#d6c29a]'
                  : 'text-[#6f6758]'
              }`}
            >
              <span className="truncate">{tab.label}</span>
              {badge > 0 && (
                <span className="absolute right-1.5 top-1 rounded-full bg-[#161513] px-1 text-[9px] font-bold text-[#f3d18a]">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}import { useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabaseClient';
import { BrandWordmark, ClubEmblem, SplashScreen } from './components/BrandSplash';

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

const DEFAULT_UI_COPY = {
  heroEyebrow: 'Red interclubes',
  heroTitle: 'Open mats, entrenar juntos y cartas de combate en CDMX.',
  heroSubtitle:
    'Publica convocatorias entre gimnasios, reacciona a sesiones de otros clubes, envía invitaciones privadas y gestiona tu carta validada.',
  pendingBannerText: 'Tienes invitaciones pendientes para entrenar juntos.',
};

const BASE_TABS = [
  { id: 'Inicio', label: 'Inicio' },
  { id: 'Tablero', label: 'Tablero' },
  { id: 'Comunidad', label: 'Comunidad' },
  { id: 'Encuentros', label: 'Encuentros' },
  { id: 'Mi carta', label: 'Mi carta' },
];

function getMedalLabel(level) {
  const map = {
    Principiante: 'Marfil',
    Intermedio: 'Bronce',
    Avanzado: 'Plata',
    Competidor: 'Oro',
    Profesional: 'Rainbow',
  };
  return map[level] || 'Marfil';
}

function getCardShareUrl(profileId) {
  const base = `${window.location.origin}${window.location.pathname}`;
  if (!profileId || profileId === 'preview') return base;
  return `${base}?card=${encodeURIComponent(profileId)}`;
}

function loadSavedCopy() {
  try {
    const raw = localStorage.getItem(COPY_STORAGE_KEY);
    if (!raw) return DEFAULT_UI_COPY;
    return { ...DEFAULT_UI_COPY, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_UI_COPY;
  }
}

function SubtleIcon({ kind, className = 'h-4 w-4 shrink-0' }) {
  const props = {
    className,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.7',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  switch (kind) {
    case 'Inicio':
      return (
        <svg {...props}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5.5 9.5V20h13V9.5" />
        </svg>
      );
    case 'Tablero':
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
          <path d="M8 9.5h8M8 13.5h5" />
        </svg>
      );
    case 'Comunidad':
      return (
        <svg {...props}>
          <circle cx="9" cy="8.5" r="3" />
          <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
          <circle cx="17" cy="9.5" r="2.2" />
          <path d="M16 19a4.5 4.5 0 0 1 4.5-4.5" />
        </svg>
      );
    case 'Encuentros':
      return (
        <svg {...props}>
          <path d="M7 8h11l-3-3" />
          <path d="M17 16H6l3 3" />
        </svg>
      );
    case 'Mi carta':
      return (
        <svg {...props}>
          <rect x="3.5" y="5" width="17" height="14" rx="2" />
          <circle cx="9" cy="12" r="2" />
          <path d="M13.5 10h4M13.5 14h4" />
        </svg>
      );
    case 'Admin':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      );
    case 'verified':
      return (
        <svg {...props}>
          <path d="M12 3l7 3v6c0 5-3.2 8-7 9-3.8-1-7-4-7-9V6l7-3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'pin':
      return (
        <svg {...props}>
          <path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21Z" />
          <circle cx="12" cy="9.5" r="2.2" />
        </svg>
      );
    case 'trophy':
      return (
        <svg {...props}>
          <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
          <path d="M12 13v5M8 21h8M6 6H4a2 2 0 0 0 2 2M18 6h2a2 2 0 0 1-2 2" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...props}>
          <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
        </svg>
      );
    case 'share':
      return (
        <svg {...props}>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
  }
}

function AvatarBadge({ profile, size = 'md' }) {
  const initials = (profile.full_name || 'CC')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const dims = size === 'sm' ? 'h-11 w-11 text-xs' : 'h-16 w-16 text-lg';

  if (profile.photo_url) {
    return (
      <img
        src={profile.photo_url}
        alt={profile.full_name}
        className={`${dims} shrink-0 rounded-full border border-[#d6c29a] object-cover object-top`}
      />
    );
  }
  return (
    <div
      className={`${dims} flex shrink-0 items-center justify-center rounded-full border border-[#d6c29a] bg-[#faf6ee] font-black text-[#161513]`}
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
  const medal = getMedalLabel(profile.skill_level);
  const codeTag = `CC-${String(profile.id || '0000').slice(0, 4).toUpperCase()}`;
  const isApproved = profile.approval_status === 'approved';
  const isRejected = profile.approval_status === 'rejected';
  const cleanBio =
    profile.bio && profile.bio !== PENDING_BIO_DEFAULT ? profile.bio : '';
  const recordText = (profile.fight_record || DEFAULT_RECORD).trim();

  return (
    <article className="mx-auto flex min-h-[82vh] w-full max-w-md flex-col justify-between overflow-hidden rounded-[32px] border border-[#e6dcc8] bg-gradient-to-b from-[#ffffff] via-[#faf7f0] to-[#efe5d3] text-[#161513] shadow-[0_24px_60px_rgba(22,21,19,0.14)]">
      <div>
        <div className="relative overflow-hidden px-5 pt-5 pb-2">
          <div className="pointer-events-none absolute -right-14 top-4 h-72 w-72 rounded-full bg-[#c6a769]/25 blur-3xl" />
          <div className="pointer-events-none absolute -left-16 bottom-2 h-56 w-56 rounded-full bg-[#e6d7ba]/80 blur-3xl" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClubEmblem size="sm" />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e4d7be] bg-white/95 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#5c5447]">
                <SubtleIcon kind="Comunidad" className="h-3.5 w-3.5 text-[#9c7a38]" />
                {profile.primary_discipline || 'Combate'}
              </span>
            </div>
            <span className="rounded-full border border-[#e4d7be] bg-white/95 px-3 py-1 text-[10px] font-bold text-[#8d7443]">
              {isMine ? 'Tu carta' : codeTag}
            </span>
          </div>

          <div className="relative z-10 mt-4 grid grid-cols-[1.02fr_0.98fr] items-end gap-2">
            <div className="min-w-0 pb-5">
              <h3 className="break-words text-3xl font-black leading-[1.02] tracking-tight text-[#161513]">
                {profile.full_name}
              </h3>
              {profile.nickname && (
                <p className="mt-1 truncate text-xs font-bold text-[#9c7a38]">
                  “{profile.nickname}”
                </p>
              )}
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#e2d4b7] bg-white/95 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#7d6027]">
                <SubtleIcon kind="verified" className="h-3.5 w-3.5 text-[#9c7a38]" />
                <span>{isApproved ? 'Verificado' : `Medalla ${medal}`}</span>
              </div>
              <p className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[#6f6758]">
                <span>{profile.role || 'Atleta'} ·</span>
                <SubtleIcon kind="pin" className="h-3.5 w-3.5 text-[#9c7a38]" />
                <span>{profile.city_zone || 'CDMX'}</span>
              </p>
            </div>

            <div className="relative flex justify-end overflow-hidden rounded-t-[26px]">
              {profile.photo_url ? (
                <>
                  <img
                    src={profile.photo_url}
                    alt={profile.full_name}
                    className="h-64 w-full object-cover object-top"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#faf7f0] via-[#faf7f0]/75 to-transparent" />
                </>
              ) : (
                <div className="flex h-64 w-full items-center justify-center bg-gradient-to-b from-white/75 to-transparent text-4xl font-black text-[#161513]/20">
                  {(profile.full_name || 'CC').slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="relative z-10 -mt-3 grid grid-cols-3 gap-2 px-4">
          <div className="rounded-2xl border border-white bg-white/95 p-3 text-center shadow-[0_8px_22px_rgba(22,21,19,0.06)]">
            <p className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#7a7263]">
              <SubtleIcon kind="trophy" className="h-3.5 w-3.5 text-[#9c7a38]" />
              Récord
            </p>
            <p className="mt-1 truncate text-sm font-black text-[#161513]">
              {recordText}
            </p>
          </div>
          <div className="rounded-2xl border border-white bg-white/95 p-3 text-center shadow-[0_8px_22px_rgba(22,21,19,0.06)]">
            <p className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#7a7263]">
              <SubtleIcon kind="bolt" className="h-3.5 w-3.5 text-[#9c7a38]" />
              Nivel
            </p>
            <p className="mt-1 truncate text-sm font-black text-[#9c7a38]">
              {profile.skill_level || 'Base'}
            </p>
          </div>
          <div className="rounded-2xl border border-white bg-white/95 p-3 text-center shadow-[0_8px_22px_rgba(22,21,19,0.06)]">
            <p className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#7a7263]">
              <SubtleIcon kind="Encuentros" className="h-3.5 w-3.5 text-[#9c7a38]" />
              Entrenos
            </p>
            <p className="mt-1 text-sm font-black text-[#161513]">
              {requestsCount}
            </p>
          </div>
        </div>

        <div className="space-y-3 px-4 pt-3 text-xs">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-white bg-white/95 px-4 py-3 shadow-[0_6px_18px_rgba(22,21,19,0.05)]">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#b8924a]" />
              <div className="min-w-0">
                <p className="truncate font-bold text-[#161513]">
                  {profile.gym_name || profile.city_zone || 'CDMX'}
                </p>
                <p className="truncate text-[11px] text-[#6f6758]">
                  {postsCount} convocatorias
                  {profile.weight_class ? ` · ${profile.weight_class}` : ''}
                  {profile.height_cm ? ` · ${profile.height_cm} cm` : ''}
                </p>
              </div>
            </div>
            {profile.schedule_note && (
              <span className="shrink-0 rounded-full bg-[#faf6ee] px-2.5 py-1 text-[10px] font-semibold text-[#8d7443]">
                {profile.schedule_note}
              </span>
            )}
          </div>

          <div className="rounded-2xl border border-white bg-white/95 p-4 shadow-[0_6px_18px_rgba(22,21,19,0.05)]">
            <p className="text-[10px] font-black uppercase tracking-wider text-[#161513]">
              Acerca de
            </p>
            {!isApproved && (
              <p
                className={`mt-1.5 text-[11px] font-semibold ${
                  isRejected ? 'text-rose-700' : 'text-[#8d7443]'
                }`}
              >
                {isRejected
                  ? 'Perfil rechazado por administrador.'
                  : PENDING_BIO_DEFAULT}
              </p>
            )}
            <p className="mt-1 leading-relaxed text-[#4f493e]">
              {cleanBio ||
                `Disponible para entrenar juntos en ${profile.city_zone || 'CDMX'}.`}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2.5 p-4 pt-3 text-xs">
        <div className="grid grid-cols-2 gap-2.5">
          {isMine ? (
            <div className="flex items-center justify-center gap-1.5 rounded-full border border-[#e5dac4] bg-white/90 px-3 py-2.5 font-bold uppercase text-[#6f6758]">
              <SubtleIcon kind="Mi carta" className="h-3.5 w-3.5 text-[#9c7a38]" />
              Tu carta
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSparrow(profile)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#161513] px-3 py-2.5 font-bold uppercase text-[#f3d18a]"
            >
              <SubtleIcon kind="Encuentros" className="h-3.5 w-3.5 text-[#f3d18a]" />
              Entrenar juntos
            </button>
          )}
          <button
            type="button"
            onClick={() => onShare(profile)}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#e2d4b7] bg-white px-3 py-2.5 font-bold uppercase"
          >
            <SubtleIcon kind="share" className="h-3.5 w-3.5 text-[#9c7a38]" />
            {copiedId === profile.id ? 'Copiada' : 'Compartir'}
          </button>
        </div>

        {canManage && (onEdit || onDelete) && (
          <div className="grid grid-cols-2 gap-2.5">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(profile)}
                className="rounded-full border border-[#e5dac4] bg-white/90 px-3 py-2 font-bold"
              >
                Editar
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(profile)}
                className="rounded-full border border-rose-700/20 bg-rose-50/95 px-3 py-2 font-bold text-rose-700"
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
  const medal = getMedalLabel(profile.skill_level);
  const recordText = (profile.fight_record || DEFAULT_RECORD).trim();

  return (
    <button
      type="button"
      onClick={() => onOpen(profile)}
      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#e5dac4] bg-white px-4 py-3 text-left transition hover:border-[#c6a769]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <AvatarBadge profile={profile} size="sm" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-bold text-[#161513]">
              {profile.full_name}
              {profile.nickname ? ` “${profile.nickname}”` : ''}
            </p>
            {isMine && (
              <span className="shrink-0 rounded-full bg-[#161513] px-2 py-0.5 text-[10px] font-bold text-[#f3d18a]">
                Tú
              </span>
            )}
          </div>
          <p className="truncate text-xs text-[#6f6758]">
            {profile.primary_discipline} · {recordText} ·{' '}
            {profile.gym_name || profile.city_zone || 'CDMX'}
          </p>
        </div>
      </div>

      <div className="hidden shrink-0 items-center gap-4 text-right text-xs sm:flex">
        <div>
          <p className="font-bold text-[#161513]">{postsCount}</p>
          <p className="text-[10px] text-[#7a7263]">Convoc.</p>
        </div>
        <div>
          <p className="font-bold text-[#161513]">{requestsCount}</p>
          <p className="text-[10px] text-[#7a7263]">Entrenos</p>
        </div>
        <span className="rounded-full bg-[#faf6ee] px-2.5 py-1 text-[11px] font-bold text-[#8d7443]">
          {medal}
        </span>
      </div>
    </button>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState('Inicio');
  const [uiCopy, setUiCopy] = useState(loadSavedCopy);
  const [copySavedNotice, setCopySavedNotice] = useState('');

  const [sessionUser, setSessionUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [authError, setAuthError] = useState('');

  const [profiles, setProfiles] = useState([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [profilesError, setProfilesError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [selectedProfile, setSelectedProfile] = useState(null);

  const [posts, setPosts] = useState([]);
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

  const [requests, setRequests] = useState([]);
  const [inboxMode, setInboxMode] = useState('received');
  const [statusFilter, setStatusFilter] = useState('Todas');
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

  const [requesterName, setRequesterName] = useState('');
  const [targetProfileId, setTargetProfileId] = useState('');
  const [requestDiscipline, setRequestDiscipline] = useState(DISCIPLINES[0]);
  const [zoneNote, setZoneNote] = useState('CDMX');
  const [requestMessage, setRequestMessage] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState('');
  const [requestError, setRequestError] = useState('');
  const [paintTick, setPaintTick] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1100);
    return () => clearTimeout(timer);
  }, []);

  const isAdmin =
    Boolean(sessionUser?.email) &&
    sessionUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const tabs = useMemo(() => {
    if (!isAdmin) return BASE_TABS;
    return [...BASE_TABS, { id: 'Admin', label: 'Admin' }];
  }, [isAdmin]);

  const myProfile = useMemo(
    () =>
      sessionUser
        ? profiles.find((p) => p.user_id === sessionUser.id) || null
        : null,
    [profiles, sessionUser]
  );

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
    const pendingProfiles = profiles.filter(
      (p) => (p.approval_status || 'pending') === 'pending'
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
    const pendingRequests = requests.filter(
      (r) => (r.status || 'Pendiente') === 'Pendiente'
    ).length;

    return {
      totalProfiles,
      approvedProfiles,
      pendingProfiles,
      photoAdoptionPct,
      withPhotoCount,
      totalPosts,
      totalReactions,
      totalRequests,
      acceptedRequests,
      pendingRequests,
    };
  }, [profiles, posts, requests]);

  function handleSaveUiCopy(e) {
    e.preventDefault();
    try {
      localStorage.setItem(COPY_STORAGE_KEY, JSON.stringify(uiCopy));
      setCopySavedNotice('Textos guardados.');
      setTimeout(() => setCopySavedNotice(''), 2500);
    } catch {
      setCopySavedNotice('No se pudieron guardar los textos.');
    }
  }

  function handleResetUiCopy() {
    setUiCopy(DEFAULT_UI_COPY);
    try {
      localStorage.removeItem(COPY_STORAGE_KEY);
    } catch {
      // ignore
    }
    setCopySavedNotice('Textos restaurados.');
    setTimeout(() => setCopySavedNotice(''), 2500);
  }

  async function loadAll() {
    setLoadingProfiles(true);
    setProfilesError('');

    const [pRes, postRes, reqRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, user_id, full_name, nickname, fight_record, role, skill_level, primary_discipline, weight_class, height_cm, gym_name, schedule_note, city_zone, photo_url, bio, approval_status')
        .order('created_at', { ascending: false }),
      supabase
        .from('activity_posts')
        .select('id, author_name, author_role, profile_id, discipline, activity_type, zone_note, content, kudos_count, club_name, event_date, level_tag, interested_count, going_count, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('sparring_requests')
        .select('id, requester_user_id, requester_name, target_profile_id, target_name, discipline, zone_note, message, status')
        .order('created_at', { ascending: false }),
    ]);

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
      document.documentElement.style.backgroundColor = '#f7f2e7';
      document.body.style.backgroundColor = '#f7f2e7';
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
      const text = `${p.full_name || ''} ${p.nickname || ''} ${p.gym_name || ''} ${p.primary_discipline || ''}`.toLowerCase();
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
      const okDisc =
        selectedDiscipline === 'Todas' || p.primary_discipline === selectedDiscipline;
      const okRole = selectedRole === 'Todos' || (p.role || 'Atleta') === selectedRole;
      const text = `${p.full_name || ''} ${p.nickname || ''} ${p.fight_record || ''} ${p.gym_name || ''} ${p.city_zone || ''} ${p.bio || ''}`.toLowerCase();
      return okDisc && okRole && (!q || text.includes(q));
    });
  }, [visibleCommunityProfiles, searchQuery, selectedDiscipline, selectedRole]);

  const receivedRequests = useMemo(() => {
    if (!sessionUser) return [];
    return requests.filter(
      (r) => myProfile && r.target_profile_id === myProfile.id
    );
  }, [requests, sessionUser, myProfile]);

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
      const { data, error } = await supabase.auth.signUp({
        email: authEmail.trim(),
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
            full_name: authEmail.trim().split('@')[0],
            fight_record: DEFAULT_RECORD,
            role: 'Atleta',
            skill_level: 'Principiante',
            primary_discipline: DISCIPLINES[0],
            city_zone: 'CDMX',
            bio: PENDING_BIO_DEFAULT,
            approval_status: 'pending',
          },
        ]);
        if (insertErr) {
          setAuthError(`Cuenta creada, pero falló el perfil: ${insertErr.message}`);
          return;
        }
        await loadAll();
      }
      setAuthMessage(
        'Tu perfil ha sido creado, ahora espera a que un administrador te valide.'
      );
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: authEmail.trim(),
        password: authPassword,
      });
      setAuthBusy(false);
      if (error) {
        setAuthError(error.message);
        return;
      }
      setAuthMessage('Sesión iniciada.');
      await loadAll();
    }
  }

  async function handleSignOut() {
    setEditingId('');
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
    setSelectedProfile(null);
    setEditingId(profile.id);
    setFullName(profile.full_name || '');
    setNickname(profile.nickname || '');
    setFightRecord(profile.fight_record || DEFAULT_RECORD);
    setRole(profile.role || ROLES[0]);
    setSkillLevel(profile.skill_level || SKILL_LEVELS[0]);
    setPrimaryDiscipline(profile.primary_discipline || DISCIPLINES[0]);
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
      if (editingId === profile.id) resetProfileForm();
      setAdminNotice('Cuenta rechazada y eliminada.');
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
    setAdminNotice('Cuenta aprobada.');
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

    const payload = {
      full_name: fullName.trim(),
      nickname: nickname.trim(),
      fight_record: (fightRecord || DEFAULT_RECORD).trim() || DEFAULT_RECORD,
      role,
      skill_level: skillLevel,
      primary_discipline: primaryDiscipline,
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
        : 'Tu perfil ha sido creado, ahora espera a que un administrador te valide.'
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
        author_role: myProfile?.role || 'Atleta',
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
      setPostFeedback(error.message);
      return;
    }
    setPostClub('');
    setPostDate('');
    setPostContent('');
    setPostFeedback('Convocatoria publicada.');
    await loadAll();
  }

  async function handleReactPost(post, field) {
    const nextVal = (post[field] || 0) + 1;
    const { error } = await supabase
      .from('activity_posts')
      .update({ [field]: nextVal })
      .eq('id', post.id);
    if (error) {
      setPostFeedback(`No se pudo reaccionar: ${error.message}`);
      return;
    }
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
      setRequestError('No puedes enviarte una invitación a tu propio club.');
      setActiveTab('Encuentros');
      return;
    }

    if (hostProfile) setTargetProfileId(hostProfile.id);
    setRequestError('');
    setRequestDiscipline(post.discipline || DISCIPLINES[0]);
    setZoneNote(post.zone_note || 'CDMX');
    setRequestMessage(
      `Entrenar juntos / pase para ${post.activity_type} (${post.club_name || post.author_name})${
        post.event_date ? ` · ${post.event_date}` : ''
      }.`
    );
    setActiveTab('Encuentros');
  }

  async function handleDeletePost(post) {
    if (!isAdmin) return;
    const { error } = await supabase.from('activity_posts').delete().eq('id', post.id);
    if (error) {
      setPostFeedback(`No se pudo borrar: ${error.message}`);
      return;
    }
    await loadAll();
  }

  async function handleSendRequest(e) {
    e.preventDefault();
    setRequestError('');
    setRequestFeedback('');

    if (!sessionUser) {
      setRequestError('Inicia sesión en Mi carta para enviar invitaciones.');
      return;
    }
    const sender = (requesterName.trim() || myProfile?.full_name || '').trim();
    if (!sender) {
      setRequestError('Escribe tu nombre o club.');
      return;
    }
    const target = availableTargets.find((p) => p.id === targetProfileId);
    if (!target) {
      setRequestError('Selecciona otro club o perfil distinto.');
      return;
    }
    if (myProfile && target.id === myProfile.id) {
      setRequestError('No puedes enviarte una invitación a ti mismo.');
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
        zone_note: zoneNote.trim() || 'CDMX',
        message: requestMessage.trim(),
        status: 'Pendiente',
      },
    ]);
    setSendingRequest(false);
    if (error) {
      setRequestError(error.message);
      return;
    }
    setRequestMessage('');
    setInboxMode('sent');
    setRequestFeedback('Invitación enviada.');
    await loadAll();
  }

  async function handleUpdateRequestStatus(requestId, status) {
    setRequestError('');
    setRequestFeedback('');
    setBusyActionId(requestId);
    const { error } = await supabase
      .from('sparring_requests')
      .update({ status })
      .eq('id', requestId);
    setBusyActionId('');
    if (error) {
      setRequestError(`No se pudo actualizar: ${error.message}`);
      return;
    }
    setRequestFeedback(`Invitación ${status.toLowerCase()}.`);
    await loadAll();
  }

  function startRequestForProfile(profile) {
    if (myProfile && profile.id === myProfile.id) {
      setRequestError('No puedes enviarte una invitación a ti mismo.');
      setActiveTab('Encuentros');
      return;
    }
    setRequestError('');
    setSelectedProfile(null);
    setTargetProfileId(profile.id);
    setRequestDiscipline(profile.primary_discipline || DISCIPLINES[0]);
    setZoneNote(profile.city_zone || 'CDMX');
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

  const previewProfile = {
    id: editingId || 'preview',
    full_name: fullName.trim() || 'Tu nombre',
    nickname: nickname.trim(),
    fight_record: (fightRecord || DEFAULT_RECORD).trim() || DEFAULT_RECORD,
    role,
    skill_level: skillLevel,
    primary_discipline: primaryDiscipline,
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
    <div
      data-paint={paintTick}
      className="min-h-screen bg-gradient-to-b from-[#ffffff] via-[#faf6ee] to-[#f2eadc] pb-24 text-[#161513] md:pb-10"
    >
      {showSplash && <SplashScreen onSkip={() => setShowSplash(false)} />}

      <header className="sticky top-0 z-30 border-b border-[#e5dac4] bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => setActiveTab('Inicio')}
            className="flex shrink-0 items-center gap-2.5 text-left"
          >
            <ClubEmblem size="sm" />
            <BrandWordmark size="sm" />
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            {tabs.map((tab) => {
              const badge = getTabBadge(tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? 'bg-[#faf6ee] text-[#161513] ring-1 ring-[#d6c29a]'
                      : 'text-[#6f6758] hover:bg-[#faf6ee] hover:text-[#161513]'
                  }`}
                >
                  <SubtleIcon kind={tab.id} className="h-3.5 w-3.5 text-[#9c7a38]" />
                  <span>{tab.label}</span>
                  {badge > 0 && (
                    <span className="rounded-full bg-[#161513] px-1.5 py-0.5 text-[10px] font-bold text-[#f3d18a]">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <span className="shrink-0 rounded-full border border-[#e5dac4] bg-[#faf6ee] px-2.5 py-1 text-[11px] font-semibold text-[#6f6758]">
            {visibleCommunityProfiles.length} socios
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6">
        {sessionUser && pendingReceivedCount > 0 && activeTab !== 'Encuentros' && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#e5dac4] bg-white px-4 py-2.5 text-xs">
            <span className="font-semibold">
              {uiCopy.pendingBannerText} ({pendingReceivedCount})
            </span>
            <button
              type="button"
              onClick={() => {
                setInboxMode('received');
                setActiveTab('Encuentros');
              }}
              className="rounded-lg bg-[#161513] px-3 py-1 font-bold text-[#f3d18a]"
            >
              Ver
            </button>
          </div>
        )}

        {activeTab === 'Inicio' && (
          <section className="rounded-3xl border border-[#e5dac4] bg-gradient-to-b from-white via-[#faf6ee] to-[#f2eadc] p-6 sm:p-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9c7a38]">
              {uiCopy.heroEyebrow}
            </p>
            <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-4xl">
              {uiCopy.heroTitle}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5c5447]">
              {uiCopy.heroSubtitle}
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('Tablero')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]"
              >
                <SubtleIcon kind="Tablero" className="h-3.5 w-3.5 text-[#f3d18a]" />
                Ver tablero
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('Comunidad')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5dac4] bg-white px-4 py-2 text-xs font-bold"
              >
                <SubtleIcon kind="Comunidad" className="h-3.5 w-3.5 text-[#9c7a38]" />
                Comunidad
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('Mi carta')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6c29a] bg-[#faf6ee] px-4 py-2 text-xs font-bold text-[#7d6027]"
              >
                <SubtleIcon kind="Mi carta" className="h-3.5 w-3.5 text-[#9c7a38]" />
                {sessionUser ? 'Mi carta' : 'Iniciar sesión'}
              </button>
            </div>
          </section>
        )}

        {activeTab === 'Tablero' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#e5dac4] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#9c7a38]">
                    Convocatorias
                  </p>
                  <h2 className="text-lg font-black">Open Mat y entrenamientos</h2>
                </div>
                <select
                  value={postFilterType}
                  onChange={(e) => setPostFilterType(e.target.value)}
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="Todas">Todas</option>
                  {ACTIVITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <form onSubmit={handleCreatePost} className="mt-4 space-y-2.5">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={postClub || myProfile?.gym_name || myProfile?.full_name || ''}
                    onChange={(e) => setPostClub(e.target.value)}
                    placeholder="Club o gimnasio anfitrión"
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={postAuthor || myProfile?.full_name || ''}
                    onChange={(e) => setPostAuthor(e.target.value)}
                    placeholder="Coach o responsable"
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <select
                    value={postType}
                    onChange={(e) => setPostType(e.target.value)}
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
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
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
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
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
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
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={postZone}
                    onChange={(e) => setPostZone(e.target.value)}
                    placeholder="Zona (CDMX)"
                    className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="Detalles del entreno, equipo o cupo..."
                  className="w-full rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                />
                {postFeedback && (
                  <p className="text-xs font-semibold text-[#8d7443]">{postFeedback}</p>
                )}
                <button
                  type="submit"
                  disabled={posting}
                  className="rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]"
                >
                  {posting ? 'Publicando...' : 'Publicar convocatoria'}
                </button>
              </form>
            </section>

            <div className="space-y-3">
              {filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="rounded-2xl border border-[#e5dac4] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold">
                        {post.club_name || post.author_name}
                      </p>
                      <p className="text-xs text-[#6f6758]">
                        {post.discipline} · {post.zone_note}
                        {post.event_date ? ` · ${post.event_date}` : ''}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#faf6ee] px-2.5 py-1 text-[11px] font-semibold text-[#8d7443]">
                      {post.activity_type}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#3a352c]">{post.content}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#ece3d1] pt-2.5 text-xs">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleReactPost(post, 'going_count')}
                        className="rounded-lg bg-[#161513] px-3 py-1 font-semibold text-[#f3d18a]"
                      >
                        Voy ({post.going_count || 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReactPost(post, 'interested_count')}
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-1 font-semibold"
                      >
                        Interesa ({post.interested_count || 0})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReactPost(post, 'kudos_count')}
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-1 font-semibold"
                      >
                        Apoyo ({post.kudos_count || 0})
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleInviteFromPost(post)}
                        className="rounded-lg border border-[#d6c29a] bg-white px-3 py-1 font-semibold text-[#7d6027]"
                      >
                        Invitar club
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post)}
                          className="font-semibold text-rose-700"
                        >
                          Borrar
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'Comunidad' && (
          <section className="space-y-4">
            <div className="rounded-2xl border border-[#e5dac4] bg-white p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#9c7a38]">
                Directorio
              </p>
              <h2 className="text-lg font-black">Comunidad</h2>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nombre, apodo o gym..."
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                />
                <select
                  value={selectedDiscipline}
                  onChange={(e) => setSelectedDiscipline(e.target.value)}
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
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
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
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
              <p className="text-sm text-[#6f6758]">Cargando socios...</p>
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
            <section className="rounded-2xl border border-[#e5dac4] bg-white p-5">
              <h2 className="text-lg font-black">Invitar a entrenar juntos</h2>
              {!sessionUser ? (
                <p className="mt-2 text-sm text-[#6f6758]">
                  Inicia sesión en <strong>Mi carta</strong> para enviar invitaciones.
                </p>
              ) : availableTargets.length === 0 ? (
                <p className="mt-2 text-sm text-[#6f6758]">
                  No hay otros perfiles aprobados disponibles todavía.
                </p>
              ) : (
                <form onSubmit={handleSendRequest} className="mt-3 space-y-2.5">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      value={requesterName || myProfile?.full_name || ''}
                      onChange={(e) => setRequesterName(e.target.value)}
                      placeholder="Tu nombre o club"
                      className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    />
                    <select
                      value={targetProfileId}
                      onChange={(e) => setTargetProfileId(e.target.value)}
                      className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    >
                      {availableTargets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name} ({p.primary_discipline})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <select
                      value={requestDiscipline}
                      onChange={(e) => setRequestDiscipline(e.target.value)}
                      className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    >
                      {DISCIPLINES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={zoneNote}
                      onChange={(e) => setZoneNote(e.target.value)}
                      placeholder="Zona o gimnasio"
                      className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    placeholder="Mensaje..."
                    className="w-full rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                  />
                  {requestError && (
                    <p className="text-xs font-semibold text-rose-700">{requestError}</p>
                  )}
                  {requestFeedback && (
                    <p className="text-xs font-semibold text-emerald-700">
                      {requestFeedback}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={sendingRequest}
                    className="rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]"
                  >
                    {sendingRequest ? 'Enviando...' : 'Enviar invitación'}
                  </button>
                </form>
              )}
            </section>

            <section className="rounded-2xl border border-[#e5dac4] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setInboxMode('received')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      inboxMode === 'received'
                        ? 'bg-[#161513] text-[#f3d18a]'
                        : 'bg-[#faf6ee] text-[#6f6758]'
                    }`}
                  >
                    Recibidas ({receivedRequests.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setInboxMode('sent')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      inboxMode === 'sent'
                        ? 'bg-[#161513] text-[#f3d18a]'
                        : 'bg-[#faf6ee] text-[#6f6758]'
                    }`}
                  >
                    Enviadas ({sentRequests.length})
                  </button>
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="Todas">Todas</option>
                  {REQUEST_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <ul className="mt-3 space-y-2.5">
                {filteredRequests.map((req) => {
                  const status = req.status || 'Pendiente';
                  return (
                    <li
                      key={req.id}
                      className="rounded-xl border border-[#ece3d1] bg-[#fcfaf5] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold">
                          {inboxMode === 'received'
                            ? `De: ${req.requester_name}`
                            : `Para: ${req.target_name}`}
                        </p>
                        <span className="rounded-full bg-[#161513] px-2.5 py-0.5 text-[10px] font-bold text-[#f3d18a]">
                          {status}
                        </span>
                      </div>
                      <p className="text-xs text-[#6f6758]">
                        {req.discipline} · {req.zone_note || 'CDMX'}
                      </p>
                      {req.message && (
                        <p className="mt-1 text-xs text-[#3a352c]">{req.message}</p>
                      )}
                      {inboxMode === 'received' && status === 'Pendiente' && (
                        <div className="mt-2.5 flex gap-2">
                          <button
                            type="button"
                            disabled={busyActionId === req.id}
                            onClick={() => handleUpdateRequestStatus(req.id, 'Aceptada')}
                            className="rounded-lg bg-[#161513] px-3 py-1.5 text-xs font-bold text-[#f3d18a]"
                          >
                            Aceptar
                          </button>
                          <button
                            type="button"
                            disabled={busyActionId === req.id}
                            onClick={() => handleUpdateRequestStatus(req.id, 'Declinada')}
                            className="rounded-lg border border-[#e5dac4] bg-white px-3 py-1.5 text-xs font-semibold"
                          >
                            Declinar
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        )}

        {activeTab === 'Mi carta' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#e5dac4] bg-white p-5">
              {!sessionUser ? (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
                        authMode === 'login'
                          ? 'bg-[#161513] text-[#f3d18a]'
                          : 'bg-[#faf6ee] text-[#6f6758]'
                      }`}
                    >
                      Entrar
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode('register')}
                      className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
                        authMode === 'register'
                          ? 'bg-[#161513] text-[#f3d18a]'
                          : 'bg-[#faf6ee] text-[#6f6758]'
                      }`}
                    >
                      Registrarse
                    </button>
                  </div>
                  <form onSubmit={handleAuthSubmit} className="space-y-2.5">
                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="w-full rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    />
                    <input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Contraseña (mín. 6)"
                      className="w-full rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]"
                    >
                      {authBusy
                        ? 'Procesando...'
                        : authMode === 'register'
                        ? 'Crear cuenta'
                        : 'Entrar'}
                    </button>
                  </form>
                  {authError && (
                    <p className="text-xs font-semibold text-rose-700">{authError}</p>
                  )}
                  {authMessage && (
                    <p className="text-xs font-semibold text-emerald-700">
                      {authMessage}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold">{sessionUser.email}</p>
                    <p className="text-xs text-[#6f6758]">
                      {isAdmin
                        ? 'Administrador General activo'
                        : myProfile?.approval_status === 'approved'
                        ? 'Perfil aprobado'
                        : PENDING_BIO_DEFAULT}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {myProfile && !editingId && (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(myProfile)}
                        className="rounded-lg bg-[#161513] px-3.5 py-2 text-xs font-bold text-[#f3d18a]"
                      >
                        Editar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3.5 py-2 text-xs font-semibold"
                    >
                      Salir
                    </button>
                  </div>
                </div>
              )}
            </section>

            {sessionUser && (editingId || !myProfile || isAdmin) && (
              <div className="grid gap-5 lg:grid-cols-[1fr_1.05fr]">
                <section className="rounded-2xl border border-[#e5dac4] bg-white p-5">
                  <h2 className="text-base font-black">
                    {editingId ? 'Editar carta' : 'Completar mi carta'}
                  </h2>
                  <form onSubmit={handleSaveProfile} className="mt-3 space-y-2.5">
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Nombre completo"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        placeholder="Apodo"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={fightRecord}
                        onChange={(e) => setFightRecord(e.target.value)}
                        placeholder="0 - 0 - 0"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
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
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      >
                        {SKILL_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <select
                        value={primaryDiscipline}
                        onChange={(e) => setPrimaryDiscipline(e.target.value)}
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      >
                        {DISCIPLINES.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={weightClass}
                        onChange={(e) => setWeightClass(e.target.value)}
                        placeholder="Peso"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={heightCm}
                        onChange={(e) => setHeightCm(e.target.value)}
                        placeholder="Estatura (cm)"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        value={gymName}
                        onChange={(e) => setGymName(e.target.value)}
                        placeholder="Gimnasio"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={scheduleNote}
                        onChange={(e) => setScheduleNote(e.target.value)}
                        placeholder="Horarios"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={cityZone}
                        onChange={(e) => setCityZone(e.target.value)}
                        placeholder="Zona (CDMX)"
                        className="rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="space-y-2 rounded-lg border border-[#e5dac4] bg-[#faf6ee] p-3">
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
                        placeholder="O URL de foto"
                        className="w-full rounded-lg border border-[#e5dac4] bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Bio y disponibilidad..."
                      className="w-full rounded-lg border border-[#e5dac4] bg-[#faf6ee] px-3 py-2 text-sm"
                    />
                    {saveError && (
                      <p className="text-xs font-semibold text-rose-700">{saveError}</p>
                    )}
                    {saveMessage && (
                      <p className="text-xs font-semibold text-emerald-700">
                        {saveMessage}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={saving || uploadingPhoto}
                      className="rounded-lg bg-[#161513] px-4 py-2 text-xs font-bold text-[#f3d18a]"
                    >
                      {uploadingPhoto
                        ? 'Subiendo foto...'
                        : saving
                        ? 'Guardando...'
                        : editingId
                        ? 'Actualizar carta'
                        : 'Guardar carta'}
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
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9c7a38]">
                  Administración
                </p>
                <h1 className="text-2xl font-black">Panel de control</h1>
                <p className="text-xs text-[#6f6758]">
                  {pendingCount} pendientes · {noPhotoCount} sin foto · {profiles.length} socios
                </p>
              </div>
              <button
                type="button"
                onClick={loadAll}
                className="rounded-lg border border-[#e5dac4] bg-white px-3.5 py-2 text-xs font-semibold"
              >
                Actualizar
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#e5dac4] bg-white p-4">
                <p className="text-[11px] text-[#7a7263]">Cartas</p>
                <p className="mt-1 text-2xl font-black">{adminAnalytics.totalProfiles}</p>
                <p className="text-[11px] text-[#6f6758]">
                  {adminAnalytics.approvedProfiles} aprobadas
                </p>
              </div>
              <div className="rounded-xl border border-[#e5dac4] bg-white p-4">
                <p className="text-[11px] text-[#7a7263]">Con foto</p>
                <p className="mt-1 text-2xl font-black">{adminAnalytics.photoAdoptionPct}%</p>
                <p className="text-[11px] text-[#6f6758]">
                  {adminAnalytics.withPhotoCount} registros
                </p>
              </div>
              <div className="rounded
