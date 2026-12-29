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
const ADMIN_EMAIL = 'octaviohernandezmedina@gmail.com';

const BASE_TABS = [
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
            Estado
          </p>
          <p className="mt-1 truncate px-1 text-xs font-extrabold uppercase text-[#fc4c02]">
            {profile.approval_status || 'pending'}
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
          {isMine ? (
            <div className="flex items-center justify-center rounded-full border border-white/10 bg-[#12161c] px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Tu carta
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSparrow(profile)}
              className="rounded-full bg-[#fc4c02] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white transition hover:bg-[#e04300]"
            >
              Pedir sparring
            </button>
          )}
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
  const [postAuthor, setPostAuthor] = useState('');
  const [postDiscipline, setPostDiscipline] = useState(DISCIPLINES[0]);
  const [postType, setPostType] = useState(ACTIVITY_TYPES[0]);
  const [postZone, setPostZone] = useState('CDMX');
  const [postContent, setPostContent] = useState('');
  const [posting, setPosting] = useState(false);
  const [postFeedback, setPostFeedback] = useState('');

  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('Todas');
  const [adminNotice, setAdminNotice] = useState('');
  const [busyActionId, setBusyActionId] = useState('');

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

  async function loadAll() {
    setLoadingProfiles(true);
    setProfilesError('');

    const [pRes, postRes, reqRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, user_id, full_name, role, skill_level, primary_discipline, city_zone, photo_url, bio, approval_status')
        .order('created_at', { ascending: false }),
      supabase
        .from('activity_posts')
        .select('id, author_name, author_role, profile_id, discipline, activity_type, zone_note, content, kudos_count, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('sparring_requests')
        .select('id, requester_name, target_profile_id, target_name, discipline, zone_note, message, status')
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
      const text = `${p.full_name || ''} ${p.city_zone || ''} ${p.bio || ''}`.toLowerCase();
      return okDisc && okRole && (!q || text.includes(q));
    });
  }, [visibleCommunityProfiles, searchQuery, selectedDiscipline, selectedRole]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'Todas') return requests;
    return requests.filter((r) => (r.status || 'Pendiente') === statusFilter);
  }, [requests, statusFilter]);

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
            role: 'Atleta',
            skill_level: 'Principiante',
            primary_discipline: DISCIPLINES[0],
            city_zone: 'CDMX',
            bio: 'Pendiente de validación por administrador.',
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
    setRole(ROLES[0]);
    setSkillLevel(SKILL_LEVELS[0]);
    setPrimaryDiscipline(DISCIPLINES[0]);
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
    setBusyActionId(profileId);
    const { error } = await supabase
      .from('profiles')
      .update({ approval_status: nextStatus })
      .eq('id', profileId);
    setBusyActionId('');
    if (error) {
      setAdminNotice(`Error al actualizar cuenta: ${error.message}`);
      return;
    }
    setAdminNotice(`Cuenta marcada como ${nextStatus}.`);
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
      role,
      skill_level: skillLevel,
      primary_discipline: primaryDiscipline,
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
      setPostFeedback('Escribe tu actividad.');
      return;
    }
    setPosting(true);
    const { error } = await supabase.from('activity_posts').insert([
      {
        author_name: author,
        author_role: myProfile?.role || 'Atleta',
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
    setPostFeedback('Actividad publicada.');
    await loadAll();
  }

  async function handleKudos(post) {
    const { error } = await supabase
      .from('activity_posts')
      .update({ kudos_count: (post.kudos_count || 0) + 1 })
      .eq('id', post.id);
    if (error) {
      setPostFeedback(`No se pudo dar apoyo: ${error.message}`);
      return;
    }
    await loadAll();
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

    const sender = (requesterName.trim() || myProfile?.full_name || '').trim();
    if (!sender) {
      setRequestError('Escribe tu nombre.');
      return;
    }
    const target = availableTargets.find((p) => p.id === targetProfileId);
    if (!target) {
      setRequestError('Selecciona otro perfil distinto para enviar sparring.');
      return;
    }
    if (myProfile && target.id === myProfile.id) {
      setRequestError('No puedes enviarte una solicitud de sparring a ti mismo.');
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
    setRequestMessage('');
    setRequestFeedback('Solicitud enviada.');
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
    setRequestFeedback(`Solicitud marcada como ${status}.`);
    await loadAll();
  }

  function startRequestForProfile(profile) {
    if (myProfile && profile.id === myProfile.id) {
      setRequestError('No puedes enviarte una solicitud de sparring a ti mismo.');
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
    role,
    skill_level: skillLevel,
    primary_discipline: primaryDiscipline,
    city_zone: cityZone.trim() || 'CDMX',
    photo_url: photoPreview || photoUrl.trim(),
    bio: bio.trim() || 'Disponible para sparring técnico en CDMX.',
    approval_status: isAdmin ? 'approved' : myProfile?.approval_status || 'pending',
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
                CDMX · Red de Combate
              </p>
            </div>
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            {tabs.map((tab) => (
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
                Admin Total
              </span>
            )}
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold text-zinc-200">
              {visibleCommunityProfiles.length} cartas
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6">
        {activeTab === 'Inicio' && (
          <section className="rounded-[28px] border border-white/10 bg-gradient-to-br from-[#14181f] via-[#0d0f12] to-[#07080a] p-6 sm:p-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#fc4c02]">
              Qué es CombatCV
            </p>
            <h2 className="mt-2 max-w-3xl text-3xl font-black uppercase leading-[0.95] tracking-tight text-white sm:text-5xl">
              Una carta por correo, validación admin y sparring en CDMX.
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              Al registrarte se crea tu carta en estado pendiente hasta que el administrador la valide. Solo puedes editar tu carta; el administrador general controla todo.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('Comunidad')}
                className="rounded-full bg-[#fc4c02] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white"
              >
                Ver comunidad
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('Mi carta')}
                className="rounded-full bg-white px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black"
              >
                {sessionUser ? 'Mi carta' : 'Registro / Acceso'}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('Admin')}
                  className="rounded-full border border-[#fc4c02] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-[#fc4c02]"
                >
                  Panel Admin
                </button>
              )}
            </div>
          </section>
        )}

        {activeTab === 'Tablero' && (
          <div className="space-y-4">
            <div className="rounded-[28px] border border-white/10 bg-[#0d0f12] p-5">
              <h2 className="text-lg font-black uppercase tracking-tight text-white">
                Tablero de actividad
              </h2>
              <form onSubmit={handleCreatePost} className="mt-3 space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={postAuthor || myProfile?.full_name || ''}
                    onChange={(e) => setPostAuthor(e.target.value)}
                    placeholder="Nombre o gym"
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
                  <input
                    type="text"
                    value={postZone}
                    onChange={(e) => setPostZone(e.target.value)}
                    placeholder="Zona (CDMX)"
                    className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <textarea
                  rows={3}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="Comparte tu sesión, rounds o convocatoria..."
                  className="w-full rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                />
                {postFeedback && <p className="text-xs text-[#fc4c02]">{postFeedback}</p>}
                <button
                  type="submit"
                  disabled={posting}
                  className="rounded-full bg-[#fc4c02] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white"
                >
                  {posting ? 'Publicando...' : 'Publicar'}
                </button>
              </form>
            </div>

            {posts.map((post) => (
              <article
                key={post.id}
                className="rounded-[24px] border border-white/10 bg-[#0d0f12] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-white">{post.author_name}</p>
                    <p className="text-xs text-zinc-400">
                      {post.discipline} · {post.zone_note}
                    </p>
                  </div>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-[#fc4c02]">
                    {post.activity_type}
                  </span>
                </div>
                <p className="mt-3 text-sm text-zinc-200">{post.content}</p>
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => handleKudos(post)}
                    className="rounded-full border border-white/15 bg-[#14181f] px-3.5 py-1.5 text-xs font-bold text-white"
                  >
                    Apoyo · {post.kudos_count || 0}
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post)}
                      className="text-xs font-semibold text-rose-400"
                    >
                      Borrar post
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {activeTab === 'Comunidad' && (
          <section className="space-y-5">
            <div className="rounded-[24px] border border-white/10 bg-[#0d0f12] p-4">
              <div className="grid gap-2.5 sm:grid-cols-3">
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

            {loadingProfiles && <p className="text-sm text-zinc-400">Cargando...</p>}
            {profilesError && <p className="text-sm text-rose-400">{profilesError}</p>}

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredProfiles.map((profile) => (
                <AthletePosterCard
                  key={profile.id}
                  profile={profile}
                  requestsCount={requestsCountByProfile[profile.id] || 0}
                  postsCount={postsCountByProfile[profile.id] || 0}
                  canManage={canManageProfile(profile)}
                  isMine={Boolean(sessionUser && profile.user_id === sessionUser.id)}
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
              <h2 className="text-lg font-black uppercase text-white">
                Solicitar sparring
              </h2>
              {availableTargets.length === 0 ? (
                <p className="mt-3 text-sm text-zinc-400">
                  No hay otros perfiles aprobados disponibles para sparring todavía.
                </p>
              ) : (
                <form onSubmit={handleSendRequest} className="mt-4 space-y-3">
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
                      {availableTargets.map((p) => (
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
                    placeholder="Mensaje..."
                    className="w-full rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                  />
                  {requestError && <p className="text-sm text-rose-400">{requestError}</p>}
                  {requestFeedback && (
                    <p className="text-sm text-emerald-400">{requestFeedback}</p>
                  )}
                  <button
                    type="submit"
                    disabled={sendingRequest}
                    className="rounded-full bg-[#fc4c02] px-5 py-2.5 text-xs font-black uppercase text-white"
                  >
                    {sendingRequest ? 'Enviando...' : 'Enviar solicitud'}
                  </button>
                </form>
              )}
            </section>

            <section className="rounded-[28px] border border-white/10 bg-[#0d0f12] p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-black uppercase text-white">Solicitudes</h2>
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
              {requestError && <p className="mt-2 text-sm text-rose-400">{requestError}</p>}
              {requestFeedback && (
                <p className="mt-2 text-sm text-emerald-400">{requestFeedback}</p>
              )}
              <ul className="mt-4 space-y-3">
                {filteredRequests.map((req) => (
                  <li
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#07080a] p-4"
                  >
                    <div>
                      <p className="font-bold text-white">
                        {req.requester_name} → {req.target_name}
                      </p>
                      <p className="text-xs text-zinc-400">
                        {req.discipline} · {req.status || 'Pendiente'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyActionId === req.id}
                        onClick={() => handleUpdateRequestStatus(req.id, 'Aceptada')}
                        className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                      >
                        Aceptar
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === req.id}
                        onClick={() => handleUpdateRequestStatus(req.id, 'Rechazada')}
                        className="rounded-full border border-white/15 bg-[#14181f] px-3.5 py-1.5 text-xs font-semibold text-zinc-200 disabled:opacity-50"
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
            <section className="rounded-[28px] border border-white/10 bg-[#0d0f12] p-6">
              {!sessionUser ? (
                <div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase ${
                        authMode === 'login' ? 'bg-white text-black' : 'bg-[#14181f] text-zinc-300'
                      }`}
                    >
                      Iniciar sesión
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode('register')}
                      className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase ${
                        authMode === 'register' ? 'bg-white text-black' : 'bg-[#14181f] text-zinc-300'
                      }`}
                    >
                      Registrarse
                    </button>
                  </div>

                  <form onSubmit={handleAuthSubmit} className="mt-4 grid gap-3 sm:grid-cols-3">
                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                    />
                    <input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Contraseña (mín. 6)"
                      className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                    />
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="rounded-full bg-[#fc4c02] px-4 py-2 text-xs font-black uppercase text-white"
                    >
                      {authBusy
                        ? 'Procesando...'
                        : authMode === 'register'
                        ? 'Crear cuenta'
                        : 'Entrar'}
                    </button>
                  </form>
                  {authError && <p className="mt-2 text-sm text-rose-400">{authError}</p>}
                  {authMessage && (
                    <p className="mt-2 text-sm text-emerald-400">{authMessage}</p>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-white">{sessionUser.email}</p>
                    <p className="text-xs text-zinc-400">
                      {isAdmin
                        ? 'Administrador General activo: control total de perfiles y validaciones.'
                        : myProfile?.approval_status === 'approved'
                        ? 'Tu perfil está aprobado. Solo puedes editar tu carta.'
                        : 'Tu perfil ha sido creado, ahora espera a que un administrador te valide.'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {myProfile && !editingId && (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(myProfile)}
                        className="rounded-full bg-white px-4 py-2 text-xs font-black uppercase text-black"
                      >
                        Editar mi carta
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="rounded-full border border-white/15 bg-[#14181f] px-4 py-2 text-xs font-bold text-white"
                    >
                      Cerrar sesión
                    </button>
                  </div>
                </div>
              )}
            </section>

            {sessionUser && (editingId || !myProfile || isAdmin) && (
              <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <section className="rounded-[28px] border border-white/10 bg-[#0d0f12] p-6">
                  <h2 className="text-lg font-black uppercase text-white">
                    {editingId ? 'Editar carta' : 'Completar mi carta'}
                  </h2>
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
                        placeholder="Zona (CDMX)"
                        className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                      />
                    </div>
                    <div className="space-y-2 rounded-2xl border border-white/10 bg-[#07080a] p-3.5">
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
                      className="w-full rounded-full bg-[#fc4c02] px-4 py-2.5 text-xs font-black uppercase text-white"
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
            )}
          </div>
        )}

        {activeTab === 'Admin' && isAdmin && (
          <section className="space-y-4 rounded-[28px] border border-[#fc4c02]/40 bg-[#0d0f12] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-black uppercase text-white">
                Panel Administrador General
              </h2>
              <span className="text-xs text-zinc-400">
                {profiles.length} cuentas registradas
              </span>
            </div>
            {adminNotice && <p className="text-xs text-[#fc4c02]">{adminNotice}</p>}

            <div className="space-y-3">
              {profiles.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#07080a] p-4"
                >
                  <div>
                    <p className="font-bold text-white">
                      {p.full_name}{' '}
                      <span className="ml-2 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] uppercase text-[#fc4c02]">
                        {p.approval_status || 'pending'}
                      </span>
                    </p>
                    <p className="text-xs text-zinc-400">
                      {p.role} · {p.primary_discipline} · {p.city_zone}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyActionId === p.id}
                      onClick={() => handleSetApproval(p.id, 'approved')}
                      className="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                    >
                      Aprobar
                    </button>
                    <button
                      type="button"
                      disabled={busyActionId === p.id}
                      onClick={() => handleSetApproval(p.id, 'rejected')}
                      className="rounded-full border border-white/15 bg-[#14181f] px-3 py-1.5 text-xs font-semibold text-zinc-200 disabled:opacity-50"
                    >
                      Rechazar
                    </button>
                    <button
                      type="button"
                      disabled={busyActionId === p.id}
                      onClick={() => handleStartEdit(p)}
                      className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-black disabled:opacity-50"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      disabled={busyActionId === p.id}
                      onClick={() => handleDeleteProfile(p)}
                      className="rounded-full border border-rose-500/40 bg-rose-950/40 px-3 py-1.5 text-xs font-bold text-rose-300 disabled:opacity-50"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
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
                className="rounded-full border border-white/20 bg-black px-3 py-1 text-xs font-bold uppercase text-white"
              >
                Cerrar
              </button>
            </div>
            <AthletePosterCard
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

      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-white/10 bg-[#07080a]/95 px-1 py-1.5 backdrop-blur md:hidden">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-2.5 py-2 text-[11px] font-bold ${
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
