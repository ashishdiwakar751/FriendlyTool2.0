import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ProfileLayout } from './ProfileLayout.js';
import { ProfileHeader } from './ProfileHeader.js';
import { ProfileOverview } from './ProfileOverview.js';
import { PersonalInfo } from './PersonalInfo.js';
import { SecuritySettings } from './SecuritySettings.js';
import { Preferences } from './Preferences.js';
import { ConnectedAccounts } from './ConnectedAccounts.js';
import { ApiKeys } from './ApiKeys.js';
import { UsageHistory } from './UsageHistory.js';
import { Downloads } from './Downloads.js';
import { Sessions } from './Sessions.js';
import { NotificationSettings } from './NotificationSettings.js';
import { BillingOverview } from './BillingOverview.js';
import { StorageOverview } from './StorageOverview.js';
import { DeleteAccountDialog } from './DeleteAccountDialog.js';

import type {
  ProfileTab,
  UserProfileData,
  UserPreferencesData,
  ConnectedAccountItem,
  ApiKeyItem,
  ActiveSessionItem,
  NotificationPreferencesData,
  BillingSummaryData,
  StorageOverviewData,
} from './profile.types.js';
import { profileService } from './profile.service.js';

export const ProfilePage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');

  // Main profile states
  const [user, setUser] = useState<UserProfileData | null>(null);
  const [preferences, setPreferences] = useState<UserPreferencesData | null>(null);
  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedAccountItem[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [sessions, setSessions] = useState<ActiveSessionItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationPreferencesData | null>(null);
  const [billing, setBilling] = useState<BillingSummaryData | null>(null);
  const [storage, setStorage] = useState<StorageOverviewData | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Initial Data Loading
  useEffect(() => {
    let isMounted = true;
    const fetchAllData = async () => {
      setIsLoading(true);
      try {
        const [
          usrData,
          prefData,
          connData,
          keyData,
          sessData,
          notifData,
          billData,
          storData,
        ] = await Promise.all([
          profileService.getProfile(),
          profileService.getPreferences(),
          profileService.getConnectedAccounts(),
          profileService.getApiKeys(),
          profileService.getActiveSessions(),
          profileService.getNotificationPreferences(),
          profileService.getBillingSummary(),
          profileService.getStorageOverview(),
        ]);

        if (isMounted) {
          setUser(usrData);
          setPreferences(prefData);
          setConnectedAccounts(connData);
          setApiKeys(keyData);
          setSessions(sessData);
          setNotifications(notifData);
          setBilling(billData);
          setStorage(storData);
        }
      } catch {
        // Fallback handled inside service
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchAllData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Handlers
  const handleUpdateProfile = async (payload: any) => {
    const updated = await profileService.updateProfile(payload);
    setUser(updated);
  };

  const handleAvatarUpload = async (file: File) => {
    const res = await profileService.uploadAvatar(file);
    if (user) {
      setUser({ ...user, avatarUrl: res.avatarUrl });
    }
  };

  const handleSendVerification = async () => {
    await profileService.sendEmailVerification();
  };

  const handleChangePassword = async (payload: any) => {
    await profileService.changePassword(payload);
  };

  const handleToggle2FA = async (enable: boolean) => {
    const res = await profileService.toggle2FA(enable);
    if (user) {
      setUser({ ...user, twoFactorEnabled: enable });
    }
    return res;
  };

  const handleUpdatePreferences = async (prefs: any) => {
    const updated = await profileService.updatePreferences(prefs);
    setPreferences(updated);
  };

  const handleDisconnectAccount = async (id: string) => {
    const updated = await profileService.disconnectAccount(id);
    setConnectedAccounts(updated);
  };

  const handleConnectAccount = async (provider: string) => {
    await profileService.connectAccount(provider);
  };

  const handleCreateApiKey = async (payload: any) => {
    const res = await profileService.createApiKey(payload);
    setApiKeys([res.keyItem, ...apiKeys]);
    return res;
  };

  const handleRevokeApiKey = async (id: string) => {
    const updated = await profileService.revokeApiKey(id);
    setApiKeys(updated);
  };

  const handleRevokeSession = async (id: string) => {
    const updated = await profileService.revokeSession(id);
    setSessions(updated);
  };

  const handleRevokeAllOtherSessions = async () => {
    await profileService.revokeAllOtherSessions();
    setSessions(sessions.filter((s) => s.isCurrent));
  };

  const handleUpdateNotifications = async (prefs: any) => {
    const updated = await profileService.updateNotificationPreferences(prefs);
    setNotifications(updated);
  };

  const handleCleanTempFiles = async () => {
    await profileService.cleanStorageTempFiles();
    const updatedStorage = await profileService.getStorageOverview();
    setStorage(updatedStorage);
  };

  const handleDeleteAccount = async (payload: any) => {
    await profileService.deleteAccount(payload);
    window.location.href = '/';
  };

  return (
    <ProfileLayout activeTab={activeTab} onSelectTab={setActiveTab} user={user}>
      {/* User Header Summary Banner */}
      <ProfileHeader
        user={user}
        storage={storage}
        onAvatarUpload={handleAvatarUpload}
        onVerifyEmail={handleSendVerification}
        isLoading={isLoading}
      />

      {/* Tab Contents */}
      {activeTab === 'overview' && (
        <ProfileOverview
          user={user}
          storage={storage}
          billing={billing}
          sessions={sessions}
          apiKeys={apiKeys}
          onNavigateTab={setActiveTab}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'personal' && (
        <PersonalInfo
          user={user}
          onUpdateProfile={handleUpdateProfile}
          onAvatarUpload={handleAvatarUpload}
          onSendVerification={handleSendVerification}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'security' && (
        <SecuritySettings
          user={user}
          onChangePassword={handleChangePassword}
          onToggle2FA={handleToggle2FA}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'preferences' && (
        <Preferences
          preferences={preferences}
          onUpdatePreferences={handleUpdatePreferences}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'connected' && (
        <ConnectedAccounts
          accounts={connectedAccounts}
          onDisconnect={handleDisconnectAccount}
          onConnect={handleConnectAccount}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'apikeys' && (
        <ApiKeys
          apiKeys={apiKeys}
          onCreateKey={handleCreateApiKey}
          onRevokeKey={handleRevokeApiKey}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'usage' && <UsageHistory isLoading={isLoading} />}

      {activeTab === 'downloads' && <Downloads isLoading={isLoading} />}

      {activeTab === 'sessions' && (
        <Sessions
          sessions={sessions}
          onRevokeSession={handleRevokeSession}
          onRevokeAllOther={handleRevokeAllOtherSessions}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'notifications' && (
        <NotificationSettings
          notifications={notifications}
          onUpdateNotifications={handleUpdateNotifications}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'billing' && (
        <BillingOverview
          billing={billing}
          onUpgrade={() => setActiveTab('billing')}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'storage' && (
        <StorageOverview
          storage={storage}
          onCleanTempFiles={handleCleanTempFiles}
          isLoading={isLoading}
        />
      )}

      {/* Danger Zone Account Deletion CTA Box (always available at bottom of settings) */}
      <div className="mt-12 p-6 rounded-3xl bg-red-50/50 dark:bg-red-950/20 border border-red-200/80 dark:border-red-900/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="text-sm font-bold text-red-600 dark:text-red-400">Danger Zone</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Permanently remove your profile, data files, API keys, and account.
          </div>
        </div>
        <button
          onClick={() => setShowDeleteDialog(true)}
          className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-600/20 transition-all shrink-0"
        >
          Delete Account
        </button>
      </div>

      {/* Account Deletion Dialog Modal */}
      <DeleteAccountDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirmDelete={handleDeleteAccount}
        userEmail={user?.email}
      />
    </ProfileLayout>
  );
};

export default ProfilePage;
