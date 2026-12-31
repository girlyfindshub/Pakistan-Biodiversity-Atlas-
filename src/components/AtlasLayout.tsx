import { Menu, Moon, Search, Sun, X } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { getStoredTheme, setStoredTheme, type AtlasTheme } from '../utils/storage';
import { AtlasLogo } from './AtlasLogo';

const SIDEBAR_GROUPS = [
  {
    heading: 'Explore the Atlas',
    links: [
      { label: 'Home', to: '/' },
      { label: 'Explore Species', to: '/explore' },
      { label: 'Animals', to: '/explore?kingdom=Animalia' },
      { label: 'Plants', to: '/explore?kingdom=Plantae' },
      { label: 'Fungi & Other Organisms', to: '/explore?kingdom=Fungi_Other' },
    ],
  },
  {
    heading: 'Geography & Ecology',
    links: [
      { label: 'Explore by Location', to: '/locations' },
      { label: 'South Punjab Explorer', to: '/south-punjab' },
      { label: 'Ecosystems & Habitats', to: '/ecosystems' },
      { label: 'Conservation', to: '/conservation' },
    ],
  },
  {
    heading: 'Transparency & Reference',
    links: [
      { label: 'Data Quality & Bias Auditor', to: '/analytics' },
      { label: 'About the Atlas', to: '/about' },
      { label: 'Sources & Methodology', to: '/methodology' },
    ],
  },
];

const TOP_NAV_LINKS = [
  { label: 'Explore', to: '/explore' },
  { label: 'South Punjab', to: '/south-punjab' },
  { label: 'Locations', to: '/locations' },
  { label: 'Ecosystems', to: '/ecosystems' },
  { label: 'Conservation', to: '/conservation' },
];

export function AtlasLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<AtlasTheme>(() => getStoredTheme());
  const [drawerQuery, setDrawerQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    setStoredTheme(theme);
  }, [theme]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const handleDrawerSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = drawerQuery.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
    setDrawerQuery('');
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9f6] dark:bg-[#111513] text-[#1c201d] dark:text-[#ebeae4] transition-colors duration-200">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-[#faf9f6]/95 dark:bg-[#111513]/95 backdrop-blur-sm border-b border-[#dfd9cd] dark:border-[#252e29]">
        <div className="max-w-[1380px] h-full mx-auto px-4 sm:px-5 md:px-8 flex items-center justify-between gap-3 lg:gap-8">
          {/* Zone 1: Emblem + single-line wordmark */}
          <Link
            to="/"
            className="min-w-0 inline-flex items-center gap-2 sm:gap-2.5 font-serif text-[15px] sm:text-lg md:text-[19px] font-semibold tracking-tight text-[#173326] dark:text-[#e8ece9] whitespace-nowrap"
          >
            <AtlasLogo size={26} className="sm:w-7 sm:h-7" />
            <span className="truncate">Pakistan Biodiversity Atlas</span>
          </Link>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4a514c] dark:text-[#aeb6b0]"
          >
            {TOP_NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 py-1 transition-colors border-b ${
                    isActive
                      ? 'text-[#173326] dark:text-[#edf2ee] border-[#173326] dark:border-[#8eb89f]'
                      : 'border-transparent hover:text-[#173326] dark:hover:text-[#edf2ee]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: 1 primary action opening full 11-item expandable directory sidebar */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-expanded={sidebarOpen}
              aria-controls="atlas-directory-drawer"
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs font-medium text-[#faf9f6] bg-[#173326] hover:bg-[#214635] dark:bg-[#274d3b] dark:hover:bg-[#31604a] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173326]"
            >
              <Menu className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Directory</span>
            </button>
          </div>
        </div>
      </header>

      {/* Expandable Atlas Directory Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Atlas navigation directory"
          id="atlas-directory-drawer"
        >
          <button
            type="button"
            aria-label="Close directory"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-[#0d1410]/45 backdrop-blur-[1px] cursor-pointer"
          />
          <aside className="relative z-10 w-full max-w-sm bg-[#faf9f6] dark:bg-[#151a17] border-l border-[#d8d0c2] dark:border-[#2a332d] h-full overflow-y-auto flex flex-col justify-between p-6 md:p-8 shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#dfd9cd] dark:border-[#26302a]">
                <span className="inline-flex items-center gap-2.5 font-serif text-lg font-medium text-[#173326] dark:text-[#e9ecea]">
                  <AtlasLogo size={24} />
                  <span>Atlas Directory</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close directory menu"
                  className="p-2 text-[#4c534e] dark:text-[#aab2ac] hover:text-[#1c201d] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleDrawerSearch} className="mt-6">
                <label htmlFor="drawer-species-search" className="block text-xs text-[#59605b] dark:text-[#98a19b] mb-2">
                  Quick search species, genus, or district
                </label>
                <div className="flex border border-[#cfc7b8] dark:border-[#333e37] bg-white dark:bg-[#111513]">
                  <input
                    id="drawer-species-search"
                    type="text"
                    value={drawerQuery}
                    onChange={(e) => setDrawerQuery(e.target.value)}
                    placeholder="e.g. Platanista, Cholistan..."
                    className="w-full px-3 py-2.5 text-sm bg-transparent outline-none text-[#1c201d] dark:text-[#ecebe5] placeholder:text-[#7e847f]"
                  />
                  <button
                    type="submit"
                    aria-label="Search atlas"
                    className="px-3.5 text-[#173326] dark:text-[#9dc2ac] hover:bg-[#f0ece4] dark:hover:bg-[#1d2520] cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </div>
              </form>

              <div className="mt-8 space-y-7">
                {SIDEBAR_GROUPS.map((group) => (
                  <div key={group.heading}>
                    <p className="text-xs font-medium text-[#646a65] dark:text-[#8f9992] mb-2.5">
                      {group.heading}
                    </p>
                    <ul className="divide-y divide-[#ece7dc] dark:divide-[#232c27] border-t border-b border-[#ece7dc] dark:border-[#232c27]">
                      {group.links.map((item) => (
                        <li key={item.to}>
                          <Link
                            to={item.to}
                            className="block py-2.5 text-sm text-[#1c201d] dark:text-[#e6e5df] hover:text-[#173326] dark:hover:text-[#9fc6ae] transition-colors"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10 pt-5 border-t border-[#dfd9cd] dark:border-[#26302a] flex items-center justify-between gap-4">
              <span className="text-xs text-[#5d635e] dark:text-[#969f99]">
                Display appearance
              </span>
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium border border-[#d2cabd] dark:border-[#344038] text-[#1c201d] dark:text-[#ebeae4] hover:bg-[#f0ece4] dark:hover:bg-[#202923] transition-colors cursor-pointer"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Dark mode</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Light mode</span>
                  </>
                )}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full">{children}</main>

      {/* Restrained Institutional Footer */}
      <footer className="mt-20 border-t border-[#dfd9cd] dark:border-[#252e29] bg-[#f3efe7] dark:bg-[#141916]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5 font-serif text-xl font-semibold text-[#173326] dark:text-[#e8ece9]">
              <AtlasLogo size={30} />
              <span>Pakistan Biodiversity Atlas</span>
            </Link>
            <p className="mt-3 text-sm text-[#4e5550] dark:text-[#a6afa9] leading-relaxed max-w-md">
              An open, research-oriented biodiversity discovery platform documenting Pakistan’s
              verified flora, fauna, fungi, and ecosystems, with focused district-level resolution
              across South Punjab. Curated records are cross-linked with live GBIF occurrences.
            </p>
            <p className="mt-4 text-xs text-[#646b66] dark:text-[#8d9690]">
              This atlas represents an expanding baseline reference rather than an exhaustive
              national inventory.
            </p>
          </div>

          <div className="md:col-span-2">
            <p className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5] mb-3">
              Taxonomic groups
            </p>
            <ul className="space-y-2 text-sm text-[#4f5651] dark:text-[#a6afa9]">
              <li><Link to="/explore?kingdom=Animalia" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">Animals</Link></li>
              <li><Link to="/explore?kingdom=Plantae" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">Plants</Link></li>
              <li><Link to="/explore?kingdom=Fungi_Other" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">Fungi &amp; Lichens</Link></li>
              <li><Link to="/explore?group=Birds" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">Birds</Link></li>
              <li><Link to="/explore?group=Reptiles" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">Reptiles</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5] mb-3">
              Regions &amp; ecology
            </p>
            <ul className="space-y-2 text-sm text-[#4f5651] dark:text-[#a6afa9]">
              <li><Link to="/south-punjab" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">South Punjab Explorer</Link></li>
              <li><Link to="/south-punjab?district=Bahawalpur" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">Bahawalpur &amp; Cholistan</Link></li>
              <li><Link to="/locations" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">Explore by Location</Link></li>
              <li><Link to="/ecosystems" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">Ecosystems &amp; Habitats</Link></li>
              <li><Link to="/conservation" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">Conservation Status</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <p className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5] mb-3">
              Transparency
            </p>
            <ul className="space-y-2 text-sm text-[#4f5651] dark:text-[#a6afa9]">
              <li><Link to="/analytics" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">Data Quality &amp; Bias</Link></li>
              <li><Link to="/about" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">About the Atlas</Link></li>
              <li><Link to="/methodology" className="hover:text-[#173326] dark:hover:text-[#b7d6c3]">Sources &amp; Methodology</Link></li>
              <li>
                <a
                  href="https://www.gbif.org/country/PK/summary"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#173326] dark:hover:text-[#b7d6c3]"
                >
                  GBIF Pakistan
                </a>
              </li>
              <li>
                <a
                  href="https://www.iucnredlist.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#173326] dark:hover:text-[#b7d6c3]"
                >
                  IUCN Red List
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#dfd9cd] dark:border-[#252e29]">
          <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#616863] dark:text-[#8f9892]">
            <span>Pakistan Biodiversity Atlas · Independent scientific reference portal</span>
            <span>Curated baseline reviewed October 2026 · Live records via GBIF API</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
