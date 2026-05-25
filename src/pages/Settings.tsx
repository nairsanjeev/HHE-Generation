import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  User,
  Bell,
  Shield,
  Palette,
  Save,
  Mail,
  Phone,
  Building,
  CheckCircle,
  Cpu,
  Zap,
  DollarSign,
  Sparkles,
  FileText,
  ChevronRight,
} from 'lucide-react';

interface AvailableModel {
  id: string;
  name: string;
  deploymentName: string;
  description: string;
  maxTokens: number;
  costPerMillion: number;
  recommended?: boolean;
  available?: boolean;
}

interface ModelSettings {
  selectedModel: string;
  fallbackModel: string;
  enableFallback: boolean;
}

export default function Settings() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'security' | 'preferences' | 'ai-models' | 'templates'>('profile');
  const [isSaving, setIsSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');

  // AI Model settings
  const [availableModels, setAvailableModels] = useState<AvailableModel[]>([]);
  const [modelSettings, setModelSettings] = useState<ModelSettings>({
    selectedModel: 'gpt-4.1',
    fallbackModel: 'gpt-4o-mini',
    enableFallback: true,
  });
  const [isLoadingModels, setIsLoadingModels] = useState(false);

  // Fetch model settings on mount
  useEffect(() => {
    const fetchModels = async () => {
      setIsLoadingModels(true);
      try {
        const res = await fetch('/api/settings/models');
        const data = await res.json();
        if (data.success) {
          setAvailableModels(data.data.availableModels);
          setModelSettings(data.data.currentSettings);
        }
      } catch (error) {
        console.error('Failed to fetch models:', error);
      } finally {
        setIsLoadingModels(false);
      }
    };
    fetchModels();
  }, []);

  // Profile state
  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '+1 (555) 123-4567',
    department: 'Medical Safety',
    title: user?.role || 'Medical Safety Officer',
    location: 'New Brunswick, NJ',
  });

  // Notification settings
  const [notifications, setNotifications] = useState({
    emailEscalations: true,
    emailApprovals: true,
    emailComments: false,
    pushEscalations: true,
    pushApprovals: true,
    pushComments: true,
    dailyDigest: false,
    weeklyReport: true,
  });

  // Preferences
  const [preferences, setPreferences] = useState({
    theme: 'light',
    language: 'en',
    timezone: 'America/New_York',
    dateFormat: 'MM/DD/YYYY',
    defaultView: 'dashboard',
  });

  const handleSave = async () => {
    setIsSaving(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsSaving(false);
    setSavedMessage('Settings saved successfully!');
    setTimeout(() => setSavedMessage(''), 3000);
  };

  const handleSaveModelSettings = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/settings/models', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(modelSettings),
      });
      const data = await res.json();
      if (data.success) {
        setSavedMessage('AI model settings saved successfully!');
        setModelSettings(data.data);
      } else {
        setSavedMessage('Failed to save settings');
      }
    } catch (error) {
      console.error('Failed to save model settings:', error);
      setSavedMessage('Failed to save settings');
    } finally {
      setIsSaving(false);
      setTimeout(() => setSavedMessage(''), 3000);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'ai-models', label: 'AI Models', icon: Cpu },
    { id: 'templates', label: 'HHE Templates', icon: FileText },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'preferences', label: 'Preferences', icon: Palette },
  ] as const;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1">Manage your account settings and preferences</p>
      </div>

      {/* Success Message */}
      {savedMessage && (
        <div className="flex items-center p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
          <CheckCircle className="w-5 h-5 mr-2" />
          {savedMessage}
        </div>
      )}

      {/* Settings Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="flex" aria-label="Settings tabs">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-zava-red text-zava-red'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4 mr-2" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Avatar */}
              <div className="flex items-center space-x-6">
                <img 
                  src={user?.avatar || '/avatars/default.svg'} 
                  alt={user?.fullName || 'User'}
                  className="w-20 h-20 rounded-full object-cover border-2 border-zava-red shadow-lg"
                />
                <div>
                  <button className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                    Change Photo
                  </button>
                  <p className="mt-2 text-xs text-gray-500">JPG, GIF or PNG. Max size 2MB.</p>
                </div>
              </div>

              {/* Profile Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                  <div className="relative">
                    <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={profile.department}
                      onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Job Title</label>
                  <input
                    type="text"
                    value={profile.title}
                    onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                  <input
                    type="text"
                    value={profile.location}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Email Notifications</h3>
                <div className="space-y-4">
                  {[
                    { key: 'emailEscalations', label: 'New Escalations', desc: 'Receive email when new escalations are assigned to you' },
                    { key: 'emailApprovals', label: 'Approval Requests', desc: 'Receive email when documents require your approval' },
                    { key: 'emailComments', label: 'Comments', desc: 'Receive email when someone comments on your documents' },
                    { key: 'dailyDigest', label: 'Daily Digest', desc: 'Receive a daily summary of all activities' },
                    { key: 'weeklyReport', label: 'Weekly Report', desc: 'Receive a weekly summary report' },
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between py-3 border-b border-gray-100">
                      <div>
                        <p className="font-medium text-gray-900">{item.label}</p>
                        <p className="text-sm text-gray-500">{item.desc}</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={notifications[item.key as keyof typeof notifications]}
                          onChange={(e) => setNotifications({ ...notifications, [item.key]: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-zava-red"></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Push Notifications</h3>
                <div className="space-y-4">
                  {[
                    { key: 'pushEscalations', label: 'New Escalations' },
                    { key: 'pushApprovals', label: 'Approval Requests' },
                    { key: 'pushComments', label: 'Comments' },
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between py-3 border-b border-gray-100">
                      <p className="font-medium text-gray-900">{item.label}</p>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={notifications[item.key as keyof typeof notifications]}
                          onChange={(e) => setNotifications({ ...notifications, [item.key]: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-zava-red"></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Change Password</h3>
                <div className="space-y-4 max-w-md">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                    <input
                      type="password"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                    <input
                      type="password"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                    <input
                      type="password"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                    />
                  </div>
                  <button className="px-4 py-2 bg-zava-red text-white font-medium rounded-lg hover:bg-zava-darkred transition-colors">
                    Update Password
                  </button>
                </div>
              </div>

              <div className="pt-6 border-t border-gray-200">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Two-Factor Authentication</h3>
                <p className="text-gray-500 mb-4">Add an extra layer of security to your account.</p>
                <button className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
                  Enable 2FA
                </button>
              </div>

              <div className="pt-6 border-t border-gray-200">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Active Sessions</h3>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">Current Session</p>
                      <p className="text-sm text-gray-500">Windows • Chrome • New Brunswick, NJ</p>
                    </div>
                    <span className="text-sm text-green-600 font-medium">Active Now</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Preferences Tab */}
          {activeTab === 'preferences' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Theme</label>
                  <select
                    value={preferences.theme}
                    onChange={(e) => setPreferences({ ...preferences, theme: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="system">System</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Language</label>
                  <select
                    value={preferences.language}
                    onChange={(e) => setPreferences({ ...preferences, language: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                  >
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Timezone</label>
                  <select
                    value={preferences.timezone}
                    onChange={(e) => setPreferences({ ...preferences, timezone: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                  >
                    <option value="America/New_York">Eastern Time (ET)</option>
                    <option value="America/Chicago">Central Time (CT)</option>
                    <option value="America/Denver">Mountain Time (MT)</option>
                    <option value="America/Los_Angeles">Pacific Time (PT)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date Format</label>
                  <select
                    value={preferences.dateFormat}
                    onChange={(e) => setPreferences({ ...preferences, dateFormat: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                  >
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Default Landing Page</label>
                  <select
                    value={preferences.defaultView}
                    onChange={(e) => setPreferences({ ...preferences, defaultView: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                  >
                    <option value="dashboard">Dashboard</option>
                    <option value="escalations">Escalations</option>
                    <option value="approvals">Approvals</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* AI Models Tab */}
          {activeTab === 'ai-models' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">AI Model Selection</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Choose which AI model to use for HHE document generation. Different models offer different trade-offs between speed, quality, and cost.
                </p>
              </div>

              {isLoadingModels ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zava-red"></div>
                </div>
              ) : (
                <>
                  {/* Primary Model Selection */}
                  <div className="space-y-4">
                    <label className="block text-sm font-medium text-gray-700">Primary Model</label>
                    <div className="grid gap-4">
                      {availableModels.map((model) => {
                        const isAvailable = model.available !== false;
                        const isSelected = modelSettings.selectedModel === model.id;
                        
                        return (
                          <div
                            key={model.id}
                            onClick={() => isAvailable && setModelSettings({ ...modelSettings, selectedModel: model.id })}
                            className={`relative p-4 border-2 rounded-xl transition-all ${
                              !isAvailable 
                                ? 'border-gray-100 bg-gray-50 cursor-not-allowed opacity-60'
                                : isSelected
                                  ? 'border-zava-red bg-red-50 cursor-pointer'
                                  : 'border-gray-200 hover:border-gray-300 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center space-x-2">
                                  <Sparkles className={`w-5 h-5 ${isSelected ? 'text-zava-red' : 'text-gray-400'}`} />
                                  <span className={`font-semibold ${isAvailable ? 'text-gray-900' : 'text-gray-500'}`}>{model.name}</span>
                                  {model.recommended && isAvailable && (
                                    <span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 rounded-full">
                                      Recommended
                                    </span>
                                  )}
                                  {!isAvailable && (
                                    <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-500 rounded-full">
                                      Not Configured
                                    </span>
                                  )}
                                </div>
                                <p className={`mt-1 text-sm ${isAvailable ? 'text-gray-500' : 'text-gray-400'}`}>{model.description}</p>
                                <div className={`mt-2 flex items-center space-x-4 text-xs ${isAvailable ? 'text-gray-400' : 'text-gray-300'}`}>
                                  <span className="flex items-center">
                                    <Zap className="w-3 h-3 mr-1" />
                                    {model.maxTokens.toLocaleString()} tokens
                                  </span>
                                  <span className="flex items-center">
                                    <DollarSign className="w-3 h-3 mr-1" />
                                    ~${model.costPerMillion}/M tokens
                                  </span>
                                </div>
                              </div>
                              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                                isSelected
                                  ? 'border-zava-red bg-zava-red'
                                  : 'border-gray-300'
                              }`}>
                                {isSelected && (
                                  <CheckCircle className="w-3 h-3 text-white" />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Fallback Settings */}
                  <div className="pt-6 border-t border-gray-200">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="text-sm font-medium text-gray-900">Enable Fallback Model</h4>
                        <p className="text-sm text-gray-500">Automatically switch to a backup model if rate limited</p>
                      </div>
                      <button
                        onClick={() => setModelSettings({ ...modelSettings, enableFallback: !modelSettings.enableFallback })}
                        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          modelSettings.enableFallback ? 'bg-zava-red' : 'bg-gray-200'
                        }`}
                      >
                        <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          modelSettings.enableFallback ? 'translate-x-5' : 'translate-x-0'
                        }`} />
                      </button>
                    </div>

                    {modelSettings.enableFallback && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Fallback Model</label>
                        <select
                          value={modelSettings.fallbackModel}
                          onChange={(e) => setModelSettings({ ...modelSettings, fallbackModel: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red"
                        >
                          {availableModels
                            .filter((model) => model.available !== false && model.id !== modelSettings.selectedModel)
                            .map((model) => (
                              <option key={model.id} value={model.id}>
                                {model.name} - {model.description}
                              </option>
                            ))}
                        </select>
                        <p className="mt-2 text-xs text-gray-500">
                          The fallback model will be used when the primary model hits rate limits.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Save Model Settings */}
                  <div className="pt-4">
                    <button
                      onClick={handleSaveModelSettings}
                      disabled={isSaving}
                      className="flex items-center px-6 py-2 bg-zava-red text-white font-medium rounded-lg hover:bg-zava-darkred transition-colors disabled:opacity-50"
                    >
                      {isSaving ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Save Model Settings
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Templates Tab */}
          {activeTab === 'templates' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">HHE Document Templates</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Configure templates for different types of HHE documents with customized sections, instructions, and AI guidance.
                </p>
              </div>

              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
                <div className="flex items-start space-x-4">
                  <div className="p-3 bg-white rounded-lg shadow-sm">
                    <FileText className="w-8 h-8 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 mb-1">Template Management</h4>
                    <p className="text-sm text-gray-600 mb-4">
                      Create and manage HHE document templates with customizable sections. Each template can have different section structures, 
                      instructions for medical safety officers, guiding questions, and AI prompt guidance for intelligent content generation.
                    </p>
                    <div className="flex items-center space-x-3">
                      <Link
                        to="/settings/templates"
                        className="inline-flex items-center px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <FileText className="w-4 h-4 mr-2" />
                        Manage Templates
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Link>
                      <span className="text-sm text-gray-500">
                        Configure Long Form, Short Form, Expedited, or Custom templates
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-4">
                  <div className="bg-white rounded-lg p-4 border border-blue-100">
                    <div className="text-2xl font-bold text-blue-600">Long Form</div>
                    <div className="text-sm text-gray-500">Full HHE documentation with all sections</div>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-green-100">
                    <div className="text-2xl font-bold text-green-600">Short Form</div>
                    <div className="text-sm text-gray-500">Condensed format for simpler cases</div>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-amber-100">
                    <div className="text-2xl font-bold text-amber-600">Expedited</div>
                    <div className="text-sm text-gray-500">Urgent cases with minimal sections</div>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h4 className="font-medium text-gray-900 mb-2 flex items-center">
                  <Sparkles className="w-4 h-4 mr-2 text-amber-500" />
                  AI-Assisted Template Features
                </h4>
                <ul className="text-sm text-gray-600 space-y-2">
                  <li className="flex items-start">
                    <span className="text-green-500 mr-2">✓</span>
                    <span><strong>Section Instructions:</strong> Guide MSOs on what content to include in each section</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-green-500 mr-2">✓</span>
                    <span><strong>Guiding Questions:</strong> Pre-defined questions to help gather comprehensive information</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-green-500 mr-2">✓</span>
                    <span><strong>AI Prompt Guidance:</strong> Custom instructions for AI agents when generating content</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-green-500 mr-2">✓</span>
                    <span><strong>Validation Rules:</strong> Ensure content meets regulatory and compliance requirements</span>
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Save Button */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center px-6 py-2 bg-zava-red text-white font-medium rounded-lg hover:bg-zava-darkred transition-colors disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
