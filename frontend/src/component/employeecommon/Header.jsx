import React from 'react';
import { Menu, Bell } from 'lucide-react';
import { useAuth } from '../../context/authContext';

export default function Header({ setSidebarOpen }) {
  const { user } = useAuth();

  return (
    <header className="bg-blue-600 text-white px-6 py-3 flex items-center justify-between shadow-sm">
      <div className="flex items-center gap-4">
        <button
          onClick={() => setSidebarOpen(true)}
          className="lg:hidden p-1 rounded-md hover:bg-blue-700 text-white"
        >
          <Menu size={22} />
        </button>
      </div>

      <div className="flex items-center gap-4">
        <button className="relative p-1.5 rounded-full hover:bg-blue-700">
          <Bell size={20} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full"></span>
        </button>
        <div className="flex items-center gap-3 border-l border-blue-500 pl-4">
          <span className="text-xs font-medium">{user?.name || 'Selam Tesfaye'}</span>
          <img
            src={user?.avatar || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150'}
            alt="User"
            className="w-8 h-8 rounded-full border border-white object-cover"
          />
        </div>
      </div>
    </header>
  );
}