"use client";

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  Truck,
  Soup,
  Building2,
  Recycle,
  Croissant,
  ChartColumn,
  ArrowRight,
  MapPin,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { getDonationsByDonor } from '@/services/volunteerServices';
import { queryKeys } from '@/services/queries/queryKeys';
import type { BackendDonation } from '@/types/volunteerTypes';

function trackingStage(status: string) {
  switch (status) {
    case "Verified": return 1;
    case "Pending Pickup": return 2;
    case "Completed": return 3;
    default: return 0;
  }
}

function trackingLabel(status: string) {
  switch (status) {
    case "Verified": return "Admin verified";
    case "Pending Pickup": return "Volunteer accepted";
    case "Completed": return "Delivered to shelter";
    case "Expired": return "Expired";
    default: return "Awaiting admin verification";
  }
}

export default function Dashboard() {
  const [donorId, setDonorId] = React.useState<string | null>(null);
  const [donationPage, setDonationPage] = React.useState(1);

  React.useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedUser = localStorage.getItem("user");
        const user = savedUser ? JSON.parse(savedUser) : null;
        setDonorId(user?._id ?? user?.id ?? null);
      } catch (error) {
        console.error("Unable to read the signed-in user:", error);
      }
    });
  }, []);

  const {
    data: donations = [],
    isLoading: donationsLoading,
    error: donationsError,
  } = useQuery<BackendDonation[]>({
    queryKey: queryKeys.donations.byDonor(donorId ?? ""),
    queryFn: () => {
      if (!donorId) throw new Error("A signed-in donor is required");
      return getDonationsByDonor(donorId);
    },
    enabled: Boolean(donorId),
  });
  const activeDonationCount = donations.filter((donation) =>
    ["Available", "Verified", "Pending Pickup"].includes(donation.status),
  ).length;
  const donationsPerPage = 5;
  const totalDonationPages = Math.ceil(donations.length / donationsPerPage);
  const currentDonationPage = Math.min(donationPage, Math.max(totalDonationPages, 1));
  const visibleDonations = donations.slice(
    (currentDonationPage - 1) * donationsPerPage,
    currentDonationPage * donationsPerPage,
  );

  return (
    <div className="min-h-screen bg-emerald-50/40 flex font-sans text-slate-900">
      {/* Sidebar */}

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Content */}
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          {/* Stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm shadow-emerald-950/5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-500 font-medium">Active Donations</span>
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <Truck className="w-4 h-4 text-emerald-600" />
                </div>
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">{activeDonationCount}</div>
              <div className="flex items-center gap-1 text-xs text-emerald-600 font-semibold">
                <Truck className="w-3 h-3" />
                Live status from your donations
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-amber-100 p-5 shadow-sm shadow-amber-950/5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-500 font-medium">Meals Shared</span>
                <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                  <Soup className="w-4 h-4 text-amber-600" />
                </div>
              </div>
              <div className="text-3xl font-bold text-amber-600 mb-1">450</div>
              <div className="text-xs text-gray-400">Lifetime Impact</div>
            </div>

            <div className="bg-white rounded-2xl border border-sky-100 p-5 shadow-sm shadow-sky-950/5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-500 font-medium">Shelters Supported</span>
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Building2 className="w-4 h-4 text-blue-600" />
                </div>
              </div>
              <div className="text-3xl font-bold text-blue-600 mb-1">12</div>
              <div className="text-xs text-gray-400">Across 5 districts</div>
            </div>
          </div>

          {/* Two column layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left column */}
            <div className="lg:col-span-1 flex flex-col gap-4">
              <div className="bg-linear-to-br from-emerald-700 to-emerald-900 rounded-2xl p-6 text-white shadow-lg shadow-emerald-950/15">
                <h3 className="text-lg font-bold mb-2">Ready to share?</h3>
                <p className="text-sm text-emerald-50 leading-relaxed mb-5">
                  Submit your excess inventory and our logistics team will handle the rest.
                </p>
                <Link href="/userdb/donations" className="bg-white text-emerald-700 text-sm font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 hover:bg-emerald-50 transition-colors shadow-sm">
                  Donate Food
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm shadow-emerald-950/5">
                <h3 className="text-sm font-semibold text-gray-900 mb-4">Quick Insights</h3>
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-500">
                      <Recycle className="w-4 h-4 text-emerald-600" />
                      <span className="text-sm">CO2 Saved</span>
                    </div>
                    <span className="text-sm font-bold text-gray-900">12.5kg</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-500">
                      <Croissant className="w-4 h-4 text-amber-600" />
                      <span className="text-sm">Most Donated</span>
                    </div>
                    <span className="text-sm font-bold text-gray-900">Bakery</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right column */}
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-gray-900">Live Trackings</h3>
                <Link href="/userdb/donations" className="text-sm text-emerald-600 font-medium hover:underline">
                  View all history
                </Link>
              </div>

              <div className="flex flex-col gap-4">
                {donationsLoading && (
                  <div className="rounded-2xl border border-emerald-100 bg-white p-5 text-sm text-gray-500">
                    Loading your donation progress…
                  </div>
                )}
                {donationsError && (
                  <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
                    {donationsError.message}
                  </div>
                )}
                {!donationsLoading && !donationsError && donations.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-6 text-sm text-gray-500">
                    Your donations and their four-step progress will appear here.
                  </div>
                )}
                {visibleDonations.map((donation) => {
                  const step = trackingStage(donation.status);
                  return (
                    <article key={donation._id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm shadow-emerald-950/5">
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100">
                            <ChartColumn className="h-5 w-5 text-emerald-700" />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-gray-900">{donation.itemName}</div>
                            <div className="text-xs text-gray-400">{donation.foodType} · {donation.quantity}</div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                          {trackingLabel(donation.status)}
                        </span>
                      </div>
                      <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
                        <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${((step + 1) / 4) * 100}%` }} />
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-[10px] sm:text-xs">
                        {["Posted", "Admin verified", "Volunteer accepted", "At shelter"].map((stage, index) => (
                          <span key={stage} className={index <= step ? "font-semibold text-emerald-800" : "text-gray-400"}>
                            {stage}
                          </span>
                        ))}
                      </div>
                      <div className="mt-4 flex items-start gap-2 border-t border-gray-100 pt-3 text-xs text-gray-500">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                        {donation.pickupLocation}
                      </div>
                    </article>
                  );
                })}
              </div>
              {totalDonationPages > 1 && (
                <nav aria-label="Donation tracking pages" className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDonationPage((value) => Math.max(1, value - 1))}
                    disabled={currentDonationPage === 1}
                    aria-label="Previous page"
                    className="rounded-lg border border-emerald-100 bg-white p-2 text-slate-600 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  {Array.from({ length: totalDonationPages }, (_, index) => index + 1).map((pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      onClick={() => setDonationPage(pageNumber)}
                      aria-label={`Go to page ${pageNumber}`}
                      aria-current={pageNumber === currentDonationPage ? "page" : undefined}
                      className={`h-9 min-w-9 rounded-lg px-2 text-sm font-medium ${
                        pageNumber === currentDonationPage ? "bg-emerald-700 text-white" : "border border-emerald-100 bg-white text-slate-600 hover:bg-emerald-50"
                      }`}
                    >
                      {pageNumber}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setDonationPage((value) => Math.min(totalDonationPages, value + 1))}
                    disabled={currentDonationPage === totalDonationPages}
                    aria-label="Next page"
                    className="rounded-lg border border-emerald-100 bg-white p-2 text-slate-600 disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </nav>
              )}
            </div>
          </div>
        </main>

      </div>
    </div>
  );
}