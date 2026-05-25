// Users API Routes
import { Router, Request, Response } from 'express';
import { User, UserRole } from '../../types/index.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Synthetic user data
const users = new Map<string, User>([
  ['mso-001', {
    id: 'mso-001',
    email: 'sarah.chen@zava.com',
    firstName: 'Sarah',
    lastName: 'Chen',
    fullName: 'Dr. Sarah Chen',
    name: 'Dr. Sarah Chen',
    role: 'mso',
    department: 'Medical Safety - Interventional Oncology',
    title: 'Medical Safety Officer',
    avatar: undefined,
    permissions: ['document:create', 'document:read', 'document:update', 'comment:create', 'comment:resolve'],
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
    lastLoginAt: new Date('2025-01-20T08:30:00'),
    createdAt: new Date('2023-06-15'),
  }],
  ['mso-002', {
    id: 'mso-002',
    email: 'michael.torres@zava.com',
    firstName: 'Michael',
    lastName: 'Torres',
    fullName: 'Dr. Michael Torres',
    name: 'Dr. Michael Torres',
    role: 'mso',
    department: 'Medical Safety - Interventional Oncology',
    title: 'Medical Safety Officer',
    avatar: undefined,
    permissions: ['document:create', 'document:read', 'document:update', 'comment:create', 'comment:resolve'],
    preferences: {
      theme: 'dark',
      notifications: {
        email: true,
        inApp: true,
        desktop: false,
        assignmentAlerts: true,
        approvalAlerts: true,
        commentMentions: true,
        deadlineReminders: true,
      },
      defaultView: 'kanban',
      timezone: 'America/Chicago',
      language: 'en',
    },
    isActive: true,
    lastLoginAt: new Date('2025-01-20T09:15:00'),
    createdAt: new Date('2022-03-10'),
  }],
  ['senior-mso-001', {
    id: 'senior-mso-001',
    email: 'jennifer.wu@zava.com',
    firstName: 'Jennifer',
    lastName: 'Wu',
    fullName: 'Dr. Jennifer Wu',
    name: 'Dr. Jennifer Wu',
    role: 'senior_mso',
    department: 'Medical Safety - Interventional Oncology',
    title: 'Senior Medical Safety Officer',
    avatar: undefined,
    permissions: ['document:create', 'document:read', 'document:update', 'document:approve', 'comment:create', 'comment:resolve', 'workflow:manage'],
    preferences: {
      theme: 'system',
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
    lastLoginAt: new Date('2025-01-20T07:45:00'),
    createdAt: new Date('2020-08-20'),
  }],
  ['manager-001', {
    id: 'manager-001',
    email: 'robert.kim@zava.com',
    firstName: 'Robert',
    lastName: 'Kim',
    fullName: 'Robert Kim',
    name: 'Robert Kim',
    role: 'manager',
    department: 'Medical Safety - Interventional Oncology',
    title: 'Safety Manager',
    avatar: undefined,
    permissions: ['document:create', 'document:read', 'document:update', 'document:approve', 'document:archive', 'comment:create', 'comment:resolve', 'workflow:manage', 'user:manage'],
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
      defaultView: 'grid',
      timezone: 'America/New_York',
      language: 'en',
    },
    isActive: true,
    lastLoginAt: new Date('2025-01-19T16:30:00'),
    createdAt: new Date('2018-11-05'),
  }],
]);

// Get all users
router.get('/', (_req: Request, res: Response) => {
  const allUsers = Array.from(users.values()).map(u => ({
    ...u,
    // Don't expose sensitive data
  }));
  res.json({
    success: true,
    data: allUsers,
    metadata: { total: allUsers.length },
  });
});

// Get current user (mock authentication)
router.get('/me', (req: Request, res: Response) => {
  // In production, this would use JWT or session
  const userId = req.headers['x-user-id'] as string || 'mso-001';
  const user = users.get(userId);
  
  if (!user) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'User not found' },
    });
  }
  
  res.json({ success: true, data: user });
});

// Get user by ID
router.get('/:id', (req: Request, res: Response) => {
  const user = users.get(req.params.id);
  if (!user) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'User not found' },
    });
  }
  res.json({ success: true, data: user });
});

// Get users by role
router.get('/role/:role', (req: Request, res: Response) => {
  const role = req.params.role as UserRole;
  const filteredUsers = Array.from(users.values()).filter(u => u.role === role);
  res.json({
    success: true,
    data: filteredUsers,
    metadata: { total: filteredUsers.length },
  });
});

// Update user preferences
router.put('/:id/preferences', (req: Request, res: Response) => {
  const user = users.get(req.params.id);
  if (!user) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'User not found' },
    });
  }

  user.preferences = {
    ...user.preferences,
    ...req.body,
  };

  users.set(req.params.id, user);
  res.json({ success: true, data: user });
});

// Mock login
router.post('/login', (req: Request, res: Response) => {
  const { email } = req.body;
  const user = Array.from(users.values()).find(u => u.email === email);
  
  if (!user) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' },
    });
  }

  user.lastLoginAt = new Date();
  users.set(user.id, user);

  res.json({
    success: true,
    data: {
      user,
      token: `mock-jwt-token-${user.id}-${Date.now()}`,
    },
  });
});

export { router as usersRouter };
