"use client";

import { ChevronLeft, ChevronRight, MapPin, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDonations } from "@/hooks/auth/useDonation";
import { updateDonationStatus } from "@/services/volunteerServices";
import { queryKeys } from "@/services/queries/queryKeys";
import DonationMap from "./DonationMap";

export default function NearbyRequests() {
  const queryClient = useQueryClient();
  const { data = [], isLoading, error } = useDonations();
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedDonationId, setSelectedDonationId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const requestsPerPage = 5;
  const totalPages = Math.ceil(data.length / requestsPerPage);
  const page = Math.min(currentPage, Math.max(totalPages, 1));
  const visibleRequests = data.slice((page - 1) * requestsPerPage, page * requestsPerPage);
  const statusMutation = useMutation({
    mutationFn: ({ donationId, status }: { donationId: string; status: string }) =>
      updateDonationStatus(donationId, status),
    onSuccess: async () => {
      setActionError(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.donations.all });
    },
    onError: (mutationError: Error) => setActionError(mutationError.message),
  });

  return (
    <main className="flex min-h-[calc(100vh-4rem)] flex-1 flex-col bg-sky-50/60 lg:flex-row">
      <section className="flex w-full shrink-0 flex-col border-r border-sky-100 bg-white lg:w-[26rem]">
        <div className="border-b border-sky-100 px-5 py-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <MapPin className="h-4 w-4 text-cyan-700" />
            Verified pickup requests
          </div>
          <p className="mt-1 text-xs text-slate-500">Accept a pickup, then confirm delivery at the shelter.</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {isLoading && <p className="p-4 text-sm text-slate-500">Loading verified donations…</p>}
          {error && <p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error.message}</p>}
          {actionError && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{actionError}</p>}
          {!isLoading && !error && data.length === 0 && (
            <div className="rounded-2xl border border-dashed border-sky-200 p-6 text-center">
              <UtensilsCrossed className="mx-auto h-6 w-6 text-cyan-700" />
              <p className="mt-3 text-sm font-semibold text-slate-800">All caught up</p>
              <p className="mt-1 text-xs text-slate-500">New requests appear here after an admin verifies them.</p>
            </div>
          )}

          <div className="flex flex-col gap-3">
            {visibleRequests.map((donation) => {
              const isAssigned = donation.status === "Pending Pickup";
              const nextStatus = isAssigned ? "Completed" : "Pending Pickup";
              const actionLabel = isAssigned ? "Confirm delivered to shelter" : "Accept pickup";
              const isPending = statusMutation.isPending && statusMutation.variables?.donationId === donation._id;

              return (
                <article
                  key={donation._id}
                  className={`rounded-2xl border bg-white p-4 shadow-sm transition-colors ${
                    selectedDonationId === donation._id ? "border-cyan-400 ring-2 ring-cyan-100" : "border-sky-100"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDonationId(donation._id)}
                    className="w-full text-left"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-slate-900">{donation.itemName}</div>
                        <div className="mt-1 text-xs text-slate-500">
                          {donation.quantity} · {donation.foodType}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-800">
                        {donation.status}
                      </span>
                    </div>
                    <div className="mt-3 flex items-start gap-2 text-xs text-slate-500">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-700" />
                      <span>{donation.pickupLocation}</span>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">{donation.description}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => statusMutation.mutate({ donationId: donation._id, status: nextStatus })}
                    disabled={statusMutation.isPending}
                    className="mt-4 w-full rounded-xl bg-cyan-700 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cyan-800 disabled:cursor-wait disabled:opacity-60"
                  >
                    {isPending ? "Updating…" : actionLabel}
                  </button>
                </article>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((value) => Math.max(1, value - 1))}
                disabled={page === 1}
                aria-label="Previous page"
                className="rounded-lg border border-sky-100 p-2 text-slate-600 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
              <button
                type="button"
                onClick={() => setCurrentPage((value) => Math.min(totalPages, value + 1))}
                disabled={page === totalPages}
                aria-label="Next page"
                className="rounded-lg border border-sky-100 p-2 text-slate-600 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      <DonationMap donations={data} selectedDonationId={selectedDonationId} onSelect={setSelectedDonationId} />
    </main>
  );
}
