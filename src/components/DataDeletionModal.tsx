import React, { useState } from 'react';
import { Check, ShieldAlert, Trash2, X } from 'lucide-react';
import type { CustomerProfile } from '../types/bouquet';
import { submitDeletionRequest } from '../utils/api';

interface DataDeletionModalProps {
  customer: CustomerProfile;
  customerToken: string;
  onDeleted: () => void;
  onClose: () => void;
}

export function DataDeletionModal({
  customer,
  customerToken,
  onDeleted,
  onClose,
}: DataDeletionModalProps) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAction = async (deleteImmediately: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const res = await submitDeletionRequest(customerToken, {
        reason: reason.trim(),
        deleteImmediately,
      });
      if (res.deleted) {
        onDeleted();
      } else {
        setDoneMessage(
          'Your deletion request has been submitted to the owner of Forever in Bloom.'
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not process your request right now.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy and Data Deletion"
    >
      <div className="bg-[#FBF9F4] border border-[#D6D3C4] rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-[#1E3A8A] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#E0F2FE]" />
            <h3 className="font-editorial text-xl font-bold">
              Your Data &amp; Privacy
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
            aria-label="Close privacy dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {doneMessage ? (
            <div className="space-y-4 text-center py-3">
              <div className="w-11 h-11 rounded-full bg-[#DCFCE7] text-[#14532D] flex items-center justify-center mx-auto">
                <Check className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-[#0F172A]">
                {doneMessage}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-full bg-[#14532D] text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-[#334155]">
                Signed in as <strong>{customer.name}</strong> (
                {customer.email || customer.phone}). You can submit a deletion
                request for the owner to review, or permanently erase your
                registration, design sessions, and feedback immediately.
              </p>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#0F172A]">
                  Optional note / reason
                </span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Optional message for the owner..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs resize-none focus:outline-none focus:border-[#1E3A8A]"
                />
              </label>

              {error && (
                <p className="text-xs font-bold text-[#991B1B] bg-[#FEE2E2] rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction(false)}
                  className="w-full min-h-[42px] px-4 py-2 rounded-full bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
                >
                  Submit Deletion Request to Owner
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction(true)}
                  className="w-full min-h-[42px] px-4 py-2 rounded-full bg-[#FEF2F2] border border-[#FCA5A5] text-[#B91C1C] text-xs font-bold hover:bg-[#FEE2E2] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete My Records Immediately
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
