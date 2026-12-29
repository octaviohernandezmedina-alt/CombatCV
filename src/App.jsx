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
const SKILL_LEVELS = ['Principiante', 'Intermedio', 'Avanzado', 'Competidor', 'Profesional'];
const TABS = ['Inicio', 'Explorar', 'Encuentros', 'Clasificación', 'Mi perfil'];

export default function App() {
  const [activeTab, setActiveTab] = useState('Inicio');
  const [profiles, setProfiles] = useState([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [profilesError, setProfilesError] = useState('');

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
      setProfiles(data || []);
    }
    setLoadingProfiles(false);
  }

  useEffect(() => {
    loadProfiles();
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
          Fase 2 · Roles y filtros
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
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <p className="font-semibold">{profile.full_name}</p>
                  <p className="text-sm text-slate-600">
                    {(profile.role || 'Atleta')} · {(profile.skill_level || 'Principiante')} · {profile.primary_discipline} · {profile.city_zone}
                  </p>
                  {profile.bio && (
                    <p className="mt-1 text-sm text-slate-700">{profile.bio}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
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
