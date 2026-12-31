/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AtlasLayout } from './components/AtlasLayout';
import { AboutPage, MethodologyPage } from './pages/AboutMethodologyPages';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ConservationPage } from './pages/ConservationPage';
import { EcosystemsPage } from './pages/EcosystemsPage';
import { ExplorePage } from './pages/ExplorePage';
import { HomePage } from './pages/HomePage';
import { LocationsPage } from './pages/LocationsPage';
import { SouthPunjabPage } from './pages/SouthPunjabPage';
import { SpeciesProfilePage } from './pages/SpeciesProfilePage';

function ScrollToTopOnRoute() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="max-w-[780px] mx-auto px-5 md:px-8 py-24 text-center">
      <p className="font-mono text-xs text-[#646b66] dark:text-[#8f9892]">404 · Page not found</p>
      <h1 className="mt-3 font-serif text-4xl font-medium text-[#1c201d] dark:text-[#eeede7]">
        This atlas route does not exist
      </h1>
      <p className="mt-3 text-sm text-[#545b56] dark:text-[#9fa8a2]">
        The page may have moved or the URL may contain a typo.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link to="/" className="px-5 py-2.5 text-sm font-medium bg-[#173326] text-white">
          Return Home
        </Link>
        <Link
          to="/explore"
          className="px-5 py-2.5 text-sm font-medium border border-[#d2cabd] dark:border-[#333e37]"
        >
          Explore Species
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTopOnRoute />
      <AtlasLayout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/species/:slug" element={<SpeciesProfilePage />} />
          <Route path="/locations" element={<LocationsPage />} />
          <Route path="/south-punjab" element={<SouthPunjabPage />} />
          <Route path="/ecosystems" element={<EcosystemsPage />} />
          <Route path="/conservation" element={<ConservationPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/methodology" element={<MethodologyPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AtlasLayout>
    </BrowserRouter>
  );
}
