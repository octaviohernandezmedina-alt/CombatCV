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
  'Sparring',
  'Sesión técnica',
  'Acondicionamiento',
  'Logro / competencia',
  'Aviso de gym',
];
const REQUEST_STATUSES = ['Pendiente', 'Aceptada', 'Rechazada'];
const ADMIN_PIN = '2026';
const OWNER_STORAGE_KEY = 'combatcv_my_card_id';

const TABS = [
  { id: 'Inicio', label: 'Inicio' },
  { id: 'Tablero', label: 'Tablero' },
  { id: 'Comunidad', label: 'Comunidad' },
  { id: 'Encuentros', label: 'Encuentros' },
  { id: 'Mi carta', label: 'Mi carta' },
];

function getLevelNumber(level) {
  const map = {
    Principiante: '01',
    Intermedio: '02',
    Avanzado: '03',
    Competidor: '04',
    Profesional: '05',
  };
  return map[level] || '01';
}

function getCardShareUrl(profileId) {
  const base = `${window.location.origin}${window.location.pathname}`;
  if (!profileId || profileId === 'preview') return base;
  return `${base}?card=${encodeURIComponent(profileId)}`;
}

function AthletePosterCard({
  profile,
  requestsCount = 0,
  postsCount = 0,
  canManage = false,
  isMine = false,
  onOpen,
  onSparrow,
  onShare,
  onEdit,
  onDelete,
  copiedId,
  compact = false,
}) {
  const [subTab, setSubTab] = useState('Overview');
  const initials = (profile.full_name || 'CC')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const levelCode = getLevelNumber(profile.skill_level);

  return (
    <article className="overflow-hidden rounded-[28px] border border-white/10 bg-[#0d0f12] text-white shadow-2xl">
      <div className="relative overflow-hidden border-b border-white/10 bg-[#08090b] px-5 pt-5 pb-4">
        <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
          <span>
            {profile.role || 'Atleta'}
            {isMine ? ' · TU CARTA' : ''}
          </span>
          <span className="text-[#fc4c02]">{profile.primary_discipline}</span>
        </div>

        <div className="relative mt-4 grid grid-cols-[1fr_auto] items-end gap-3">
          <div>
            <p className="text-[11px] font-medium text-zinc-400">
              {profile.city_zone || 'CDMX'}
            </p>
            <h3 className="mt-0.5 text-3xl font-black uppercase leading-[0.92] tracking-tighter text-white sm:text-4xl">
              {profile.full_name}
            </h3>
          </div>

          <div className="text-right">
            <span className="block text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              LVL
            </span>
            <span className="text-4xl font-black leading-none tracking-tighter text-white/90">
              {levelCode}
            </span>
          </div>
        </div>

        <div className="relative mt-4 h-52 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#12151a]">
          {profile.photo_url ? (
            <img
              src={profile.photo_url}
              alt={profile.full_name}
              className="h-full w-full object-cover object-top grayscale contrast-125"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_top,#242933_0%,#0b0d10_75%)]">
              <span className="text-7xl font-black tracking-tighter text-white/15">
                {initials}
              </span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08090b] via-transparent to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
            <span className="rounded-full border border-white/15 bg-black/75 px-3 py-1 text-[11px] font-semibold text-zinc-200 backdrop-blur">
              {profile.skill_level || 'Principiante'}
            </span>
            {onOpen && (
              <button
                type="button"
                onClick={() => onOpen(profile)}
                className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-black transition hover:bg-zinc-200"
              >
                Abrir ficha
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 border-b border-white/10 bg-[#111419] text-center">
        <div className="border-r border-white/10 px-2 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Sparrings
          </p>
          <p className="mt-0.5 text-xl font-black text-white">{requestsCount}</p>
        </div>
        <div className="border-r border-white/10 px-2 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Posts
          </p>
          <p className="mt-0.5 text-xl font-black text-white">{postsCount}</p>
        </div>
        <div className="px-2 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Zona
          </p>
          <p className="mt-1 truncate px-1 text-xs font-extrabold text-white">
            {profile.city_zone || 'CDMX'}
          </p>
        </div>
      </div>

      {!compact && (
        <div className="px-5 pt-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {['Overview', 'Bio', 'Sparring'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setSubTab(item)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition ${
                  subTab === item
                    ? 'bg-white text-black'
                    : 'border border-white/10 bg-[#161a20] text-zinc-400 hover:text-white'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="mt-3 min-h-[72px] rounded-2xl border border-white/10 bg-[#12161c] p-3.5 text-sm text-zinc-300">
            {subTab === 'Overview' && (
              <p className="text-white">
                {profile.role || 'Atleta'} · {profile.primary_discipline} ·{' '}
                {profile.skill_level || 'Principiante'}
              </p>
            )}
            {subTab === 'Bio' && (
              <p className="leading-relaxed text-zinc-300">
                {profile.bio || 'Disponible para entrenar y hacer sparring en CDMX.'}
              </p>
            )}
            {subTab === 'Sparring' && (
              <p className="leading-relaxed text-zinc-300">
                Envía una solicitud de sparring o comparte el enlace directo de esta carta.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="space-y-2 p-5 pt-4">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onSparrow(profile)}
            className="rounded-full bg-[#fc4c02] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white transition hover:bg-[#e04300]"
          >
            Pedir sparring
          </button>
          <button
            type="button"
            onClick={() => onShare(profile)}
            className="rounded-full border border-white/15 bg-[#171b22] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-100 transition hover:bg-[#222832]"
          >
            {copiedId === profile.id ? 'Enlace copiado' : 'Compartir'}
          </button>
        </div>

        {canManage && (onEdit || onDelete) && (
          <div className="grid grid-cols-2 gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(profile)}
                className="rounded-full border border-white/15 bg-[#12161c] px-3 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-white/30"
              >
                Editar carta
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(profile)}
                className="rounded-full border border-rose-500/30 bg-rose-950/30 px-3 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-950/60"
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

export default function App() {
  const [activeTab, setActiveTab] = useState('Inicio');
  const [profiles, setProfiles] = useState([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [profilesError, setProfilesError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [selectedProfile, setSelectedProfile] = useState(null);

  const [myCardId, setMyCardId] = useState(() => {
    try {
      return localStorage.getItem(OWNER_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminFeedback, setAdminFeedback] = useState('');

  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [postsError, setPostsError] = useState('');
  const [postAuthor, setPostAuthor] = useState('');
  const [postRole, setPostRole] = useState(ROLES[0]);
  const [postDiscipline, setPostDiscipline] = useState(DISCIPLINES[0]);
  const [postType, setPostType] = useState(ACTIVITY_TYPES[0]);
  const [postZone, setPostZone] = useState('CDMX');
  const [postContent, setPostContent] = useState('');
  const [posting, setPosting] = useState(false);
  const [postFeedback, setPostFeedback] = useState('');

  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestsError, setRequestsError] = useState('');
  const [updatingRequestId, setUpdatingRequestId] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todas');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDiscipline, setSelectedDiscipline] = useState('Todas');
  const [selectedRole, setSelectedRole] = useState('Todos');

  const [editingId, setEditingId] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [skillLevel, setSkillLevel] = useState(SKILL_LEVELS[0]);
  const [primaryDiscipline, setPrimaryDiscipline] = useState(DISCIPLINES[0]);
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

  async function loadProfiles() {
    setLoadingProfiles(true);
    setProfilesError('');

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role, skill_level, primary_discipline, city_zone, photo_url, bio')
      .order('created_at', { ascending: false });

    if (error) {
      setProfilesError(error.message);
    } else {
      const list = data || [];
      setProfiles(list);
      if (list.length > 0) {
        setTargetProfileId((prev) => prev || list[0].id);
      }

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
    setLoadingProfiles(false);
  }

  async function loadPosts() {
    setLoadingPosts(true);
    setPostsError('');
    const { data, error } = await supabase
      .from('activity_posts')
      .select('id, author_name, author_role, profile_id, discipline, activity_type, zone_note, content, kudos_count, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      setPostsError(error.message);
    } else {
      setPosts(data || []);
    }
    setLoadingPosts(false);
  }

  async function loadRequests() {
    setLoadingRequests(true);
    setRequestsError('');
    const { data, error } = await supabase
      .from('sparring_requests')
      .select('id, requester_name, target_profile_id, target_name, discipline, zone_note, message, status')
      .order('created_at', { ascending: false });

    if (error) {
      setRequestsError(error.message);
    } else {
      setRequests(data || []);
    }
    setLoadingRequests(false);
  }

  useEffect(() => {
    loadProfiles();
    loadPosts();
    loadRequests();
  }, []);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview('');
      return;
    }
    const objectUrl = URL.createObjectURL(photoFile);
    setPhotoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photoFile]);

  const myProfile = useMemo(
    () => profiles.find((p) => p.id === myCardId) || null,
    [profiles, myCardId]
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
    return profiles.filter((p) => {
      const matchesDiscipline =
        selectedDiscipline === 'Todas' ||
        p.primary_discipline === selectedDiscipline;
      const matchesRole =
        selectedRole === 'Todos' || (p.role || 'Atleta') === selectedRole;
      const haystack = `${p.full_name || ''} ${p.city_zone || ''} ${p.skill_level || ''} ${p.bio || ''}`.toLowerCase();
      const matchesQuery = !q || haystack.includes(q);
      return matchesDiscipline && matchesRole && matchesQuery;
    });
  }, [profiles, searchQuery, selectedDiscipline, selectedRole]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'Todas') return requests;
    return requests.filter((req) => (req.status || 'Pendiente') === statusFilter);
  }, [requests, statusFilter]);

  function canManageProfile(profile) {
    return isAdmin || (myCardId && profile.id === myCardId);
  }

  function saveMyCardId(id) {
    setMyCardId(id);
    try {
      if (id) localStorage.setItem(OWNER_STORAGE_KEY, id);
      else localStorage.removeItem(OWNER_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  function handleToggleAdmin(e) {
    e.preventDefault();
    if (isAdmin) {
      setIsAdmin(false);
      setAdminPinInput('');
      setAdminFeedback('Modo Administrador General desactivado.');
      return;
    }
    if (adminPinInput.trim() === ADMIN_PIN) {
      setIsAdmin(true);
      setAdminPinInput('');
      setAdminFeedback('Modo Administrador General activado.');
    } else {
      setAdminFeedback('PIN incorrecto.');
    }
  }

  function resetProfileForm() {
    setEditingId('');
    setFullName('');
    setRole(ROLES[0]);
    setSkillLevel(SKILL_LEVELS[0]);
    setPrimaryDiscipline(DISCIPLINES[0]);
    setCityZone('CDMX');
    setPhotoUrl('');
    setPhotoFile(null);
    setBio('');
  }

  function handleStartEdit(profile) {
    if (!canManageProfile(profile)) {
      setSaveError('Solo puedes editar tu propia carta (o activar Admin General).');
      return;
    }
    setSelectedProfile(null);
    setEditingId(profile.id);
    setFullName(profile.full_name || '');
    setRole(profile.role || ROLES[0]);
    setSkillLevel(profile.skill_level || SKILL_LEVELS[0]);
    setPrimaryDiscipline(profile.primary_discipline || DISCIPLINES[0]);
    setCityZone(profile.city_zone || 'CDMX');
    setPhotoUrl(profile.photo_url || '');
    setPhotoFile(null);
    setBio(profile.bio || '');
    setSaveError('');
    setSaveMessage('');
    setActiveTab('Mi carta');
  }

  async function handleDeleteProfile(profile) {
    if (!canManageProfile(profile)) {
      setSaveError('Solo puedes borrar tu propia carta (o activar Admin General).');
      return;
    }
    const ok = window.confirm(`¿Borrar la carta de ${profile.full_name}?`);
    if (!ok) return;

    const { error } = await supabase.from('profiles').delete().eq('id', profile.id);
    if (error) {
      setSaveError(error.message);
      return;
    }
    if (myCardId === profile.id) saveMyCardId('');
    if (selectedProfile?.id === profile.id) closeModal();
    if (editingId === profile.id) resetProfileForm();
    setSaveMessage('Carta eliminada.');
    await loadProfiles();
  }

  async function uploadSelectedPhoto() {
    if (!photoFile) return photoUrl.trim();
    if (!photoFile.type.startsWith('image/')) {
      throw new Error('Selecciona una imagen válida (JPG, PNG o WebP).');
    }
    if (photoFile.size > 5 * 1024 * 1024) {
      throw new Error('La foto debe pesar máximo 5 MB.');
    }

    setUploadingPhoto(true);
    const ext = (photoFile.name.split('.').pop() || 'jpg').toLowerCase();
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const filePath = `cards/${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from('profile-photos')
      .upload(filePath, photoFile, { cacheControl: '3600', upsert: false });

    setUploadingPhoto(false);
    if (uploadError) throw new Error(uploadError.message);

    const { data } = supabase.storage.from('profile-photos').getPublicUrl(filePath);
    return data?.publicUrl || '';
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSaveMessage('');
    setSaveError('');

    if (!fullName.trim()) {
      setSaveError('Escribe tu nombre completo.');
      return;
    }

    if (editingId && !isAdmin && editingId !== myCardId) {
      setSaveError('Solo puedes editar tu carta guardada en este dispositivo.');
      return;
    }

    setSaving(true);
    let finalPhotoUrl = photoUrl.trim();
    try {
      finalPhotoUrl = await uploadSelectedPhoto();
    } catch (uploadErr) {
      setSaving(false);
      setSaveError(uploadErr.message || 'No se pudo subir la foto.');
      return;
    }

    const payload = {
      full_name: fullName.trim(),
      role,
      skill_level: skillLevel,
      primary_discipline: primaryDiscipline,
      city_zone: cityZone.trim() || 'CDMX',
      photo_url: finalPhotoUrl,
      bio: bio.trim(),
    };

    const query = editingId
      ? supabase.from('profiles').update(payload).eq('id', editingId)
      : supabase.from('profiles').insert([payload]).select('id').single();

    const { data, error } = await query;
    setSaving(false);

    if (error) {
      setSaveError(error.message);
      return;
    }

    if (!editingId && data?.id) {
      saveMyCardId(data.id);
    }

    const wasEditing = Boolean(editingId);
    resetProfileForm();
    setSaveMessage(
      wasEditing
        ? 'Carta actualizada.'
        : 'Carta creada y vinculada a tu dispositivo.'
    );
    await loadProfiles();
    setActiveTab('Comunidad');
  }

  async function handleCreatePost(e) {
    e.preventDefault();
    setPostFeedback('');
    const author = (postAuthor.trim() || myProfile?.full_name || '').trim();
    if (!author || !postContent.trim()) {
      setPostFeedback('Escribe tu nombre y tu actividad.');
      return;
    }

    setPosting(true);
    const { error } = await supabase.from('activity_posts').insert([
      {
        author_name: author,
        author_role: myProfile?.role || postRole,
        profile_id: myProfile?.id || null,
        discipline: myProfile?.primary_discipline || postDiscipline,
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
    setPostContent('');
    setPostFeedback('Actividad publicada en el tablero.');
    await loadPosts();
  }

  async function handleKudos(post) {
    const nextCount = (post.kudos_count || 0) + 1;
    await supabase
      .from('activity_posts')
      .update({ kudos_count: nextCount })
      .eq('id', post.id);
    await loadPosts();
  }

  async function handleDeletePost(post) {
    if (!isAdmin) return;
    await supabase.from('activity_posts').delete().eq('id', post.id);
    await loadPosts();
  }

  async function handleSendRequest(e) {
    e.preventDefault();
    setRequestFeedback('');
    setRequestError('');

    const sender = (requesterName.trim() || myProfile?.full_name || '').trim();
    if (!sender) {
      setRequestError('Escribe tu nombre para enviar la solicitud.');
      return;
    }
    const target = profiles.find((p) => p.id === targetProfileId);
    if (!target) {
      setRequestError('Selecciona una carta destino.');
      return;
    }

    setSendingRequest(true);
    const { error } = await supabase.from('sparring_requests').insert([
      {
        requester_name: sender,
        target_profile_id: target.id,
        target_name: target.full_name,
        discipline: requestDiscipline,
        zone_note: zoneNote.trim() || 'CDMX',
        message: requestMessage.trim(),
      },
    ]);
    setSendingRequest(false);

    if (error) {
      setRequestError(error.message);
      return;
    }
    setRequesterName('');
    setRequestMessage('');
    setRequestFeedback('Solicitud enviada.');
    await loadRequests();
  }

  async function handleUpdateRequestStatus(requestId, nextStatus) {
    setUpdatingRequestId(requestId);
    await supabase
      .from('sparring_requests')
      .update({ status: nextStatus })
      .eq('id', requestId);
    setUpdatingRequestId('');
    await loadRequests();
  }

  function startRequestForProfile(profile) {
    setSelectedProfile(null);
    setTargetProfileId(profile.id);
    setRequestDiscipline(profile.primary_discipline || DISCIPLINES[0]);
    setZoneNote(profile.city_zone || 'CDMX');
    setActiveTab('Encuentros');
  }

  async function handleShareCard(profile) {
    const url = getCardShareUrl(profile.id);
    const text = `Carta de combate · ${profile.full_name} (${profile.primary_discipline}) — ${url}`;
    try {
      if (navigator.share && profile.id !== 'preview') {
        await navigator.share({ title: `CombatCV · ${profile.full_name}`, url });
      } else {
        await navigator.clipboard.writeText(text);
      }
      setCopiedId(profile.id);
      setTimeout(() => setCopiedId(''), 2200);
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedId(profile.id);
        setTimeout(() => setCopiedId(''), 2200);
      } catch {
        setCopiedId('');
      }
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
    role,
    skill_level: skillLevel,
    primary_discipline: primaryDiscipline,
    city_zone: cityZone.trim() || 'CDMX',
    photo_url: photoPreview || photoUrl.trim(),
    bio: bio.trim() || 'Disponible para sparring técnico, rounds o sesión en gimnasio.',
  };

  return (
    <div className="min-h-screen bg-[#07080a] pb-24 text-zinc-100 md:pb-12">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07080a]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5">
          <button
            type="button"
            onClick={() => setActiveTab('Inicio')}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sm font-black text-black">
              CC
            </div>
            <div>
              <h1 className="text-base font-black uppercase tracking-wider text-white">
                CombatCV
              </h1>
              <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                CDMX · Strava × LinkedIn
              </p>
            </div>
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  activeTab === tab.id
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <span className="rounded-full bg-[#fc4c02] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white">
                Admin
              </span>
            )}
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold text-zinc-200">
              {profiles.length} cartas
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6">
        {activeTab === 'Inicio' && (
          <div className="space-y-6">
            <section className="rounded-[28px] border border-white/10 bg-gradient-to-br from-[#14181f] via-[#0d0f12] to-[#07080a] p-6 sm:p-10">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#fc4c02]">
                Qué es CombatCV
              </p>
              <h2 className="mt-2 max-w-3xl text-3xl font-black uppercase leading-[0.95] tracking-tight text-white sm:text-5xl">
                El currículum vivo y el tablero de entrenamiento de los deportes de combate.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                Combina la constancia de entrenamiento de Strava con la red profesional de LinkedIn: cada atleta, coach o gimnasio tiene su carta de combate compartible, publica actividad real en el tablero y coordina sparring en CDMX.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('Tablero')}
                  className="rounded-full bg-[#fc4c02] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-[#e04300]"
                >
                  Ir al tablero
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('Comunidad')}
                  className="rounded-full bg-white px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:bg-zinc-200"
                >
                  Ver comunidad
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('Mi carta')}
                  className="rounded-full border border-white/20 bg-[#14181f] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10"
                >
                  {myProfile ? 'Editar mi carta' : 'Crear mi carta'}
                </button>
              </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-[24px] border border-white/10 bg-[#0d0f12] p-5">
                <p className="text-3xl font-black text-white">{profiles.length}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-zinc-400">
                  Cartas activas
                </p>
              </div>
              <div className="rounded-[24px] border border-white/10 bg-[#0d0f12] p-5">
                <p className="text-3xl font-black text-[#fc4c02]">{posts.length}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-zinc-400">
                  Actividades en tablero
                </p>
              </div>
              <div className="rounded-[24px] border border-white/10 bg-[#0d0f12] p-5">
                <p className="text-3xl font-black text-white">{requests.length}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-zinc-400">
                  Solicitudes de sparring
                </p>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'Tablero' && (
          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <section className="space-y-4">
              <div className="rounded-[28px] border border-white/10 bg-[#0d0f12] p-5">
                <h2 className="text-lg font-black uppercase tracking-tight text-white">
                  Publicar actividad
                </h2>
                <form onSubmit={handleCreatePost} className="mt-3 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={postAuthor || myProfile?.full_name || ''}
                      onChange={(e) => setPostAuthor(e.target.value)}
                      placeholder="Tu nombre o gym"
                      className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                    />
                    <select
                      value={postType}
                      onChange={(e) => setPostType(e.target.value)}
                      className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                    >
                      {ACTIVITY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={postDiscipline}
                      onChange={(e) => setPostDiscipline(e.target.value)}
                      className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                    >
                      {DISCIPLINES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={postZone}
                      onChange={(e) => setPostZone(e.target.value)}
                      placeholder="Zona / Alcaldía (CDMX)"
                      className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Comparte tu sesión, rounds de sparring, avance o convocatoria..."
                    className="w-full rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                  />
                  {postFeedback && (
                    <p className="text-xs text-[#fc4c02]">{postFeedback}</p>
                  )}
                  <button
                    type="submit"
                    disabled={posting}
                    className="rounded-full bg-[#fc4c02] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white disabled:opacity-50"
                  >
                    {posting ? 'Publicando...' : 'Publicar en tablero'}
                  </button>
                </form>
              </div>

              {loadingPosts && (
                <p className="text-sm text-zinc-400">Cargando tablero...</p>
              )}
              {postsError && (
                <p className="text-sm text-rose-400">{postsError}</p>
              )}

              <div className="space-y-3">
                {posts.map((post) => (
                  <article
                    key={post.id}
                    className="rounded-[24px] border border-white/10 bg-[#0d0f12] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-white">{post.author_name}</p>
                        <p className="text-xs text-zinc-400">
                          {post.author_role || 'Atleta'} · {post.discipline} ·{' '}
                          {post.zone_note || 'CDMX'}
                        </p>
                      </div>
                      <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold text-[#fc4c02]">
                        {post.activity_type || 'Actividad'}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-zinc-200">
                      {post.content}
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                      <button
                        type="button"
                        onClick={() => handleKudos(post)}
                        className="rounded-full border border-white/15 bg-[#14181f] px-3.5 py-1.5 text-xs font-bold text-white hover:border-[#fc4c02]"
                      >
                        Apoyo · {post.kudos_count || 0}
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post)}
                          className="text-xs font-semibold text-rose-400 hover:underline"
                        >
                          Borrar post
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <aside className="space-y-4">
              <div className="rounded-[24px] border border-white/10 bg-[#0d0f12] p-5">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400">
                  Pulso de la comunidad
                </h3>
                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Cartas registradas</span>
                    <span className="font-bold text-white">{profiles.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Actividades publicadas</span>
                    <span className="font-bold text-[#fc4c02]">{posts.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Solicitudes abiertas</span>
                    <span className="font-bold text-white">{requests.length}</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'Comunidad' && (
          <section className="space-y-5">
            <div className="rounded-[24px] border border-white/10 bg-[#0d0f12] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-black uppercase tracking-wider text-white">
                  Comunidad · Todas las cartas de combate
                </h2>
                <span className="text-xs text-zinc-400">
                  {filteredProfiles.length} de {profiles.length}
                </span>
              </div>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar nombre, zona o bio..."
                  className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                />
                <select
                  value={selectedDiscipline}
                  onChange={(e) => setSelectedDiscipline(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                >
                  <option value="Todas">Todas las disciplinas</option>
                  {DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                >
                  <option value="Todos">Todos los roles</option>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loadingProfiles && (
              <p className="text-sm text-zinc-400">Cargando cartas...</p>
            )}
            {profilesError && (
              <p className="text-sm text-rose-400">{profilesError}</p>
            )}

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredProfiles.map((profile) => (
                <AthletePosterCard
                  key={profile.id}
                  profile={profile}
                  requestsCount={requestsCountByProfile[profile.id] || 0}
                  postsCount={postsCountByProfile[profile.id] || 0}
                  canManage={canManageProfile(profile)}
                  isMine={profile.id === myCardId}
                  onOpen={(p) => setSelectedProfile(p)}
                  onSparrow={startRequestForProfile}
                  onShare={handleShareCard}
                  onEdit={handleStartEdit}
                  onDelete={handleDeleteProfile}
                  copiedId={copiedId}
                />
              ))}
            </div>
          </section>
        )}

        {activeTab === 'Encuentros' && (
          <div className="space-y-6">
            <section className="rounded-[28px] border border-white/10 bg-[#0d0f12] p-6">
              <h2 className="text-lg font-black uppercase tracking-tight text-white">
                Solicitar sparring o sesión
              </h2>
              <form onSubmit={handleSendRequest} className="mt-4 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={requesterName || myProfile?.full_name || ''}
                    onChange={(e) => setRequesterName(e.target.value)}
                    placeholder="Tu nombre"
                    className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                  />
                  <select
                    value={targetProfileId}
                    onChange={(e) => setTargetProfileId(e.target.value)}
                    className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                  >
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name} ({p.primary_discipline})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={requestDiscipline}
                    onChange={(e) => setRequestDiscipline(e.target.value)}
                    className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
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
                    placeholder="Zona / gimnasio"
                    className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <textarea
                  rows={2}
                  value={requestMessage}
                  onChange={(e) => setRequestMessage(e.target.value)}
                  placeholder="Mensaje para coordinar..."
                  className="w-full rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                />
                {requestError && <p className="text-sm text-rose-400">{requestError}</p>}
                {requestFeedback && (
                  <p className="text-sm text-emerald-400">{requestFeedback}</p>
                )}
                <button
                  type="submit"
                  disabled={sendingRequest}
                  className="rounded-full bg-[#fc4c02] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white disabled:opacity-50"
                >
                  {sendingRequest ? 'Enviando...' : 'Enviar solicitud'}
                </button>
              </form>
            </section>

            <section className="rounded-[28px] border border-white/10 bg-[#0d0f12] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-black uppercase tracking-tight text-white">
                  Solicitudes
                </h2>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-1.5 text-sm text-white"
                >
                  <option value="Todas">Todos los estados</option>
                  {REQUEST_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {loadingRequests && <p className="mt-3 text-sm text-zinc-400">Cargando...</p>}
              {requestsError && <p className="mt-3 text-sm text-rose-400">{requestsError}</p>}

              <ul className="mt-4 space-y-3">
                {filteredRequests.map((req) => (
                  <li
                    key={req.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#07080a] p-4"
                  >
                    <div>
                      <p className="font-bold text-white">
                        {req.requester_name} → {req.target_name}
                      </p>
                      <p className="text-xs text-zinc-400">
                        {req.discipline} · {req.zone_note} ·{' '}
                        <span className="font-semibold text-[#fc4c02]">
                          {req.status || 'Pendiente'}
                        </span>
                      </p>
                      {req.message && (
                        <p className="mt-1 text-sm text-zinc-300">{req.message}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={updatingRequestId === req.id}
                        onClick={() => handleUpdateRequestStatus(req.id, 'Aceptada')}
                        className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white"
                      >
                        Aceptar
                      </button>
                      <button
                        type="button"
                        disabled={updatingRequestId === req.id}
                        onClick={() => handleUpdateRequestStatus(req.id, 'Rechazada')}
                        className="rounded-full border border-white/15 bg-[#14181f] px-3.5 py-1.5 text-xs font-semibold text-zinc-200"
                      >
                        Rechazar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {activeTab === 'Mi carta' && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <section className="rounded-[28px] border border-white/10 bg-[#0d0f12] p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-black uppercase tracking-tight text-white">
                    {editingId ? 'Editar carta' : 'Mi carta de combate'}
                  </h2>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetProfileForm}
                      className="rounded-full border border-white/15 px-3 py-1 text-[11px] font-semibold text-zinc-300"
                    >
                      Cancelar
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nombre completo"
                    className="w-full rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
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
                      className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                    >
                      {SKILL_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={primaryDiscipline}
                      onChange={(e) => setPrimaryDiscipline(e.target.value)}
                      className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                    >
                      {DISCIPLINES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={cityZone}
                      onChange={(e) => setCityZone(e.target.value)}
                      placeholder="Zona / Alcaldía (CDMX)"
                      className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                    />
                  </div>

                  <div className="space-y-2 rounded-2xl border border-white/10 bg-[#07080a] p-3.5">
                    <label className="block text-xs font-semibold text-zinc-300">
                      Foto deportiva (máx. 5 MB)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                      className="block w-full text-xs text-zinc-300"
                    />
                    <input
                      type="url"
                      value={photoUrl}
                      onChange={(e) => setPhotoUrl(e.target.value)}
                      placeholder="O URL de foto (opcional)"
                      className="w-full rounded-xl border border-white/10 bg-[#0d0f12] px-3 py-1.5 text-xs text-white"
                    />
                  </div>

                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Bio, horarios y disponibilidad..."
                    className="w-full rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                  />

                  {saveError && <p className="text-sm text-rose-400">{saveError}</p>}
                  {saveMessage && (
                    <p className="text-sm text-emerald-400">{saveMessage}</p>
                  )}

                  <button
                    type="submit"
                    disabled={saving || uploadingPhoto}
                    className="w-full rounded-full bg-[#fc4c02] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white disabled:opacity-50"
                  >
                    {uploadingPhoto
                      ? 'Subiendo foto...'
                      : saving
                      ? 'Guardando...'
                      : editingId
                      ? 'Actualizar carta'
                      : 'Guardar carta de combate'}
                  </button>
                </form>
              </section>

              <div className="space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                  Vista previa
                </p>
                <AthletePosterCard
                  profile={previewProfile}
                  requestsCount={editingId ? requestsCountByProfile[editingId] || 0 : 0}
                  postsCount={editingId ? postsCountByProfile[editingId] || 0 : 0}
                  onSparrow={() => setActiveTab('Encuentros')}
                  onShare={handleShareCard}
                  copiedId={copiedId}
                />
              </div>
            </div>

            <section className="rounded-[28px] border border-white/10 bg-[#0d0f12] p-6">
              <h3 className="text-sm font-black uppercase tracking-wider text-white">
                Administrador General
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                Los usuarios solo pueden editar su propia carta guardada en este dispositivo. Activa el PIN para editar o borrar cualquier carta o publicación.
              </p>
              <form onSubmit={handleToggleAdmin} className="mt-3 flex flex-wrap gap-2">
                {!isAdmin && (
                  <input
                    type="password"
                    value={adminPinInput}
                    onChange={(e) => setAdminPinInput(e.target.value)}
                    placeholder="PIN admin (2026)"
                    className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                  />
                )}
                <button
                  type="submit"
                  className="rounded-full border border-white/20 bg-white px-4 py-2 text-xs font-black uppercase tracking-wider text-black"
                >
                  {isAdmin ? 'Salir de Admin' : 'Activar Admin'}
                </button>
              </form>
              {adminFeedback && (
                <p className="mt-2 text-xs text-[#fc4c02]">{adminFeedback}</p>
              )}
            </section>
          </div>
        )}
      </main>

      {selectedProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur"
          onClick={closeModal}
        >
          <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full border border-white/20 bg-black px-3 py-1 text-xs font-bold uppercase tracking-wider text-white"
              >
                Cerrar
              </button>
            </div>
            <AthletePosterCard
              profile={selectedProfile}
              requestsCount={requestsCountByProfile[selectedProfile.id] || 0}
              postsCount={postsCountByProfile[selectedProfile.id] || 0}
              canManage={canManageProfile(selectedProfile)}
              isMine={selectedProfile.id === myCardId}
              onSparrow={startRequestForProfile}
              onShare={handleShareCard}
              onEdit={handleStartEdit}
              onDelete={handleDeleteProfile}
              copiedId={copiedId}
            />
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/10 bg-[#07080a]/95 px-1 py-1.5 backdrop-blur md:hidden">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl py-2 text-[11px] font-bold ${
              activeTab === tab.id ? 'bg-white text-black' : 'text-zinc-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
