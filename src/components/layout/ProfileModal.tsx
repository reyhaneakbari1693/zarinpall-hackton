'use client';

import { useState, useEffect } from 'react';
import { X, Building2, CreditCard, ShieldCheck, CheckCircle2, Save, Loader2, Phone, Mail, Bell } from 'lucide-react';
import { Card } from '../ui/Card';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  merchantKey?: string;
}

export function ProfileModal({ isOpen, onClose, merchantKey = 'M145' }: ProfileModalProps) {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Form states
  const [merchantName, setMerchantName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [settlementIban, setSettlementIban] = useState('');
  const [settlementBank, setSettlementBank] = useState('');
  const [autoSettlement, setAutoSettlement] = useState(true);
  const [notificationsSms, setNotificationsSms] = useState(true);
  const [notificationsEmail, setNotificationsEmail] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      setSavedSuccess(false);
      fetch(`/api/profile?merchant_key=${merchantKey}`)
        .then((res) => res.json())
        .then((data) => {
          setProfile(data);
          setMerchantName(data.merchant_name || `فروشگاه پذیرنده ${merchantKey}`);
          setContactEmail(data.contact_email || `info@${merchantKey.toLowerCase()}-shop.ir`);
          setContactPhone(data.contact_phone || '09123456789');
          setSettlementIban(data.settlement_iban || 'IR820540102880001892019283');
          setSettlementBank(data.settlement_bank || 'بانک پاسارگاد');
          setAutoSettlement(data.auto_settlement !== false);
          setNotificationsSms(data.notifications_sms !== false);
          setNotificationsEmail(data.notifications_email !== false);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [isOpen, merchantKey]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant_key: merchantKey,
          merchant_name: merchantName,
          contact_email: contactEmail,
          contact_phone: contactPhone,
          settlement_iban: settlementIban,
          settlement_bank: settlementBank,
          auto_settlement: autoSettlement,
          notifications_sms: notificationsSms,
          notifications_email: notificationsEmail,
        }),
      });

      if (res.ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn font-vazirmatn">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-zarinpal-blue flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                حساب کاربری و اطلاعات پذیرنده
              </h2>
              <span className="text-xs text-slate-500">
                شناسه ترمینال: <code className="font-mono font-bold text-zarinpal-blue">{profile?.terminal_key || 'T318'}</code> | صنف: {profile?.category_title || 'خدمات عمومی'}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content & Form */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
          {loading ? (
            <div className="py-12 flex justify-center items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin text-zarinpal-blue" />
              <span>در حال بارگذاری اطلاعات حساب کاربری...</span>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              
              {/* Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">وضعیت احراز هویت (KYC)</p>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{profile?.kyc_status}</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-zarinpal-blue shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold text-blue-700 dark:text-blue-400">تعرفه کارمزد</p>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{profile?.fee_tier}</p>
                  </div>
                </div>
              </div>

              {/* Editable Fields */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">مشخصات فروشگاه و تماس</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">نام تجاری فروشگاه</label>
                    <input
                      type="text"
                      value={merchantName}
                      onChange={(e) => setMerchantName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:ring-2 focus:ring-zarinpal-blue outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">ایمیل اطلاع‌رسانی</label>
                    <div className="relative">
                      <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="w-full pr-9 pl-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:ring-2 focus:ring-zarinpal-blue outline-none transition text-left font-mono"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">شماره همراه مدیر</label>
                    <div className="relative">
                      <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className="w-full pr-9 pl-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:ring-2 focus:ring-zarinpal-blue outline-none transition text-left font-mono"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">بانک مقصد تسویه</label>
                    <input
                      type="text"
                      value={settlementBank}
                      onChange={(e) => setSettlementBank(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:ring-2 focus:ring-zarinpal-blue outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">شماره شبای تسویه روزانه (IBAN)</label>
                  <input
                    type="text"
                    value={settlementIban}
                    onChange={(e) => setSettlementIban(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:ring-2 focus:ring-zarinpal-blue outline-none transition text-left font-mono font-bold"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Notification Toggles */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Bell className="w-4 h-4" />
                  <span>تنظیمات اعلان‌ها و تسویه</span>
                </h3>

                <div className="space-y-2 text-xs">
                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">تسویه خودکار روزانه در پایا</span>
                    <input
                      type="checkbox"
                      checked={autoSettlement}
                      onChange={(e) => setAutoSettlement(e.target.checked)}
                      className="w-4 h-4 rounded text-zarinpal-blue focus:ring-zarinpal-blue"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">ارسال پیامک گزارش روزانه تراکنش‌ها</span>
                    <input
                      type="checkbox"
                      checked={notificationsSms}
                      onChange={(e) => setNotificationsSms(e.target.checked)}
                      className="w-4 h-4 rounded text-zarinpal-blue focus:ring-zarinpal-blue"
                    />
                  </label>
                </div>
              </div>

              {/* Success Notification */}
              {savedSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>اطلاعات حساب کاربری با موفقیت در پایگاه داده ذخیره شد.</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  انصراف
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-zarinpal-blue hover:bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>در حال ذخیره...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>ذخیره تغییرات</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
