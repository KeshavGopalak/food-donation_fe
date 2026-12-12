"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, MapPin } from "lucide-react";
import { getAllAdminDonations, type DonationHistoryItem } from "@/services/adminServices";
import { updateDonationStatus } from "@/services/volunteerServices";
import { queryKeys } from "@/services/queries/queryKeys";

const PAGE_SIZE = 8;
type DonationFilter = "All donations" | "Needs review" | "Reviewed";

export default function DonationReviews() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<DonationFilter>("All donations");
  const [currentPage, setCurrentPage] = useState(1);
  const {
    data: donations = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: queryKeys.admin.donations,
    queryFn: getAllAdminDonations,
  });
  const reviewMutation = useMutation({
    mutationFn: (donationId: string) => updateDonationStatus(donationId, "Verified"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.donations });
      await queryClient.invalidateQueries({ queryKey: queryKeys.donations.all });
    },
  });
  const filteredDonations = useMemo(() => donations.filter((donation) => {
    if (filter === "Needs review") return donation.status === "Available";
    if (filter === "Reviewed") return donation.status !== "Available";
    return true;
  }), [donations, filter]);
  const totalPages = Math.ceil(filteredDonations.length / PAGE_SIZE);
  const page = Math.min(currentPage, Math.max(totalPages, 1));
  const visibleDonations = filteredDonations.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  const changeFilter = (nextFilter: DonationFilter) => {
    setFilter(nextFilter);
    setCurrentPage(1);
  };

  return (
    <main className="flex-1 bg-indigo-50/40 p-5 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-indigo-700">
              <ClipboardList className="h-4 w-4" />
              Donation reviews
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-950">Donation review queue</h2>
            <p className="mt-1 text-sm text-slate-600">
              Review new submissions and check the status of donations already processed.
            </p>
          </div>
          <div className="rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
            <span className="font-semibold text-indigo-700">{donations.filter((donation) => donation.status === "Available").length}</span>
            {" "}awaiting review
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2" aria-label="Filter donations">
          {(["All donations", "Needs review", "Reviewed"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => changeFilter(option)}
              aria-pressed={filter === option}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                filter === option
                  ? "bg-indigo-700 text-white shadow-sm"
                  : "border border-indigo-100 bg-white text-slate-600 hover:bg-indigo-50"
              }`}
            >
              {option}
              {option === "Needs review" && (
                <span className="ml-2 rounded-full bg-white/20 px-2 py-0.5 text-xs">
                  {donations.filter((donation) => donation.status === "Available").length}
                </span>
              )}
            </button>
          ))}
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error.message}
          </div>
        )}
        {reviewMutation.isError && (
          <div role="alert" className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {reviewMutation.error.message}
          </div>
        )}

        <section className="overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="font-semibold text-slate-900">{filter}</h3>
            <span className="text-xs text-slate-500">{filteredDonations.length} total</span>
          </div>

          <div className="divide-y divide-slate-100">
            {isLoading && <p className="p-6 text-sm text-slate-500">Loading donations...</p>}
            {!isLoading && !error && visibleDonations.length === 0 && (
              <p className="p-8 text-center text-sm text-slate-500">No donations match this view.</p>
            )}
            {visibleDonations.map((donation: DonationHistoryItem) => (
              <article key={donation._id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-semibold text-slate-900">{donation.itemName}</h4>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      donation.status === "Available"
                        ? "bg-amber-50 text-amber-800"
                        : donation.status === "Completed"
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-indigo-50 text-indigo-800"
                    }`}>
                      {donation.status === "Available" ? "Needs review" : donation.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {donation.foodType} · {donation.quantity} · Donated by {donation.donorName}
                  </p>
                  <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-600">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <span>{donation.pickupLocation}</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Submitted {new Date(donation.createdAt).toLocaleDateString()}
                  </p>
                </div>
                {donation.status === "Available" ? (
                  <button
                    type="button"
                    onClick={() => reviewMutation.mutate(donation._id)}
                    disabled={reviewMutation.isPending}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {reviewMutation.isPending && reviewMutation.variables === donation._id ? "Verifying..." : "Verify donation"}
                  </button>
                ) : (
                  <span className="shrink-0 text-xs text-slate-500">
                    {donation.status === "Verified" ? "Ready for volunteer pickup" : "Review complete"}
                  </span>
                )}
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <nav aria-label="Donation pages" className="flex flex-wrap items-center justify-center gap-2 border-t border-slate-100 p-4">
              <button
                type="button"
                onClick={() => setCurrentPage((value) => Math.max(1, value - 1))}
                disabled={page === 1}
                aria-label="Previous page"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {pageNumbers.map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setCurrentPage(pageNumber)}
                  aria-label={`Go to page ${pageNumber}`}
                  aria-current={pageNumber === page ? "page" : undefined}
                  className={`h-9 min-w-9 rounded-lg px-2 text-sm font-medium ${
                    pageNumber === page ? "bg-indigo-700 text-white" : "border border-slate-200 text-slate-600 hover:bg-indigo-50"
                  }`}
                >
                  {pageNumber}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCurrentPage((value) => Math.min(totalPages, value + 1))}
                disabled={page === totalPages}
                aria-label="Next page"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}
