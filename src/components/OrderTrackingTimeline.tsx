'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  PackageCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { EASE_OUT } from '@/components/motion';

const STAGES = [
  { key: 'pending', label: 'Pending', hint: 'Order placed', Icon: Clock },
  { key: 'confirmed', label: 'Confirmed', hint: 'Verified & confirmed', Icon: CheckCircle2 },
  { key: 'shipped', label: 'Shipped', hint: 'On the way', Icon: Truck },
  { key: 'delivered', label: 'Delivered', hint: 'Completed', Icon: PackageCheck },
] as const;

type StageKey = (typeof STAGES)[number]['key'];

function normalizeStatus(status?: string): string {
  return String(status || '').trim().toLowerCase();
}

export default function OrderTrackingTimeline({
  status,
  className = '',
}: {
  status: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const normalized = normalizeStatus(status);
  const stageIdx = STAGES.findIndex((s) => s.key === normalized);

  // Announce status updates to assistive technology only after initial mount.
  const prevStatusRef = useRef<string>(normalized);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (prevStatusRef.current && prevStatusRef.current !== normalized) {
      const matched = STAGES.find((s) => s.key === normalized);
      const label = matched ? matched.label : normalized || 'updated';
      setAnnouncement(`Order status updated to ${label}.`);
    }
    prevStatusRef.current = normalized;
  }, [normalized]);

  if (normalized === 'cancelled' || normalized === 'rejected' || normalized === 'returned') {
    const labelMap: Record<string, { title: string; detail: string }> = {
      cancelled: {
        title: 'Order Cancelled',
        detail: 'This order was cancelled and will not be shipped or delivered.',
      },
      rejected: {
        title: 'Order Rejected',
        detail: 'This order was rejected and is no longer active.',
      },
      returned: {
        title: 'Order Returned',
        detail: 'This order has been marked as returned.',
      },
    };
    const info = labelMap[normalized];
    return (
      <div
        role="region"
        aria-label={`Order status: ${info.title}`}
        className={`mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-3 text-red-800 ${className}`}
      >
        <XCircle size={18} className="mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide">{info.title}</p>
          <p className="mt-0.5 text-xs text-red-700">{info.detail}</p>
        </div>
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </span>
      </div>
    );
  }

  if (stageIdx === -1) {
    return (
      <div
        role="region"
        aria-label={`Order status: ${status || 'Unknown'}`}
        className={`mt-4 flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs font-medium text-stone-700 ${className}`}
      >
        <AlertCircle size={15} className="shrink-0 text-stone-500" aria-hidden="true" />
        <span>
          Current status: <strong className="capitalize text-slate-900">{status || 'Pending'}</strong>
        </span>
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </span>
      </div>
    );
  }

  const currentStage = STAGES[stageIdx];
  const segmentDuration = reduced ? 0 : 0.45;
  const nodeDuration = reduced ? 0 : 0.25;

  return (
    <div
      role="region"
      aria-label={`Order tracking progress: ${currentStage.label} (${stageIdx + 1} of ${STAGES.length})`}
      data-order-status={normalized}
      className={`mt-4 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3.5 sm:p-4 ${className}`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-700">
          Order Progress:{' '}
          <strong className="text-brand-800">{currentStage.label}</strong>
        </span>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-stone-500 ring-1 ring-stone-200">
          Step {stageIdx + 1} of {STAGES.length}
        </span>
      </div>

      {/* Desktop & Tablet Horizontal Connected Stepper */}
      <ol className="hidden sm:grid sm:grid-cols-4 sm:gap-0">
        {STAGES.map((stage, i) => {
          const isCompleted = i < stageIdx || (stageIdx === STAGES.length - 1 && i === stageIdx);
          const isCurrent = i === stageIdx;
          const isReached = i <= stageIdx;
          const segmentFilled = i < stageIdx;
          const Icon = stage.Icon;
          const stateText = isCompleted
            ? 'Completed'
            : isCurrent
              ? 'Current stage'
              : 'Upcoming';

          return (
            <li
              key={stage.key}
              aria-current={isCurrent ? 'step' : undefined}
              data-stage={stage.key}
              data-state={isCompleted ? 'completed' : isCurrent ? 'active' : 'upcoming'}
              className="relative flex flex-col items-center text-center"
            >
              {/* Connecting line segment to the next stage */}
              {i < STAGES.length - 1 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-[17px] h-[3px] w-full overflow-hidden bg-stone-200"
                >
                  <motion.div
                    initial={false}
                    animate={{ scaleX: segmentFilled ? 1 : 0 }}
                    transition={{ duration: segmentDuration, ease: EASE_OUT }}
                    style={{ transformOrigin: 'left center' }}
                    className="h-full w-full bg-brand-600"
                  />
                </div>
              )}

              {/* Step Node */}
              <motion.div
                initial={false}
                animate={{
                  scale: isCurrent && !reduced ? 1.06 : 1,
                }}
                transition={{ duration: nodeDuration, ease: EASE_OUT }}
                className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 transition-colors duration-200 ${
                  isCompleted
                    ? 'border-brand-700 bg-brand-700 text-white shadow-sm'
                    : isCurrent
                      ? 'border-brand-700 bg-white text-brand-700 ring-4 ring-brand-100 shadow-sm'
                      : 'border-stone-300 bg-white text-stone-400'
                }`}
              >
                {isCompleted ? (
                  <Check size={16} strokeWidth={2.75} aria-hidden="true" />
                ) : (
                  <Icon size={16} aria-hidden="true" />
                )}
              </motion.div>

              <p
                className={`mt-2 text-xs font-bold leading-tight ${
                  isReached ? 'text-slate-900' : 'text-stone-400'
                }`}
              >
                {stage.label}
              </p>
              <p
                className={`mt-0.5 text-[11px] leading-tight ${
                  isCurrent
                    ? 'font-semibold text-brand-700'
                    : isCompleted
                      ? 'text-stone-500'
                      : 'text-stone-400'
                }`}
              >
                {stage.hint}
              </p>
              <span className="sr-only"> — {stateText}</span>
            </li>
          );
        })}
      </ol>

      {/* Mobile Vertical Connected Stepper (crisp readability down to 320px) */}
      <ol className="space-y-0 sm:hidden">
        {STAGES.map((stage, i) => {
          const isCompleted = i < stageIdx || (stageIdx === STAGES.length - 1 && i === stageIdx);
          const isCurrent = i === stageIdx;
          const isReached = i <= stageIdx;
          const segmentFilled = i < stageIdx;
          const Icon = stage.Icon;
          const stateText = isCompleted
            ? 'Completed'
            : isCurrent
              ? 'Current'
              : 'Upcoming';

          return (
            <li
              key={stage.key}
              aria-current={isCurrent ? 'step' : undefined}
              data-stage={stage.key}
              data-state={isCompleted ? 'completed' : isCurrent ? 'active' : 'upcoming'}
              className={`relative flex items-start gap-3 ${i < STAGES.length - 1 ? 'pb-4' : ''}`}
            >
              {/* Vertical connector to next stage */}
              {i < STAGES.length - 1 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[15px] top-8 h-[calc(100%-24px)] w-[3px] overflow-hidden rounded-full bg-stone-200"
                >
                  <motion.div
                    initial={false}
                    animate={{ scaleY: segmentFilled ? 1 : 0 }}
                    transition={{ duration: segmentDuration, ease: EASE_OUT }}
                    style={{ transformOrigin: 'top center' }}
                    className="h-full w-full bg-brand-600"
                  />
                </div>
              )}

              <motion.div
                initial={false}
                animate={{ scale: isCurrent && !reduced ? 1.05 : 1 }}
                transition={{ duration: nodeDuration, ease: EASE_OUT }}
                className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-200 ${
                  isCompleted
                    ? 'border-brand-700 bg-brand-700 text-white'
                    : isCurrent
                      ? 'border-brand-700 bg-white text-brand-700 ring-4 ring-brand-100'
                      : 'border-stone-300 bg-white text-stone-400'
                }`}
              >
                {isCompleted ? (
                  <Check size={14} strokeWidth={2.75} aria-hidden="true" />
                ) : (
                  <Icon size={14} aria-hidden="true" />
                )}
              </motion.div>

              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <p
                    className={`text-xs font-bold ${
                      isReached ? 'text-slate-900' : 'text-stone-400'
                    }`}
                  >
                    {stage.label}
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isCompleted
                        ? 'bg-brand-100 text-brand-800'
                        : isCurrent
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    {stateText}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-stone-500">{stage.hint}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </div>
  );
}
