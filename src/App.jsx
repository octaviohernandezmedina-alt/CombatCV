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

function CombatCard({ profile, onSparrow, onShare, copiedId }) {
  const initials = (profile.full_name || 'CC')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <article className="overflow-hidden rounded-2xl border border-white/10 bg-[#14181f] shadow-lg">
      <div className="relative h-44 w-full bg-gradient-to-br from-[#1f242d] via-[#14181f] to-[#0b0d10]">
        {profile.photo_url ? (
          <img
            src={profile.photo_url}
            alt={profile.full_name}
            className="h-full w-full object-cover object-top opacity-90"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-[#fc4c02]/50 bg-[#fc4c02]/15 text-2xl font-black tracking-wider text-[#fc4c02]">
              {initials}
            </div>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#14181f] to-transparent" />
        <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-200 backdrop-blur">
          {profile.role || 'Atleta'}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-[#fc4c02] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
          {profile.primary_discipline}
        </span>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-white">
              {profile.full_name}
            </h3>
            <p className="text-xs text-slate-400">
              {profile.city_zone || 'CDMX'} · Nivel {profile.skill_level || 'Principiante'}
            </p>
          </div>
        </div>

        {profile.bio && (
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-300">
            {profile.bio}
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => onSparrow(profile)}
            className="rounded-xl bg-[#fc4c02] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#e04300]"
          >
            Pedir sparring
          </button>
          <button
            type="button"
            onClick={() => onShare(profile)}
            className="rounded-xl border border-white/15 bg-[#1c222b] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-[#252c38]"
          >
            {copiedId === profile.id ? 'Carta copiada' : 'Compartir carta'}
          </button>
        </div>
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
    const countsByProfileId = {};
    const countsByTargetName = {};

    for (const req of requests) {
      if (req.target_profile_id) {
        countsByProfileId[req.target_profile_id] =
          (countsByProfileId[req.target_profile_id] || 0) + 1;
      }
      if (req.target_name) {
        countsByTargetName[req.target_name] =
          (countsByTargetName[req.target_name] || 0) + 1;
      }
    }

    return profiles
      .map((p) => ({
        ...p,
        requestsCount:
          countsByProfileId[p.id] ?? countsByTargetName[p.full_name] ?? 0,
      }))
      .sort((a, b) => b.requestsCount - a.requestsCount);
  }, [profiles, requests]);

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
    setTargetProfileId(profile.id);
    setRequestDiscipline(profile.primary_discipline || DISCIPLINES[0]);
    setZoneNote(profile.city_zone || 'CDMX');
    setRequestFeedback('');
    setRequestError('');
    setActiveTab('Encuentros');
  }

  async function handleShareCard(profile) {
    const text = `Carta de combate · ${profile.full_name} (${profile.role || 'Atleta'} · ${profile.primary_discipline} · ${profile.city_zone || 'CDMX'}) — Pide sparring en https://combat-cv.vercel.app`;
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
    full_name: fullName.trim() || 'Tu nombre en CombatCV',
    role,
    skill_level: skillLevel,
    primary_discipline: primaryDiscipline,
    city_zone: cityZone.trim() || 'CDMX',
    photo_url: photoUrl.trim(),
    bio: bio.trim() || 'Disponible para sparring técnico, rounds o sesión en gimnasio.',
  };

  return (
    <div className="min-h-screen bg-[#0b0d10] pb-24 text-slate-100 md:pb-12">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b0d10]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fc4c02] text-sm font-black text-white">
              CC
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                CombatCV
              </h1>
              <p className="text-[11px] text-slate-400">
                Red de combate · CDMX
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-1.5 md:flex">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? 'bg-[#fc4c02] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <span className="rounded-full border border-[#fc4c02]/40 bg-[#fc4c02]/10 px-2.5 py-1 text-[11px] font-semibold text-[#fc4c02]">
            {profiles.length} cartas
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6">
        {activeTab === 'Inicio' && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#171c24] to-[#101318] p-6">
              <p className="text-xs font-bold uppercase tracking-widest text-[#fc4c02]">
                Strava × LinkedIn · Deportes de combate
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Tu carta deportiva, tu gimnasio y tu próximo sparring.
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                Crea tu carta de combate, explora atletas y coaches en CDMX y coordina sesiones sin ruido.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('Explorar')}
                  className="rounded-xl bg-[#fc4c02] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#e04300]"
                >
                  Explorar cartas
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('Mi perfil')}
                  className="rounded-xl border border-white/15 bg-[#1c222b] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#252c38]"
                >
                  Crear mi carta
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#14181f] p-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                Disciplinas activas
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
                    className="rounded-xl border border-white/10 bg-[#1c222b] px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:border-[#fc4c02]/60 hover:text-white"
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
            <div className="rounded-2xl border border-white/10 bg-[#14181f] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-white">
                  Cartas de combate
                </h2>
                <span className="text-xs text-slate-400">
                  {filteredProfiles.length} de {profiles.length}
                </span>
              </div>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar nombre, zona o bio..."
                  className="rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white placeholder:text-slate-500"
                />
                <select
                  value={selectedDiscipline}
                  onChange={(e) => setSelectedDiscipline(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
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
                  className="rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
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
              <p className="text-sm text-slate-400">Cargando cartas...</p>
            )}
            {profilesError && (
              <p className="text-sm text-rose-400">Error: {profilesError}</p>
            )}
            {!loadingProfiles && !profilesError && filteredProfiles.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#14181f] p-6 text-sm text-slate-400">
                No hay cartas que coincidan con ese filtro.
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProfiles.map((profile) => (
                <CombatCard
                  key={profile.id}
                  profile={profile}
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
            <section className="rounded-2xl border border-white/10 bg-[#14181f] p-5">
              <h2 className="text-lg font-bold text-white">
                Solicitar sparring o sesión
              </h2>
              {profiles.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">
                  Crea una carta en Mi carta antes de enviar una solicitud.
                </p>
              ) : (
                <form onSubmit={handleSendRequest} className="mt-4 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300">
                        Tu nombre
                      </label>
                      <input
                        type="text"
                        value={requesterName}
                        onChange={(e) => setRequesterName(e.target.value)}
                        placeholder="Ej. Diego Herrera"
                        className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300">
                        Carta destino
                      </label>
                      <select
                        value={targetProfileId}
                        onChange={(e) => setTargetProfileId(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
                      >
                        {profiles.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.full_name} ({p.primary_discipline})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300">
                        Disciplina
                      </label>
                      <select
                        value={requestDiscipline}
                        onChange={(e) => setRequestDiscipline(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
                      >
                        {DISCIPLINES.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300">
                        Zona / gimnasio
                      </label>
                      <input
                        type="text"
                        value={zoneNote}
                        onChange={(e) => setZoneNote(e.target.value)}
                        placeholder="Ej. CDMX · Del Valle"
                        className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300">
                      Mensaje
                    </label>
                    <textarea
                      rows={2}
                      value={requestMessage}
                      onChange={(e) => setRequestMessage(e.target.value)}
                      placeholder="Ej. 5 rounds técnicos el sábado a las 10:00."
                      className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
                    />
                  </div>

                  {requestError && (
                    <p className="text-sm text-rose-400">{requestError}</p>
                  )}
                  {requestFeedback && (
                    <p className="text-sm text-emerald-400">{requestFeedback}</p>
                  )}

                  <button
                    type="submit"
                    disabled={sendingRequest}
                    className="rounded-xl bg-[#fc4c02] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                  >
                    {sendingRequest ? 'Enviando...' : 'Enviar solicitud'}
                  </button>
                </form>
              )}
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#14181f] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-white">
                  Solicitudes recientes
                </h2>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-1.5 text-sm text-white"
                >
                  <option value="Todas">Todos los estados</option>
                  {REQUEST_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {loadingRequests && (
                <p className="mt-3 text-sm text-slate-400">Cargando...</p>
              )}
              {requestsError && (
                <p className="mt-3 text-sm text-rose-400">{requestsError}</p>
              )}
              {!loadingRequests && !requestsError && filteredRequests.length === 0 && (
                <p className="mt-3 text-sm text-slate-400">
                  No hay solicitudes con ese estado.
                </p>
              )}

              <ul className="mt-4 space-y-3">
                {filteredRequests.map((req) => (
                  <li
                    key={req.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-white/10 bg-[#0b0d10] p-4"
                  >
                    <div>
                      <p className="font-bold text-white">
                        {req.requester_name} → {req.target_name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {req.discipline} · {req.zone_note} ·{' '}
                        <span className="font-semibold text-[#fc4c02]">
                          {req.status || 'Pendiente'}
                        </span>
                      </p>
                      {req.message && (
                        <p className="mt-1 text-sm text-slate-300">{req.message}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={updatingRequestId === req.id}
                        onClick={() => handleUpdateRequestStatus(req.id, 'Aceptada')}
                        className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                      >
                        Aceptar
                      </button>
                      <button
                        type="button"
                        disabled={updatingRequestId === req.id}
                        onClick={() => handleUpdateRequestStatus(req.id, 'Rechazada')}
                        className="rounded-xl border border-white/15 bg-[#1c222b] px-3 py-1.5 text-xs font-semibold text-slate-200 disabled:opacity-50"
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

        {activeTab === 'Clasificación' && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-white/10 bg-[#14181f] p-5">
              <h2 className="text-lg font-bold text-white">
                Ranking por solicitudes de sparring
              </h2>
              <ol className="mt-4 space-y-2">
                {rankingData.map((p, idx) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0b0d10] px-4 py-3"
                  >
                    <div>
                      <span className="mr-2 font-black text-[#fc4c02]">
                        #{idx + 1}
                      </span>
                      <span className="font-bold text-white">{p.full_name}</span>
                      <span className="ml-2 text-xs text-slate-400">
                        {p.primary_discipline} · {p.city_zone}
                      </span>
                    </div>
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200">
                      {p.requestsCount}
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#14181f] p-5">
              <h2 className="text-lg font-bold text-white">
                Cartas por disciplina
              </h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {disciplineCounts.map(([discipline, count]) => (
                  <li
                    key={discipline}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b0d10] px-3.5 py-2.5 text-sm"
                  >
                    <span className="text-slate-200">{discipline}</span>
                    <span className="font-bold text-[#fc4c02]">{count}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {activeTab === 'Mi perfil' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-white/10 bg-[#14181f] p-5">
              <h2 className="text-lg font-bold text-white">
                Arma tu carta de combate
              </h2>
              <form onSubmit={handleCreateProfile} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Nombre completo
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ej. Durga"
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300">
                      Rol
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300">
                      Nivel
                    </label>
                    <select
                      value={skillLevel}
                      onChange={(e) => setSkillLevel(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
                    >
                      {SKILL_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300">
                      Disciplina principal
                    </label>
                    <select
                      value={primaryDiscipline}
                      onChange={(e) => setPrimaryDiscipline(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
                    >
                      {DISCIPLINES.map((discipline) => (
                        <option key={discipline} value={discipline}>
                          {discipline}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300">
                      Zona / Alcaldía
                    </label>
                    <input
                      type="text"
                      value={cityZone}
                      onChange={(e) => setCityZone(e.target.value)}
                      placeholder="Ej. CDMX · Tlalpan"
                      className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Foto deportiva (URL opcional)
                  </label>
                  <input
                    type="url"
                    value={photoUrl}
                    onChange={(e) => setPhotoUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Bio / horarios / disponibilidad
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Ej. Disponible para sparring técnico mañanas o tardes."
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-white"
                  />
                </div>

                {saveError && <p className="text-sm text-rose-400">{saveError}</p>}
                {saveMessage && (
                  <p className="text-sm text-emerald-400">{saveMessage}</p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-[#fc4c02] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                >
                  {saving ? 'Guardando carta...' : 'Guardar carta de combate'}
                </button>
              </form>
            </section>

            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Vista previa en vivo
              </p>
              <CombatCard
                profile={previewProfile}
                onSparrow={() => setActiveTab('Encuentros')}
                onShare={handleShareCard}
                copiedId={copiedId}
              />
            </div>
          </div>
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/10 bg-[#0b0d10]/95 px-1 py-1.5 backdrop-blur md:hidden">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl py-2 text-[11px] font-bold ${
              activeTab === tab.id
                ? 'bg-[#fc4c02] text-white'
                : 'text-slate-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
