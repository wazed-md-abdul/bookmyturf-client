"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const NOTICE_STORAGE_KEY = "bookmyturf_notice_seen_v1";

/**
 * One-time informational opening dialog letting visitors know we use cookies
 * and send booking/transaction updates via email. No accept/reject buttons.
 */
export function SiteNoticeDialog() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const alreadySeen = window.localStorage.getItem(NOTICE_STORAGE_KEY);
      if (!alreadySeen) {
        setOpen(true);
      }
    } catch {
      // Ignore storage access errors in private mode
    }
  }, []);

  function dismiss() {
    setOpen(false);
    try {
      window.localStorage.setItem(NOTICE_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) dismiss();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Quick heads-up</DialogTitle>
          <DialogDescription>
            A couple of short notes before you explore BookMyTurf:
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-sm text-[#eef5ef]">
          <div className="rounded-2xl border border-[#1d2f27] bg-[#050b09] p-4">
            <p className="font-bold text-[#c8ff4d]">Cookies</p>
            <p className="mt-1 text-xs leading-relaxed text-[#c3d3ca]">
              We use essential cookies to keep you signed in and keep the site
              working smoothly.
            </p>
          </div>
          <div className="rounded-2xl border border-[#1d2f27] bg-[#050b09] p-4">
            <p className="font-bold text-[#c8ff4d]">Email notifications</p>
            <p className="mt-1 text-xs leading-relaxed text-[#c3d3ca]">
              All booking updates, payment invoices, and important notifications
              are sent directly to your email.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" onClick={dismiss} className="w-full sm:w-auto">
            Got it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
