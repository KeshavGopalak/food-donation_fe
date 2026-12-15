import { BackendDonation } from "@/types/volunteerTypes";
import { API_BASE_URL, getAuthHeaders } from "@/api/config";


export async function getDonations(): Promise<BackendDonation[]> {
  const response = await fetch(`${API_BASE_URL}/api/donations/all`, {
    method: "GET",
    headers: getAuthHeaders({
      "Content-Type": "application/json",
    }),
    credentials: "include",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch donations: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data.donations ?? [];
}

export async function getDonationsByDonor(donorId: string): Promise<BackendDonation[]> {
  const response = await fetch(`${API_BASE_URL}/api/donations/donor/${donorId}`, {
    method: "GET",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    credentials: "include",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch your donations: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data.donations ?? [];
}

export const updateDonationStatus = async (donationId: string, status: string) => {
  const response = await fetch(`${API_BASE_URL}/api/donations/${donationId}/status`, {
    method: "PATCH",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    credentials: "include",
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.message || "Failed to update donation status");
  }
  const data = await response.json();
  return data.donation as BackendDonation;
};
export const fetchPendingPickupRequests = async (): Promise<BackendDonation[]> => {
  const response = await fetch(`${API_BASE_URL}/api/donations/search/status/Pending%20Pickup`, {
    credentials: "include",
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error("Failed to fetch pending pickup requests");
  const data = await response.json() as { donations?: BackendDonation[] };
  return data.donations ?? [];
};