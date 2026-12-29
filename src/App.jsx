import { useEffect, useState } from 'react';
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

const TABS = ['Inicio', 'Explorar', 'Encuentros', 'Clasificación', 'Mi perfil'];

export default function App() {
  const [activeTab, setActiveTab] = useState('Inicio');
  const [profiles, setProfiles] = useState([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [profilesError, setProfilesError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProfiles() {
      setLoadingProfiles(true);
      setProfilesError('');

      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, primary_discipline, city_zone, bio')
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        setProfilesError(error.message);
      } else {
        setProfiles(data || []);
      }
      setLoadingProfiles(false);
    }

    loadProfiles();
    return () => {
      active = false;
    };
  }, []);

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
          Fase 1 · Conectado a Supabase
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
          <h2 className="text-lg font-semibold">Perfiles en CombatCV</h2>
          {loadingProfiles && (
            <p className="mt-3 text-sm text-slate-600">Cargando perfiles...</p>
          )}
          {profilesError && (
            <p className="mt-3 text-sm text-red-600">
              No se pudieron cargar los perfiles: {profilesError}
            </p>
          )}
          {!loadingProfiles && !profilesError && profiles.length === 0 && (
            <p className="mt-3 text-sm text-slate-600">
              La tabla profiles está lista, pero todavía no hay registros guardados.
            </p>
          )}
          {!loadingProfiles && profiles.length > 0 && (
            <ul className="mt-4 space-y-3">
              {profiles.map((profile) => (
                <li
                  key={profile.id}
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <p className="font-semibold">{profile.full_name}</p>
                  <p className="text-sm text-slate-600">
                    {profile.primary_discipline} · {profile.city_zone}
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

      {activeTab !== 'Inicio' && activeTab !== 'Explorar' && (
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
