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
const TABS = ['Inicio', 'Explorar', 'Encuentros', 'Clasificación', 'Mi perfil'];

export default function App() {
  const [activeTab, setActiveTab] = useState('Inicio');
  const [profiles, setProfiles] = useState([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [profilesError, setProfilesError] = useState('');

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
      .select('id, full_name, role, skill_level, primary_discipline, city_zone, bio')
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
        bio: bio.trim(),
      },
    ]);

    setSaving(false);

    if (error) {
      setSaveError(error.message);
      return;
    }

    setFullName('');
    setBio('');
    setSaveMessage('Perfil guardado en CombatCV.');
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

  return (
    <main className="mx-auto max-w-4xl px-6 py-10 font-sans text-slate-900">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">CombatCV</h1>
          <p className="mt-1 text-slate-600">
            Red profesional y social de deportes de combate · CDMX
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">
          Fase 3 · Gestión de encuentros
        </span>
      </header>

      <nav className="mb-8 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-lg border px-4 py-2 text-sm font-medium ${
              activeTab === tab
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </nav>

      {activeTab === 'Inicio' && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold">
            Disciplinas contempladas desde el inicio
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {DISCIPLINES.map((discipline) => (
              <span
                key={discipline}
                className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-800"
              >
                {discipline}
              </span>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'Explorar' && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Perfiles en CombatCV</h2>
            <span className="text-sm text-slate-600">
              {filteredProfiles.length} de {profiles.length}
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nombre, zona o bio..."
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={selectedDiscipline}
              onChange={(e) => setSelectedDiscipline(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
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
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="Todos">Todos los roles</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {loadingProfiles && (
            <p className="mt-4 text-sm text-slate-600">Cargando perfiles...</p>
          )}
          {profilesError && (
            <p className="mt-4 text-sm text-red-600">
              No se pudieron cargar los perfiles: {profilesError}
            </p>
          )}
          {!loadingProfiles && !profilesError && filteredProfiles.length === 0 && (
            <p className="mt-4 text-sm text-slate-600">
              No hay perfiles que coincidan con ese filtro.
            </p>
          )}
          {!loadingProfiles && !profilesError && filteredProfiles.length > 0 && (
            <ul className="mt-4 space-y-3">
              {filteredProfiles.map((profile) => (
                <li
                  key={profile.id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-slate-200 p-4"
                >
                  <div>
                    <p className="font-semibold">{profile.full_name}</p>
                    <p className="text-sm text-slate-600">
                      {profile.role || 'Atleta'} · {profile.skill_level || 'Principiante'} ·{' '}
                      {profile.primary_discipline} · {profile.city_zone}
                    </p>
                    {profile.bio && (
                      <p className="mt-1 text-sm text-slate-700">{profile.bio}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => startRequestForProfile(profile)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Pedir sparring
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {activeTab === 'Encuentros' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold">Solicitar sparring o sesión</h2>
            {profiles.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">
                Crea al menos un perfil en Mi perfil antes de enviar una solicitud.
              </p>
            ) : (
              <form onSubmit={handleSendRequest} className="mt-4 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium">Tu nombre</label>
                    <input
                      type="text"
                      value={requesterName}
                      onChange={(e) => setRequesterName(e.target.value)}
                      placeholder="Ej. Diego Herrera"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium">Perfil destino</label>
                    <select
                      value={targetProfileId}
                      onChange={(e) => setTargetProfileId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      {profiles.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name} ({p.primary_discipline})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium">Disciplina</label>
                    <select
                      value={requestDiscipline}
                      onChange={(e) => setRequestDiscipline(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      {DISCIPLINES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium">Zona / gimnasio</label>
                    <input
                      type="text"
                      value={zoneNote}
                      onChange={(e) => setZoneNote(e.target.value)}
                      placeholder="Ej. CDMX · Del Valle"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium">Mensaje</label>
                  <textarea
                    rows={2}
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    placeholder="Ej. 5 rounds ligeros el sábado por la mañana."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                {requestError && <p className="text-sm text-red-600">{requestError}</p>}
                {requestFeedback && (
                  <p className="text-sm text-emerald-700">{requestFeedback}</p>
                )}

                <button
                  type="submit"
                  disabled={sendingRequest}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  {sendingRequest ? 'Enviando...' : 'Enviar solicitud'}
                </button>
              </form>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Solicitudes recientes</h2>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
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
              <p className="mt-3 text-sm text-slate-600">Cargando solicitudes...</p>
            )}
            {requestsError && (
              <p className="mt-3 text-sm text-red-600">
                Error al cargar solicitudes: {requestsError}
              </p>
            )}
            {!loadingRequests && !requestsError && filteredRequests.length === 0 && (
              <p className="mt-3 text-sm text-slate-600">
                No hay solicitudes con ese estado.
              </p>
            )}
            {!loadingRequests && !requestsError && filteredRequests.length > 0 && (
              <ul className="mt-4 space-y-3">
                {filteredRequests.map((req) => (
                  <li
                    key={req.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-slate-200 p-4"
                  >
                    <div>
                      <p className="font-semibold">
                        {req.requester_name} → {req.target_name}
                      </p>
                      <p className="text-sm text-slate-600">
                        {req.discipline} · {req.zone_note} ·{' '}
                        <span className="font-medium text-slate-800">
                          {req.status || 'Pendiente'}
                        </span>
                      </p>
                      {req.message && (
                        <p className="mt-1 text-sm text-slate-700">{req.message}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={updatingRequestId === req.id}
                        onClick={() => handleUpdateRequestStatus(req.id, 'Aceptada')}
                        className="rounded-lg border border-emerald-700 bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
                      >
                        Aceptar
                      </button>
                      <button
                        type="button"
                        disabled={updatingRequestId === req.id}
                        onClick={() => handleUpdateRequestStatus(req.id, 'Rechazada')}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                      >
                        Rechazar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {activeTab === 'Clasificación' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold">Perfiles con más solicitudes de sparring</h2>
            {rankingData.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">
                Aún no hay perfiles suficientes para construir la clasificación.
              </p>
            ) : (
              <ol className="mt-4 space-y-2">
                {rankingData.map((p, idx) => (
                  <li
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-4 py-3"
                  >
                    <div>
                      <span className="mr-2 font-semibold text-slate-500">
                        #{idx + 1}
                      </span>
                      <span className="font-semibold">{p.full_name}</span>
                      <span className="ml-2 text-sm text-slate-600">
                        {p.primary_discipline} · {p.city_zone}
                      </span>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-800">
                      {p.requestsCount} {p.requestsCount === 1 ? 'solicitud' : 'solicitudes'}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold">Perfiles registrados por disciplina</h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {disciplineCounts.map(([discipline, count]) => (
                <li
                  key={discipline}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <span>{discipline}</span>
                  <span className="font-semibold">{count}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {activeTab === 'Mi perfil' && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold">Crear perfil deportivo</h2>
          <form onSubmit={handleCreateProfile} className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium">Nombre completo</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ej. Valeria Ortiz"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium">Rol</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium">Nivel</label>
                <select
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium">Disciplina principal</label>
              <select
                value={primaryDiscipline}
                onChange={(e) => setPrimaryDiscipline(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {DISCIPLINES.map((discipline) => (
                  <option key={discipline} value={discipline}>
                    {discipline}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium">Zona / Alcaldía</label>
              <input
                type="text"
                value={cityZone}
                onChange={(e) => setCityZone(e.target.value)}
                placeholder="Ej. CDMX · Coyoacán"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium">Bio / experiencia</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ej. Cinturón azul de BJJ, disponible para sparring."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {saveError && <p className="text-sm text-red-600">{saveError}</p>}
            {saveMessage && <p className="text-sm text-emerald-700">{saveMessage}</p>}

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar perfil'}
            </button>
          </form>
        </section>
      )}

      {activeTab !== 'Inicio' &&
        activeTab !== 'Explorar' &&
        activeTab !== 'Encuentros' &&
        activeTab !== 'Mi perfil' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold">{activeTab}</h2>
            <p className="mt-2 text-sm text-slate-600">
              Módulo en preparación sobre la base de Supabase.
            </p>
          </section>
        )}
    </main>
  );
}
