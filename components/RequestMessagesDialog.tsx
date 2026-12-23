"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type { FeatureRequest, RequestMessage } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

/**
 * Shared messaging dialog used by both Owner and Admin dashboards
 * to chat about a feature request.
 */
export function RequestMessagesDialog({
  role,
  request,
  onClose,
}: {
  role: "owner" | "admin";
  request: FeatureRequest | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);

  const requestId = request?.id ?? 0;
  const endpoint =
    role === "admin"
      ? `/admin/feature-requests/${requestId}/messages`
      : `/owner/feature-requests/${requestId}/messages`;

  const messagesKey =
    role === "admin"
      ? queryKeys.admin.requestMessages(requestId)
      : queryKeys.owner.requestMessages(requestId);

  const messagesQuery = useQuery({
    queryKey: messagesKey,
    queryFn: () => apiFetch<{ messages: RequestMessage[] }>(endpoint),
    enabled: Boolean(request),
  });

  const sendMutation = useMutation({
    mutationFn: (body: string) =>
      apiFetch<{ message: RequestMessage }>(endpoint, {
        method: "POST",
        body: JSON.stringify({ body }),
      }),
    onMutate: () => {
      setSendError(null);
    },
    onSuccess: () => {
      setDraft("");
      void queryClient.invalidateQueries({ queryKey: messagesKey });
      void queryClient.invalidateQueries({
        queryKey: role === "admin" ? queryKeys.admin.requests : queryKeys.owner.requests,
      });
    },
    onError: (err) => {
      setSendError(
        err instanceof ApiError ? err.message : "Could not send message."
      );
    },
  });

  function handleSend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    sendMutation.mutate(trimmed);
  }

  const messages = messagesQuery.data?.messages ?? [];
  const targetLabel =
    request?.request_type === "profile"
      ? "Owner Profile Spotlight"
      : request?.turf_name || "Turf Listing";

  return (
    <Dialog
      open={Boolean(request)}
      onOpenChange={(open) => {
        if (!open) {
          setDraft("");
          setSendError(null);
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2.5 flex-wrap">
            <DialogTitle>{targetLabel}</DialogTitle>
            {request && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                  request.status === "Approved"
                    ? "bg-[#c8ff4d] text-[#081200]"
                    : request.status === "Rejected"
                      ? "bg-[#2a1212] text-red-200 border border-red-400/40"
                      : "bg-[#162720] text-[#fff4cf] border border-[#fff4cf]/35"
                }`}
              >
                {request.status}
              </span>
            )}
          </div>
          <DialogDescription>
            {role === "admin"
              ? `Conversation with ${request?.owner_name || "owner"} about featuring this listing.`
              : "Chat directly with the admin team about your featured spot request."}
          </DialogDescription>
        </DialogHeader>

        {/* Thread list */}
        <div className="max-h-72 overflow-y-auto space-y-3 rounded-2xl border border-[#1d2f27] bg-[#050b09] p-4">
          {messagesQuery.isLoading ? (
            <p className="text-sm text-[#8da397]">Loading messages...</p>
          ) : messagesQuery.error ? (
            <p className="text-sm text-red-300">Could not load messages.</p>
          ) : messages.length === 0 ? (
            <p className="text-sm text-[#8da397]">No messages yet. Say hello below.</p>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender_role === role;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                >
                  <div className="mb-1 flex items-center gap-2 text-[11px] text-[#8da397]">
                    <span className="font-semibold text-[#eef5ef]">
                      {isMine ? "You" : msg.sender_name}
                    </span>
                    <span className="uppercase tracking-wider text-[#c8ff4d]">
                      {msg.sender_role}
                    </span>
                  </div>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap break-words ${
                      isMine
                        ? "bg-[#c8ff4d] text-[#081200] font-medium"
                        : "bg-[#0c1713] text-[#eef5ef] border border-[#1d2f27]"
                    }`}
                  >
                    {msg.body}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {sendError && (
          <p role="alert" className="text-xs text-red-300">
            {sendError}
          </p>
        )}

        {/* Composer */}
        <form onSubmit={handleSend} className="space-y-3">
          <Textarea
            rows={2}
            maxLength={1000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              role === "admin"
                ? "Write a reply to the owner..."
                : "Write a message to the admin..."
            }
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button
              type="submit"
              disabled={!draft.trim() || sendMutation.isPending}
            >
              {sendMutation.isPending ? "Sending..." : "Send message"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
