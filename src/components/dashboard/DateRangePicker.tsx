'use client';

import { useState } from 'react';
import { Calendar as CalendarIcon, ChevronDown, Check, ArrowLeft, ChevronRight, ChevronLeft, RotateCcw, Sparkles } from 'lucide-react';
import { toPersianDigits } from '../../lib/utils';

export interface DateRange {
  id: string;
  label: string;
  startDate?: string;
  endDate?: string;
}

const PRESET_RANGES: DateRange[] = [
  { id: 'today', label: 'امروز' },
  { id: '7d', label: '۷ روز گذشته' },
  { id: '30d', label: '۳۰ روز گذشته' },
  { id: 'q_current', label: 'فصل جاری (۳ ماهه)' },
  { id: 'ytd', label: 'از ابتدای سال داده تا آخرین روز موجود' },
];

const PERSIAN_MONTHS = [
  { id: 1, name: 'فروردین' }, { id: 2, name: 'اردیبهشت' }, { id: 3, name: 'خرداد' },
  { id: 4, name: 'تیر' }, { id: 5, name: 'مرداد' }, { id: 6, name: 'شهریور' },
  { id: 7, name: 'مهر' }, { id: 8, name: 'آبان' }, { id: 9, name: 'آذر' },
  { id: 10, name: 'دی' }, { id: 11, name: 'بهمن' }, { id: 12, name: 'اسفند' },
];

const PERSIAN_YEARS = Array.from({ length: 11 }, (_, index) => 1400 + index);

function jalaliDate(year: number, month: number, day: number) {
  let jy = year + 1595;
  let days = -355668 + 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + day;
  days += month < 7 ? (month - 1) * 31 : (month - 7) * 30 + 186;
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    days -= 1;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;
    if (days >= 365) days += 1;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const leap = gy % 4 === 0 && (gy % 100 !== 0 || gy % 400 === 0);
  const monthDays = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  while (gd > monthDays[gm]) gd -= monthDays[gm++];
  return new Date(Date.UTC(gy, gm, gd));
}

interface DateRangePickerProps {
  selectedRange: DateRange;
  onRangeChange: (range: DateRange) => void;
}

export function DateRangePicker({ selectedRange, onRangeChange }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCalendarMode, setIsCalendarMode] = useState(false);

  // Calendar State
  const [selectedYear, setSelectedYear] = useState<number>(1405);
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(3); // Tir (Month 4)
  const [startDateStr, setStartDateStr] = useState<string | null>(null);
  const [endDateStr, setEndDateStr] = useState<string | null>(null);

  const currentMonth = PERSIAN_MONTHS[selectedMonthIdx];
  const firstGregorianDay = jalaliDate(selectedYear, currentMonth.id, 1);
  const nextMonthGregorianDay = currentMonth.id === 12
    ? jalaliDate(selectedYear + 1, 1, 1)
    : jalaliDate(selectedYear, currentMonth.id + 1, 1);
  const currentMonthDays = Math.round((nextMonthGregorianDay.getTime() - firstGregorianDay.getTime()) / 86_400_000);
  const saturdayOffset = (firstGregorianDay.getUTCDay() + 1) % 7;

  const handleSelectPreset = (range: DateRange) => {
    setIsCalendarMode(false);
    onRangeChange(range);
    setIsOpen(false);
  };

  const handleDayClick = (day: number) => {
    const formattedDate = `${selectedYear}/${String(currentMonth.id).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
    
    if (!startDateStr || (startDateStr && endDateStr)) {
      // First click: Select Start Date
      setStartDateStr(formattedDate);
      setEndDateStr(null);
    } else {
      // Second click: Select End Date
      if (formattedDate < startDateStr) {
        setEndDateStr(startDateStr);
        setStartDateStr(formattedDate);
      } else {
        setEndDateStr(formattedDate);
      }
    }
  };

  const handleApplyCalendarRange = () => {
    if (!startDateStr) return;
    const finalEnd = endDateStr || startDateStr;
    onRangeChange({
      id: 'custom',
      label: `${startDateStr} تا ${finalEnd}`,
      startDate: startDateStr,
      endDate: finalEnd,
    });
    setIsOpen(false);
  };

  const handlePrevMonth = () => {
    if (selectedMonthIdx > 0) {
      setSelectedMonthIdx(selectedMonthIdx - 1);
    } else {
      setSelectedMonthIdx(11);
      setSelectedYear(selectedYear - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonthIdx < 11) {
      setSelectedMonthIdx(selectedMonthIdx + 1);
    } else {
      setSelectedMonthIdx(0);
      setSelectedYear(selectedYear + 1);
    }
  };

  const isDaySelected = (day: number) => {
    const dStr = `${selectedYear}/${String(currentMonth.id).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
    return dStr === startDateStr || dStr === endDateStr;
  };

  const isDayInRange = (day: number) => {
    if (!startDateStr || !endDateStr) return false;
    const dStr = `${selectedYear}/${String(currentMonth.id).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
    return dStr > startDateStr && dStr < endDateStr;
  };

  return (
    <div className="relative font-vazirmatn">
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition shadow-sm cursor-pointer"
      >
        <CalendarIcon className="w-4 h-4 text-zarinpal-blue" />
        <span className="truncate max-w-[200px]">{selectedRange.label}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 mt-2 w-80 sm:w-96 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-40 p-4 animate-fadeIn text-xs space-y-3">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <CalendarIcon className="w-4 h-4 text-zarinpal-blue" />
                <span>انتخاب بازه زمانی تحلیل</span>
              </span>
              <button
                type="button"
                onClick={() => setIsCalendarMode(!isCalendarMode)}
                className="text-[11px] font-bold text-zarinpal-blue hover:underline"
              >
                {isCalendarMode ? 'مشاهده بازه‌های آماده' : 'تقویم شمسی انتخابی'}
              </button>
            </div>

            {!isCalendarMode ? (
              /* Quick Presets List */
              <div className="space-y-1">
                {PRESET_RANGES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectPreset(r)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-right transition cursor-pointer ${
                      selectedRange.id === r.id
                        ? 'bg-blue-50 dark:bg-blue-500/10 text-zarinpal-blue font-extrabold shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <span>{r.label}</span>
                    {selectedRange.id === r.id && <Check className="w-4 h-4 text-zarinpal-blue" />}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setIsCalendarMode(true)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-right text-zarinpal-blue font-bold hover:bg-blue-50 dark:hover:bg-blue-900/20 transition pt-2 border-t border-slate-100 dark:border-slate-800 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-zarinpal-gold" />
                    <span>انتخاب بازه تاریخ دلخواه از تقویم شمسی...</span>
                  </span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              /* Interactive Persian Hijri Solar Calendar Pop-up */
              <div className="space-y-3.5 animate-fadeIn">
                
                {/* Month & Year Bar */}
                <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/70 p-2 rounded-2xl border border-slate-200 dark:border-slate-700/60">
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className="p-1.5 rounded-xl hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                    title="ماه بعد"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-2">
                    <select
                      value={selectedMonthIdx}
                      onChange={(e) => setSelectedMonthIdx(Number(e.target.value))}
                      className="bg-transparent font-extrabold text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
                    >
                      {PERSIAN_MONTHS.map((m, idx) => (
                        <option key={m.id} value={idx}>{m.name}</option>
                      ))}
                    </select>

                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                      className="bg-transparent font-bold text-slate-600 dark:text-slate-400 font-mono outline-none cursor-pointer"
                    >
                      {PERSIAN_YEARS.map((y) => (
                        <option key={y} value={y}>{toPersianDigits(y)}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className="p-1.5 rounded-xl hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                    title="ماه قبل"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>

                {/* Persian Weekday Headers */}
                <div className="grid grid-cols-7 text-center font-bold text-[11px] text-slate-400">
                  <span>ش</span>
                  <span>ی</span>
                  <span>د</span>
                  <span>س</span>
                  <span>چ</span>
                  <span>پ</span>
                  <span>ج</span>
                </div>

                {/* Days Grid (1 to Month Days) */}
                <div className="grid grid-cols-7 gap-1 text-center font-mono">
                  {Array.from({ length: saturdayOffset }, (_, index) => <span key={`empty-${index}`} aria-hidden="true" />)}
                  {Array.from({ length: currentMonthDays }, (_, i) => i + 1).map((day) => {
                    const selected = isDaySelected(day);
                    const inRange = isDayInRange(day);

                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleDayClick(day)}
                        className={`h-8 rounded-xl text-xs font-bold transition flex items-center justify-center cursor-pointer ${
                          selected
                            ? 'bg-zarinpal-blue text-white shadow-md shadow-blue-500/30 font-black'
                            : inRange
                            ? 'bg-blue-100 dark:bg-blue-900/40 text-zarinpal-blue font-bold rounded-none'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {toPersianDigits(day)}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Range Display Status */}
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">از تاریخ:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{startDateStr ? toPersianDigits(startDateStr) : 'انتخاب کنید'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">تا تاریخ:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{endDateStr || startDateStr ? toPersianDigits(endDateStr || startDateStr || '') : 'انتخاب کنید'}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStartDateStr(null);
                      setEndDateStr(null);
                    }}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition"
                    title="پاک کردن انتخاب"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleApplyCalendarRange}
                    disabled={!startDateStr}
                    className="flex-1 py-2.5 rounded-xl bg-zarinpal-blue hover:bg-blue-600 text-white text-xs font-extrabold shadow-md shadow-blue-500/25 transition disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>اعمال بازه انتخابی تقویم</span>
                  </button>
                </div>

              </div>
            )}

          </div>
        </>
      )}
    </div>
  );
}
