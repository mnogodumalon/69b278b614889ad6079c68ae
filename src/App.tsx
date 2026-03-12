import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import FunktionenPage from '@/pages/FunktionenPage';
import TastenPage from '@/pages/TastenPage';
import TastengruppenPage from '@/pages/TastengruppenPage';
import TastenbelegungPage from '@/pages/TastenbelegungPage';
import SchnellkonfigurationPage from '@/pages/SchnellkonfigurationPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="funktionen" element={<FunktionenPage />} />
          <Route path="tasten" element={<TastenPage />} />
          <Route path="tastengruppen" element={<TastengruppenPage />} />
          <Route path="tastenbelegung" element={<TastenbelegungPage />} />
          <Route path="schnellkonfiguration" element={<SchnellkonfigurationPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}