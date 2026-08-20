'use client';

import { useState, useEffect } from 'react';
import { X, UserCheck, Key, CreditCard, Shield, Building, Tag, CheckCircle2, Copy } from 'lucide-react';
import { Card } from '../ui/Card';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  merchantKey?: string;
}

export function ProfileModal({ isOpen, onClose, merchantKey = 'M145' }: ProfileModalProps) {
  const [profile, setProfile] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetch(`/api/profile?merchant_key=${merchantKey}`)
        .then((res) => res.json())
        .then((data) => setProfile(data))
        .catch(() => {});
    }
  }, [isOpen, merchantKey]);

  if (!isOpen) return null;

  const handleCopyApiKey = () => {
    navigator.clipboard.writeText(`zp_live_${merchantKey}_secure_api_key_2026`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fadeIn">
      <Card className="w-full max-w-xl relative shadow-2xl border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95">
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="w-10 h-10 rounded-xl bg-zarinpal-blue/10 border border-zarinpal-blue/30 flex items-center justify-center text-zarinpal-blue">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              حساب کاربری پذیرنده در زرین‌پال
            </h2>
            <p className="text-xs text-slate-500">مشخصات ترمینال، دسته‌بندی و دسترسی‌های متصل به درگاه</p>
          </div>
        </div>

        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <span className="text-slate-400 block text-[11px]">شناسه پذیرنده (Merchant Key)</span>
              <span className="font-bold text-sm text-slate-800 dark:text-slate-200 font-mono">
                {profile?.merchant_key || merchantKey}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <span className="text-slate-400 block text-[11px]">شناسه ترمینال پرداخت (Terminal Key)</span>
              <span className="font-bold text-sm text-zarinpal-blue font-mono">
                {profile?.terminal_key || 'TERM_77810'}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building className="w-4 h-4 text-slate-400" />
              <div>
                <span className="text-slate-400 block text-[11px]">صنف و دسته‌بندی پذیرندگی</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {profile?.category_title || 'ارائه دهنده خدمات اینترنت'}
                </span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-zarinpal-blue font-mono font-bold text-[11px]">
              کد {profile?.category_id || '48160002'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
            <div className="flex items-center gap-2 text-slate-400 mb-1">
              <CreditCard className="w-4 h-4" />
              <span>شماره شبای تسویه روزانه</span>
            </div>
            <p className="font-mono text-slate-800 dark:text-slate-200 font-bold dir-ltr text-left">
              {profile?.settlement_iban || 'IR820540102880001892019283'}
            </p>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium mt-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {profile?.settlement_bank || 'بانک پاسارگاد'} — تسویه اتوماتیک پایا
            </span>
          </div>

          {/* API Key for Agent */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-zarinpal-gold" />
                کلید امن اتصال ایجنت (Agent API Key)
              </span>
              <button
                onClick={handleCopyApiKey}
                className="flex items-center gap-1 text-[11px] text-zarinpal-blue hover:underline font-medium"
              >
                <Copy className="w-3 h-3" />
                <span>{copied ? 'کپی شد!' : 'کپی کلید'}</span>
              </button>
            </div>
            <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-slate-700 dark:text-slate-300 text-left dir-ltr">
              {profile?.api_key_masked || `zp_live_${merchantKey}****9281a`}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-zarinpal-blue text-white rounded-xl text-xs font-semibold hover:bg-blue-600 transition shadow-md"
          >
            بستن پنجره
          </button>
        </div>
      </Card>
    </div>
  );
}
