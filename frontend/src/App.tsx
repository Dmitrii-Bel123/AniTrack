import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { type ReactNode } from 'react';
import Layout from './components/layout/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import AnimeDetail from './pages/AnimeDetail';

import MyList from './pages/MyList';
import Search from './pages/Search';
import Stats from './pages/Stats';
import Clubs from './pages/Clubs';
import ClubDetail from './pages/ClubDetail';
import ClubAnime from './pages/ClubAnime';
import Profile from './pages/Profile';

function PrivateRoute({ children }: { children: ReactNode }) {
  const token = localStorage.getItem('access');
  return token ? <>{children}</> : <Navigate to="/login" />;
}

function AppLayout({ children }: { children: ReactNode }) {
  return (
    <PrivateRoute>
      <Layout>{children}</Layout>
    </PrivateRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Публичные */}
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Защищённые — все через Layout */}
        <Route path="/"        element={<AppLayout><MyList /></AppLayout>} />
        <Route path="/list"    element={<Navigate to="/" replace />} />
        <Route path="/list/:id" element={<AppLayout><AnimeDetail /></AppLayout>} />
        <Route path="/search"  element={<AppLayout><Search /></AppLayout>} />
        <Route path="/stats"   element={<AppLayout><Stats /></AppLayout>} />
        <Route path="/clubs" element={<AppLayout><Clubs /></AppLayout>} />
        <Route path="/clubs/:clubId" element={<AppLayout><ClubDetail /></AppLayout>} />
        <Route path="/clubs/:clubId/anime/:malId" element={<AppLayout><ClubAnime /></AppLayout>} />
        <Route path="/profile" element={<AppLayout><Profile /></AppLayout>} />
      </Routes>
    </BrowserRouter>
  );
}