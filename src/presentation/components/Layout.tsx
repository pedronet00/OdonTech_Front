import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Users,
  // CalendarDays,
  DollarSign,
  LogOut,
  Stethoscope,
  Menu,
  X,
  Settings as SettingsIcon,
  ChevronsLeft,
  ChevronsRight,
  CalendarDays,
  UserRound,
  Rocket,
  ArrowRight,
  LayoutDashboard,
  Moon,
  Sun
} from 'lucide-react';
import { useCallback, useState } from 'react';
import { useAuth } from '../../application/contexts/AuthContext';
import { useTheme } from '../../application/contexts/ThemeContext';
import { NovidadesButton, NovidadesPanel } from './novidades/NovidadesPanel';
import { useNovidades } from './novidades/useNovidades';
import './Layout.css';
import './OnboardingAssistente.css';

export function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isSecretaria, onboardingPendente } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const themeLabel = isDark ? 'Modo claro' : 'Modo escuro';
  const mostrarAvisoOnboarding = onboardingPendente && !isSecretaria && location.pathname !== '/dashboard';
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('sidebar-collapsed') === 'true';
  });

  const novidades = useNovidades(user?.sub);
  const [isNovidadesOpen, setIsNovidadesOpen] = useState(false);
  const { carregar: carregarNovidades } = novidades;

  const openNovidades = () => {
    setIsMobileMenuOpen(false);
    setIsNovidadesOpen(true);
    carregarNovidades();
  };
  const closeNovidades = useCallback(() => setIsNovidadesOpen(false), []);

  const handleLogout = () => {
    logout();
    navigate('/entrar');
  };

  const toggleSidebar = () => {
    const newState = !isSidebarCollapsed;
    setIsSidebarCollapsed(newState);
    localStorage.setItem('sidebar-collapsed', String(newState));
  };

  return (
    <div className="layout-container animate-fade-in">
      <div className="mobile-header">
        <img
          src={isDark ? '/odontech_logo_horizontal_branco.svg' : '/odontech_logo_horizontal_azul.svg'}
          alt="OdonTech"
          className="mobile-logo"
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button className="mobile-menu-btn" onClick={toggleTheme} title={themeLabel} aria-label={themeLabel}>
            {isDark ? <Sun size={22} /> : <Moon size={22} />}
          </button>
          <NovidadesButton total={novidades.total} onClick={openNovidades} className="nov-mobile-btn" />
          <button className="mobile-menu-btn" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="mobile-overlay" onClick={() => setIsMobileMenuOpen(false)}></div>
      )}

      <aside className={`sidebar ${isMobileMenuOpen ? 'open' : ''} ${isSidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header" style={{ justifyContent: 'center', padding: '8px 20px 16px 20px' }}>
          {isSidebarCollapsed ? (
            <img src="/odontech_icone_branco.svg" alt="OdonTech" style={{ height: '40px', width: '40px' }} />
          ) : (
            <img
              src="/odontech_logo_branco.svg"
              alt="OdonTech"
              style={{ height: '120px', width: 'auto', maxWidth: '100%', objectFit: 'contain' }}
            />
          )}
        </div>

        <nav className="sidebar-nav">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setIsMobileMenuOpen(false)}
            title="Início"
          >
            <LayoutDashboard className="nav-icon" />
            {!isSidebarCollapsed && <span>Início</span>}
          </NavLink>

          <NavLink
            to="/agenda"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setIsMobileMenuOpen(false)}
            title="Agenda"
          >
            <CalendarDays className="nav-icon" />
            {!isSidebarCollapsed && <span>Agenda</span>}
          </NavLink>

          {!isSecretaria && (
            <NavLink
              to="/financeiro"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setIsMobileMenuOpen(false)}
              title="Financeiro"
            >
              <DollarSign className="nav-icon" />
              {!isSidebarCollapsed && <span>Financeiro</span>}
            </NavLink>
          )}

          <NavLink
            to="/pacientes"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setIsMobileMenuOpen(false)}
            end
            title="Pacientes"
          >
            <Users className="nav-icon" />
            {!isSidebarCollapsed && <span>Pacientes</span>}
          </NavLink>

          <NavLink
            to="/profissionais"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setIsMobileMenuOpen(false)}
            title="Profissionais"
          >
            <Stethoscope className="nav-icon" />
            {!isSidebarCollapsed && <span>Profissionais</span>}
          </NavLink>

          <NavLink
            to="/configuracoes"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setIsMobileMenuOpen(false)}
            title="Configurações"
          >
            <SettingsIcon className="nav-icon" />
            {!isSidebarCollapsed && <span>Configurações</span>}
          </NavLink>

          <NavLink
            to="/perfil"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setIsMobileMenuOpen(false)}
            title="Meu perfil"
          >
            <UserRound className="nav-icon" />
            {!isSidebarCollapsed && <span>Meu perfil</span>}
          </NavLink>

          <NovidadesButton
            total={novidades.total}
            onClick={openNovidades}
            className="nav-item w-full nav-item-button"
            showLabel={!isSidebarCollapsed}
          />

          <button
            className="nav-item w-full nav-item-button"
            onClick={toggleTheme}
            title={themeLabel}
            aria-label={themeLabel}
          >
            {isDark ? <Sun className="nav-icon" /> : <Moon className="nav-icon" />}
            {!isSidebarCollapsed && <span>{themeLabel}</span>}
          </button>

          <button
            className="nav-item w-full"
            onClick={handleLogout}
            title="Sair do Sistema"
            style={{
              border: 'none',
              background: 'transparent',
              color: '#ef4444',
              marginBottom: '12px'
            }}
          >
            <LogOut className="nav-icon" style={{ color: '#ef4444' }} />
            {!isSidebarCollapsed && <span style={{ fontWeight: 600 }}>Sair do Sistema</span>}
          </button>
        </nav>

        <div style={{ padding: '0 12px', marginTop: 'auto', marginBottom: '16px' }}>
          {!isSidebarCollapsed && (
            <Link
              to="/perfil"
              className="user-profile user-profile-link"
              onClick={() => setIsMobileMenuOpen(false)}
              title="Meu perfil"
              style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '16px' }}
            >
              <div className="user-avatar">{user?.nome?.substring(0, 1).toUpperCase() || 'US'}</div>
              <div className="user-info">
                <span className="user-name">{user?.nome || 'Usuário'}</span>
                <span className="user-role">
                  {isSecretaria ? `Secretária · ${user?.clinica_nome ?? ''}` : user?.clinica_nome || 'Admin'}
                </span>
              </div>
            </Link>
          )}
          {isSidebarCollapsed && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <Link to="/perfil" className="user-avatar" title="Meu perfil" aria-label="Meu perfil">
                {user?.nome?.substring(0, 1).toUpperCase() || 'US'}
              </Link>
            </div>
          )}
        </div>

        <button
          className="sidebar-toggle-btn"
          onClick={toggleSidebar}
          title={isSidebarCollapsed ? 'Expandir menu' : 'Recolher menu'}
        >
          {isSidebarCollapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
        </button>
      </aside>

      <main className="main-content">
        <div className="content-wrapper">
          {mostrarAvisoOnboarding && (
            <div className="onb-banner" role="status">
              <span><Rocket size={16} /> A configuração inicial da clínica ainda não foi concluída.</span>
              <Link to="/dashboard">Continuar configuração <ArrowRight size={14} /></Link>
            </div>
          )}
          <Outlet />
        </div>
        <footer className="app-footer">
          Feito por{' '}
          <a href="https://agnustech.com.br/" target="_blank" rel="noopener noreferrer">
            Agnus
          </a>
        </footer>
      </main>

      {isNovidadesOpen && (
        <NovidadesPanel
          novidades={novidades.novidades}
          loading={novidades.loading}
          error={novidades.error}
          onClose={closeNovidades}
          onRetry={carregarNovidades}
          onMarcarComoVista={novidades.marcarComoVista}
          onMarcarTodas={novidades.marcarTodasComoVistas}
        />
      )}
    </div>
  );
}
