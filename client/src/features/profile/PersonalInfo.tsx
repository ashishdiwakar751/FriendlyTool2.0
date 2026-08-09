import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Mail, Phone, MapPin, Globe, FileText, Upload, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import type { PersonalInfoProps } from './profile.interface.js';

const personalInfoSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  username: z.string().min(3, 'Username must be at least 3 characters').regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  phone: z.string().optional(),
  bio: z.string().max(300, 'Bio cannot exceed 300 characters').optional(),
  location: z.string().optional(),
  website: z.string().url('Must be a valid URL (e.g. https://example.com)').or(z.literal('')).optional(),
});

type PersonalInfoFormData = z.infer<typeof personalInfoSchema>;

export const PersonalInfo: React.FC<PersonalInfoProps> = ({
  user,
  onUpdateProfile,
  onAvatarUpload,
  onSendVerification,
  isLoading: externalIsLoading,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isSendingVerify, setIsSendingVerify] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<PersonalInfoFormData>({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: {
      name: user?.name || '',
      username: user?.username || '',
      phone: user?.phone || '',
      bio: user?.bio || '',
      location: user?.location || '',
      website: user?.website || '',
    },
  });

  const onSubmit = async (data: PersonalInfoFormData) => {
    setIsSubmitting(true);
    setFeedbackMessage(null);
    try {
      await onUpdateProfile(data);
      setFeedbackMessage({ type: 'success', text: 'Personal information updated successfully.' });
    } catch {
      setFeedbackMessage({ type: 'error', text: 'Failed to update personal information. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsUploadingAvatar(true);
      setFeedbackMessage(null);
      try {
        await onAvatarUpload(e.target.files[0]);
        setFeedbackMessage({ type: 'success', text: 'Avatar uploaded and updated successfully.' });
      } catch {
        setFeedbackMessage({ type: 'error', text: 'Failed to upload avatar image.' });
      } finally {
        setIsUploadingAvatar(false);
      }
    }
  };

  const handleVerifyClick = async () => {
    setIsSendingVerify(true);
    try {
      await onSendVerification();
      setFeedbackMessage({ type: 'success', text: 'Verification link sent to your email address.' });
    } catch {
      setFeedbackMessage({ type: 'error', text: 'Failed to send verification email.' });
    } finally {
      setIsSendingVerify(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <User className="w-5 h-5 text-indigo-500" />
            Personal Details & Public Profile
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage your personal profile, contact information, and public bio.
          </p>
        </div>
      </div>

      {feedbackMessage && (
        <div
          className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-medium ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
              : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
          }`}
        >
          {feedbackMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          )}
          <span>{feedbackMessage.text}</span>
        </div>
      )}

      {/* Avatar Direct Upload Dropzone Box */}
      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-200 dark:bg-slate-700 relative shrink-0">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xl font-bold text-slate-400">
                {user?.name?.slice(0, 2) || 'US'}
              </div>
            )}
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">Profile Photo</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              JPG, PNG or GIF up to 5MB. Square resolution recommended.
            </div>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm cursor-pointer transition-colors shrink-0">
          {isUploadingAvatar ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          <span>{isUploadingAvatar ? 'Uploading...' : 'Upload New Photo'}</span>
          <input type="file" accept="image/*" onChange={handleAvatarFileChange} className="hidden" />
        </label>
      </div>

      {/* Form Fields */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Display Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                {...register('name')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                placeholder="John Doe"
              />
            </div>
            {errors.name && (
              <p className="text-[11px] text-red-500 mt-1">{errors.name.message}</p>
            )}
          </div>

          {/* Username */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Username
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-400 text-xs font-semibold">@</span>
              <input
                type="text"
                {...register('username')}
                className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                placeholder="johndoe"
              />
            </div>
            {errors.username && (
              <p className="text-[11px] text-red-500 mt-1">{errors.username.message}</p>
            )}
          </div>
        </div>

        {/* Read-Only Email Field + Verification status */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Email Address (Primary)
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="email"
                disabled
                value={user?.email || 'user@example.com'}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 text-xs cursor-not-allowed"
              />
            </div>

            {user?.isEmailVerified ? (
              <div className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-xs font-semibold border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="w-4 h-4" />
                <span>Verified</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleVerifyClick}
                disabled={isSendingVerify}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2"
              >
                {isSendingVerify && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Resend Verification Email</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          {/* Phone */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                {...register('phone')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                placeholder="+1 (555) 000-0000"
              />
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Location
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                {...register('location')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                placeholder="City, Country"
              />
            </div>
          </div>

          {/* Website */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Website URL
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                {...register('website')}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                placeholder="https://yourwebsite.com"
              />
            </div>
            {errors.website && (
              <p className="text-[11px] text-red-500 mt-1">{errors.website.message}</p>
            )}
          </div>
        </div>

        {/* Bio */}
        <div className="pt-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Bio / Profile Description
          </label>
          <div className="relative">
            <FileText className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <textarea
              {...register('bio')}
              rows={3}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-none"
              placeholder="Tell us about yourself..."
            />
          </div>
          {errors.bio && (
            <p className="text-[11px] text-red-500 mt-1">{errors.bio.message}</p>
          )}
        </div>

        {/* Submit button */}
        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || !isDirty}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Profile Changes</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default PersonalInfo;
