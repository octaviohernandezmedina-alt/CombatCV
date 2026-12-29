const navItems = ['Inicio', 'Explorar', 'Encuentros', 'Clasificación', 'Mi perfil']

const disciplines = [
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
]

export default function App() {
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 960, margin: '0 auto', padding: 24 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28 }}>CombatCV</h1>
          <p style={{ margin: '4px 0 0', color: '#555' }}>
            Red profesional y social de deportes de combate · CDMX
          </p>
        </div>
        <span style={{ fontSize: 12, padding: '6px 10px', borderRadius: 999, background: '#eef2ff' }}>
          Fase 0 · Base lista
        </span>
      </header>

      <nav style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
        {navItems.map((item) => (
          <span
            key={item}
            style={{ padding: '8px 14px', border: '1px solid #ddd', borderRadius: 8, fontSize: 14 }}
          >
            {item}
          </span>
        ))}
      </nav>

      <section style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: 20 }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>Disciplinas contempladas desde el inicio</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {disciplines.map((d) => (
            <span
              key={d}
              style={{ padding: '6px 12px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
            >
              {d}
            </span>
          ))}
        </div>
      </section>
    </div>
  )
}
