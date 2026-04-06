import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Bell, LogOut, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const Navbar = () => {
  const { user, logout, isOrganizer, isSeeker } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <nav className="border-b bg-white sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-6 py-4">
        <div className="flex justify-between items-center">
          <Link to={isOrganizer ? '/organizer/dashboard' : '/seeker/dashboard'}>
            <h1 className="text-2xl font-bold text-primary">MeetPulse</h1>
          </Link>

          <div className="flex items-center gap-4">
            {isOrganizer && (
              <>
                <Link to="/organizer/dashboard">
                  <Button variant="ghost">Dashboard</Button>
                </Link>
                <Link to="/organizer/forms">
                  <Button variant="ghost">My Forms</Button>
                </Link>
                <Link to="/organizer/create-form">
                  <Button variant="default">Create Form</Button>
                </Link>
              </>
            )}

            {isSeeker && (
              <>
                <Link to="/seeker/dashboard">
                  <Button variant="ghost">Dashboard</Button>
                </Link>
                <Link to="/seeker/submissions">
                  <Button variant="ghost">My Submissions</Button>
                </Link>
              </>
            )}

            <div className="flex items-center gap-2 border-l pl-4">
              <div className="text-sm">
                <div className="font-medium">{user.full_name}</div>
                <div className="text-muted-foreground capitalize">{user.role}</div>
              </div>
              <Button variant="ghost" size="icon" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;