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
const REQUEST_STATUSES = ['Pendiente', 'Aceptada', 'Rechazada'];
const TABS = [
  { id: 'Inicio', label: 'Inicio' },
  { id: 'Explorar', label: 'Explorar' },
  { id: 'Encuentros', label: 'Encuentros' },
  { id: 'Clasificación', label: 'Ranking' },
  { id: 'Mi perfil', label: 'Mi carta' },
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

function AthletePosterCard({
  profile,
  requestsCount = 0,
  onOpen,
  onSparrow,
  onShare,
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
      {/* Cabecera editorial tipo póster */}
      <div className="relative overflow-hidden border-b border-white/10 bg-[#08090b] px-5 pt-5 pb-4">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-400">
          <span>CombatCV · {profile.role || 'Atleta'}</span>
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

        {/* Retrato B/N de alto contraste */}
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

      {/* Bloques numéricos estilo H Athlete */}
      <div className="grid grid-cols-2 border-b border-white/10 bg-[#111419]">
        <div className="border-r border-white/10 px-5 py-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">
            Sparrings
          </p>
          <p className="mt-1 text-2xl font-black tracking-tight text-white">
            {requestsCount}
          </p>
          <p className="text-[11px] text-zinc-500">Solicitudes recibidas</p>
        </div>
        <div className="px-5 py-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">
            Base
          </p>
          <p className="mt-1 truncate text-lg font-extrabold tracking-tight text-white">
            {profile.city_zone || 'CDMX'}
          </p>
          <p className="text-[11px] text-zinc-500">Zona activa</p>
        </div>
      </div>

      {/* Sub-pestañas limpias */}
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

          <div className="mt-3 min-h-[76px] rounded-2xl border border-white/10 bg-[#12161c] p-3.5 text-sm text-zinc-300">
            {subTab === 'Overview' && (
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Ficha deportiva
                </p>
                <p className="text-white">
                  {profile.role || 'Atleta'} · {profile.primary_discipline} ·{' '}
                  {profile.skill_level || 'Principiante'}
                </p>
              </div>
            )}
            {subTab === 'Bio' && (
              <p className="leading-relaxed text-zinc-300">
                {profile.bio ||
                  'Sin biografía registrada todavía. Disponible para entrenar en CDMX.'}
              </p>
            )}
            {subTab === 'Sparring' && (
              <p className="leading-relaxed text-zinc-300">
                Solicita rounds técnicos o sesión en gimnasio directamente desde esta carta.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Acciones principales */}
      <div className="grid grid-cols-2 gap-2.5 p-5 pt-4">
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
          {copiedId === profile.id ? 'Copiada' : 'Compartir'}
        </button>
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

  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestsError, setRequestsError] = useState('');
  const [updatingRequestId, setUpdatingRequestId] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todas');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDiscipline, setSelectedDiscipline] = useState('Todas');
  const [selectedRole, setSelectedRole] = useState('Todos');

  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [skillLevel, setSkillLevel] = useState(SKILL_LEVELS[0]);
  const [primaryDiscipline, setPrimaryDiscipline] = useState(DISCIPLINES[0]);
  const [cityZone, setCityZone] = useState('CDMX');
  const [photoUrl, setPhotoUrl] = useState('');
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
    }
    setLoadingProfiles(false);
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
    loadRequests();
  }, []);

  const requestsCountByProfile = useMemo(() => {
    const map = {};
    for (const req of requests) {
      if (req.target_profile_id) {
        map[req.target_profile_id] = (map[req.target_profile_id] || 0) + 1;
      }
    }
    return map;
  }, [requests]);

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

  const rankingData = useMemo(() => {
    const countsByTargetName = {};
    for (const req of requests) {
      if (req.target_name) {
        countsByTargetName[req.target_name] =
          (countsByTargetName[req.target_name] || 0) + 1;
      }
    }

    return profiles
      .map((p) => ({
        ...p,
        requestsCount:
          requestsCountByProfile[p.id] ?? countsByTargetName[p.full_name] ?? 0,
      }))
      .sort((a, b) => b.requestsCount - a.requestsCount);
  }, [profiles, requests, requestsCountByProfile]);

  const disciplineCounts = useMemo(() => {
    const map = {};
    for (const d of DISCIPLINES) map[d] = 0;
    for (const p of profiles) {
      if (p.primary_discipline) {
        map[p.primary_discipline] = (map[p.primary_discipline] || 0) + 1;
      }
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [profiles]);

  async function handleCreateProfile(e) {
    e.preventDefault();
    setSaveMessage('');
    setSaveError('');

    if (!fullName.trim()) {
      setSaveError('Escribe tu nombre completo.');
      return;
    }

    setSaving(true);
    const { error } = await supabase.from('profiles').insert([
      {
        full_name: fullName.trim(),
        role,
        skill_level: skillLevel,
        primary_discipline: primaryDiscipline,
        city_zone: cityZone.trim() || 'CDMX',
        photo_url: photoUrl.trim(),
        bio: bio.trim(),
      },
    ]);

    setSaving(false);

    if (error) {
      setSaveError(error.message);
      return;
    }

    setFullName('');
    setPhotoUrl('');
    setBio('');
    setSaveMessage('Carta de combate guardada.');
    await loadProfiles();
    setActiveTab('Explorar');
  }

  async function handleSendRequest(e) {
    e.preventDefault();
    setRequestFeedback('');
    setRequestError('');

    if (!requesterName.trim()) {
      setRequestError('Escribe tu nombre para enviar la solicitud.');
      return;
    }

    const target = profiles.find((p) => p.id === targetProfileId);
    if (!target) {
      setRequestError('Selecciona un perfil destino.');
      return;
    }

    setSendingRequest(true);
    const { error } = await supabase.from('sparring_requests').insert([
      {
        requester_name: requesterName.trim(),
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
    setRequestFeedback('Solicitud de encuentro enviada.');
    await loadRequests();
  }

  async function handleUpdateRequestStatus(requestId, nextStatus) {
    setRequestError('');
    setRequestFeedback('');
    setUpdatingRequestId(requestId);

    const { error } = await supabase
      .from('sparring_requests')
      .update({ status: nextStatus })
      .eq('id', requestId);

    setUpdatingRequestId('');

    if (error) {
      setRequestError(error.message);
      return;
    }

    setRequestFeedback(`Solicitud marcada como ${nextStatus}.`);
    await loadRequests();
  }

  function startRequestForProfile(profile) {
    setSelectedProfile(null);
    setTargetProfileId(profile.id);
    setRequestDiscipline(profile.primary_discipline || DISCIPLINES[0]);
    setZoneNote(profile.city_zone || 'CDMX');
    setRequestFeedback('');
    setRequestError('');
    setActiveTab('Encuentros');
  }

  async function handleShareCard(profile) {
    const text = `Carta de combate · ${profile.full_name} (${profile.role || 'Atleta'} · ${profile.primary_discipline} · ${profile.city_zone || 'CDMX'}) — https://combat-cv.vercel.app`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(profile.id);
      setTimeout(() => setCopiedId(''), 2200);
    } catch {
      setCopiedId('');
    }
  }

  const previewProfile = {
    id: 'preview',
    full_name: fullName.trim() || 'Tu nombre',
    role,
    skill_level: skillLevel,
    primary_discipline: primaryDiscipline,
    city_zone: cityZone.trim() || 'CDMX',
    photo_url: photoUrl.trim(),
    bio: bio.trim() || 'Disponible para sparring técnico, rounds o sesión en gimnasio.',
  };

  return (
    <div className="min-h-screen bg-[#07080a] pb-24 text-zinc-100 md:pb-12">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07080a]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sm font-black text-black">
              CC
            </div>
            <div>
              <h1 className="text-base font-black uppercase tracking-wider text-white">
                CombatCV
              </h1>
              <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                CDMX · Athlete Cards
              </p>
            </div>
          </div>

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

          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold text-zinc-200">
            {profiles.length} cartas
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6">
        {activeTab === 'Inicio' && (
          <div className="space-y-6">
            <section className="rounded-[28px] border border-white/10 bg-gradient-to-br from-[#14181f] via-[#0d0f12] to-[#07080a] p-6 sm:p-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#fc4c02]">
                Strava × LinkedIn · Editorial Dark
              </p>
              <h2 className="mt-2 max-w-2xl text-3xl font-black uppercase leading-[0.95] tracking-tight text-white sm:text-5xl">
                Cartas de combate listas para compartir.
              </h2>
              <p className="mt-3 max-w-xl text-sm text-zinc-400">
                Identidad visual inspirada en fichas de atleta: retrato B/N, números grandes, filtro por disciplina y solicitud de sparring directa.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('Explorar')}
                  className="rounded-full bg-[#fc4c02] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-[#e04300]"
                >
                  Ver cartas
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('Mi perfil')}
                  className="rounded-full bg-white px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black hover:bg-zinc-200"
                >
                  Crear mi carta
                </button>
              </div>
            </section>

            <section className="rounded-[28px] border border-white/10 bg-[#0d0f12] p-6">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400">
                Disciplinas
              </h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {DISCIPLINES.map((discipline) => (
                  <button
                    key={discipline}
                    type="button"
                    onClick={() => {
                      setSelectedDiscipline(discipline);
                      setActiveTab('Explorar');
                    }}
                    className="rounded-full border border-white/10 bg-[#14181f] px-3.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-white/30 hover:text-white"
                  >
                    {discipline}
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'Explorar' && (
          <section className="space-y-5">
            <div className="rounded-[24px] border border-white/10 bg-[#0d0f12] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-black uppercase tracking-wider text-white">
                  Cartas de combate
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
                  className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white placeholder:text-zinc-500"
                />
                <select
                  value={selectedDiscipline}
                  onChange={(e) => setSelectedDiscipline(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                >
                  <option value="Todas">Todas las disciplinas</option>
                  {DISCIPLINES.map((discipline) => (
                    <option key={discipline} value={discipline}>
                      {discipline}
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
              <p className="text-sm text-rose-400">Error: {profilesError}</p>
            )}
            {!loadingProfiles && !profilesError && filteredProfiles.length === 0 && (
              <div className="rounded-[24px] border border-white/10 bg-[#0d0f12] p-6 text-sm text-zinc-400">
                No hay cartas que coincidan con ese filtro.
              </div>
            )}

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredProfiles.map((profile) => (
                <AthletePosterCard
                  key={profile.id}
                  profile={profile}
                  requestsCount={requestsCountByProfile[profile.id] || 0}
                  onOpen={(p) => setSelectedProfile(p)}
                  onSparrow={startRequestForProfile}
                  onShare={handleShareCard}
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
              {profiles.length === 0 ? (
                <p className="mt-2 text-sm text-zinc-400">
                  Crea una carta en Mi carta antes de enviar una solicitud.
                </p>
              ) : (
                <form onSubmit={handleSendRequest} className="mt-4 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300">
                        Tu nombre
                      </label>
                      <input
                        type="text"
                        value={requesterName}
                        onChange={(e) => setRequesterName(e.target.value)}
                        placeholder="Ej. Diego Herrera"
                        className="mt-1 w-full rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300">
                        Carta destino
                      </label>
                      <select
                        value={targetProfileId}
                        onChange={(e) => setTargetProfileId(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-white/10 bg-[#07080a] px-3.5 py-2 text-sm text-white"
                      >
                        {profiles.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.full_name} ({p.primary_discipline})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm
