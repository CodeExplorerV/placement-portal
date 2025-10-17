import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { LogOut, User, Briefcase, MessageCircle, LayoutDashboard } from 'lucide-react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50" data-testid="main-navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center space-x-8">
            <Link to="/" className="text-xl font-bold text-teal-600" data-testid="navbar-logo">
              Campus Placement Portal
            </Link>
            <div className="hidden md:flex space-x-4">
              <Link to="/drives" data-testid="navbar-drives-link">
                <Button variant="ghost" className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4" />
                  Drives
                </Button>
              </Link>
              <Link to="/chatbot" data-testid="navbar-chatbot-link">
                <Button variant="ghost" className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4" />
                  AI Assistant
                </Button>
              </Link>
              <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} data-testid="navbar-dashboard-link">
                <Button variant="ghost" className="flex items-center gap-2">
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </Button>
              </Link>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600" data-testid="navbar-user-name">
              {user.name} ({user.role})
            </span>
            <Button onClick={handleLogout} variant="outline" size="sm" className="flex items-center gap-2" data-testid="navbar-logout-button">
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};