// Authentication Hook
import React from 'react';
import { create } from 'zustand';
import { User, AuthState } from '../types';

interface AuthStore extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
  switchUser: (userId: string) => void;
  availableUsers: User[];
}

// Mock users for demo - 3 personas
const mockUsers: User[] = [
  {
    id: 'mso-001',
    email: 'sarah.chen@zava.com',
    firstName: 'Sarah',
    lastName: 'Chen',
    fullName: 'Dr. Sarah Chen',
    name: 'Dr. Sarah Chen',
    role: 'mso',
    department: 'Medical Safety - Interventional Oncology',
    title: 'Medical Safety Officer',
    avatar: '/avatars/sarah-chen.svg',
    permissions: ['document:create', 'document:read', 'document:update', 'comment:create', 'comment:resolve', 'document:export'],
    preferences: {
      theme: 'light',
      notifications: {
        email: true,
        inApp: true,
        desktop: true,
        assignmentAlerts: true,
        approvalAlerts: true,
        commentMentions: true,
        deadlineReminders: true,
      },
      defaultView: 'list',
      timezone: 'America/New_York',
      language: 'en',
    },
    isActive: true,
    lastLoginAt: new Date(),
    createdAt: new Date('2023-06-15'),
  },
  {
    id: 'mso-002',
    email: 'michael.torres@zava.com',
    firstName: 'Michael',
    lastName: 'Torres',
    fullName: 'Dr. Michael Torres',
    name: 'Dr. Michael Torres',
    role: 'mso',
    department: 'Medical Safety - Interventional Oncology',
    title: 'Medical Safety Officer',
    avatar: '/avatars/michael-torres.svg',
    permissions: ['document:create', 'document:read', 'document:update', 'comment:create', 'comment:resolve', 'document:export'],
    preferences: {
      theme: 'light',
      notifications: {
        email: true,
        inApp: true,
        desktop: true,
        assignmentAlerts: true,
        approvalAlerts: true,
        commentMentions: true,
        deadlineReminders: true,
      },
      defaultView: 'list',
      timezone: 'America/New_York',
      language: 'en',
    },
    isActive: true,
    lastLoginAt: new Date(),
    createdAt: new Date('2022-03-10'),
  },
  {
    id: 'senior-mso-001',
    email: 'jennifer.wu@zava.com',
    firstName: 'Jennifer',
    lastName: 'Wu',
    fullName: 'Dr. Jennifer Wu',
    name: 'Dr. Jennifer Wu',
    role: 'senior_mso',
    department: 'Medical Safety - Interventional Oncology',
    title: 'Senior Medical Safety Officer',
    avatar: '/avatars/jennifer-wu.svg',
    permissions: ['document:create', 'document:read', 'document:update', 'document:approve', 'document:export', 'document:archive', 'comment:create', 'comment:resolve', 'workflow:manage'],
    preferences: {
      theme: 'light',
      notifications: {
        email: true,
        inApp: true,
        desktop: true,
        assignmentAlerts: true,
        approvalAlerts: true,
        commentMentions: true,
        deadlineReminders: true,
      },
      defaultView: 'list',
      timezone: 'America/New_York',
      language: 'en',
    },
    isActive: true,
    lastLoginAt: new Date(),
    createdAt: new Date('2020-09-01'),
  },
];

// User passwords for demo (in production, use hashed passwords)
const userPasswords: Record<string, string> = {
  'sarah.chen@zava.com': 'demo123',
  'michael.torres@zava.com': 'demo123',
  'jennifer.wu@zava.com': 'demo123',
};

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  availableUsers: mockUsers,

  login: async (email: string, password: string) => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Find user by email
    const user = mockUsers.find(u => u.email === email);
    
    // Validate user exists and password matches
    if (!user || userPasswords[email] !== password) {
      throw new Error('Invalid email or password');
    }
    
    set({
      user,
      isAuthenticated: true,
      isLoading: false,
      token: 'mock-jwt-token',
    });
  },

  logout: () => {
    set({
      user: null,
      isAuthenticated: false,
      token: undefined,
    });
  },

  setUser: (user: User) => {
    set({ user, isAuthenticated: true });
  },

  switchUser: (userId: string) => {
    const user = mockUsers.find(u => u.id === userId);
    if (user) {
      set({ user, isAuthenticated: true });
    }
  },
}));

export function useAuth() {
  const { user, isAuthenticated, isLoading, login, logout, switchUser, availableUsers } = useAuthStore();

  // Initialize auth state (set loading to false after checking)
  React.useEffect(() => {
    const timer = setTimeout(() => {
      // Only set loading to false, don't auto-login
      useAuthStore.setState({ isLoading: false });
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  return {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
    switchUser,
    availableUsers,
  };
}
