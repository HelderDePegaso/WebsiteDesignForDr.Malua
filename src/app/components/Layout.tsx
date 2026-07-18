import { useState } from "react";
import { Outlet, NavLink, Link, useLocation } from "react-router";
import { Menu, X, Phone, Mail, MapPin } from "lucide-react";

const ANCHOR_LINKS = [
  { label: "Sobre", href: "#sobre" },
  { label: "Serviços", href: "#servicos" },
  { label: "Abordagem", href: "#abordagem" },
  { label: "Depoimentos", href: "#depoimentos" },
  { label: "Contacto", href: "#contacto" },
];

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === "/";

  return (
    <div className="min-h-screen bg-background text-foreground font-['Plus_Jakarta_Sans',sans-serif]">
      {/* NAV */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex flex-col leading-none">
            <span className="font-['Fraunces',serif] font-[300] text-lg tracking-tight text-primary">
              Dr. José Malua
            </span>
            <span className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground">
              Psicólogo Clínico · Ordem nº 42.817
            </span>
          </Link>

          <ul className="hidden md:flex items-center gap-8">
            {ANCHOR_LINKS.map((l) => (
              <li key={l.label}>
                {isHome ? (
                  <a
                    href={l.href}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
                  >
                    {l.label}
                  </a>
                ) : (
                  <Link
                    to={`/${l.href}`}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
                  >
                    {l.label}
                  </Link>
                )}
              </li>
            ))}
            <li>
              <NavLink
                to="/artigos"
                className={({ isActive }) =>
                  `text-sm transition-colors duration-200 ${
                    isActive
                      ? "text-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground"
                  }`
                }
              >
                Artigos
              </NavLink>
            </li>
          </ul>

          <Link
            to="/#contacto"
            className="hidden md:inline-flex items-center gap-2 bg-primary text-primary-foreground text-sm px-5 py-2 hover:bg-primary/90 transition-colors duration-200"
          >
            Marcar Consulta
          </Link>

          <button
            className="md:hidden text-foreground"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden bg-background border-t border-border px-6 py-4 flex flex-col gap-4">
            {ANCHOR_LINKS.map((l) => (
              <a
                key={l.label}
                href={isHome ? l.href : `/${l.href}`}
                className="text-sm text-muted-foreground"
                onClick={() => setMenuOpen(false)}
              >
                {l.label}
              </a>
            ))}
            <NavLink
              to="/artigos"
              className={({ isActive }) =>
                `text-sm ${isActive ? "text-foreground font-medium" : "text-muted-foreground"}`
              }
              onClick={() => setMenuOpen(false)}
            >
              Artigos
            </NavLink>
            <Link
              to="/#contacto"
              className="text-sm bg-primary text-primary-foreground px-4 py-2 text-center"
              onClick={() => setMenuOpen(false)}
            >
              Marcar Consulta
            </Link>
          </div>
        )}
      </nav>

      {/* PAGE CONTENT */}
      <main className="pt-16">
        <Outlet />
      </main>

      {/* FOOTER */}
      <footer className="bg-primary text-primary-foreground py-12">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-primary-foreground/15">
            <div>
              <div className="font-['Fraunces',serif] font-[300] text-xl mb-1">Dr. José Malua</div>
              <div className="text-xs tracking-[0.15em] uppercase text-primary-foreground/50">
                Psicólogo Clínico · OPP nº 42.817
              </div>
              <p className="text-xs text-primary-foreground/55 leading-relaxed mt-4 max-w-xs">
                Consultório em Lisboa. Atendimento presencial e online para todo o país.
              </p>
            </div>
            <div>
              <div className="text-xs tracking-widest uppercase text-primary-foreground/50 mb-4">Navegação</div>
              <ul className="space-y-2">
                {[...ANCHOR_LINKS, { label: "Artigos", href: "/artigos" }].map((l) => (
                  <li key={l.label}>
                    <Link
                      to={l.href.startsWith("#") ? `/${l.href}` : l.href}
                      className="text-sm text-primary-foreground/70 hover:text-primary-foreground transition-colors"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-xs tracking-widest uppercase text-primary-foreground/50 mb-4">Horário</div>
              <div className="space-y-1.5 text-sm text-primary-foreground/70">
                <div className="flex justify-between gap-6"><span>Segunda – Sexta</span><span>9h – 20h</span></div>
                <div className="flex justify-between gap-6"><span>Sábado</span><span>10h – 14h</span></div>
                <div className="flex justify-between gap-6"><span>Domingo</span><span>Fechado</span></div>
              </div>
              <div className="mt-5 space-y-2">
                {[
                  { Icon: Phone, label: "+351 912 345 678" },
                  { Icon: Mail, label: "jose.malua@psicologia.pt" },
                  { Icon: MapPin, label: "Av. da Liberdade, 210 · Lisboa" },
                ].map(({ Icon, label }) => (
                  <div key={label} className="flex items-center gap-2">
                    <Icon size={12} className="text-primary-foreground/50 shrink-0" />
                    <span className="text-xs text-primary-foreground/60">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-primary-foreground/40">
            <span>© 2024 Dr. José Malua. Todos os direitos reservados.</span>
            <span>Membro da Ordem dos Psicólogos Portugueses</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
