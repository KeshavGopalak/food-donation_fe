import { NearbyDonation } from "@/types/dashboardTypes";
import { API_BASE_URL, getAuthHeaders } from "@/api/config";

export interface DonationPayload {
  foodType: string;
  itemName: string;
  quantity: string;
  expiryWindow: string;
  pickupLocation: string;
  description: string;
  photoUrl: string | null;
}

export interface PickupLocationSuggestion {
  label: string;
  lat: number;
  lng: number;
}

// --- API Helper Functions ---
export const fetchNearbyDonations = async (): Promise<NearbyDonation[]> => {
  const response = await fetch(`${API_BASE_URL}/api/donations/nearby`);
  if (!response.ok) throw new Error("Failed to fetch nearby food");
  const data = await response.json();
  return data.donations || [];
};
export const createDonation = async (payload: DonationPayload) => {
  const response = await fetch(`${API_BASE_URL}/api/donations/create`, {
    method: "POST",
    headers: getAuthHeaders({
      "Content-Type": "application/json",
    }),
    credentials: "include",
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errData = await response.json();
    throw new Error(errData.message || "Failed to create donation");
  }

  return response.json();
};

export const suggestPickupLocations = async (
  query: string,
  signal?: AbortSignal,
): Promise<PickupLocationSuggestion[]> => {
  const params = new URLSearchParams({ q: query });
  const response = await fetch(`${API_BASE_URL}/api/donations/locations/suggest?${params}`, { signal });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.message || "Unable to check this location");
  }
  const data = await response.json();
  return data.locations ?? [];
};

export const getDonationCount = async (): Promise<number> => {
  const response = await fetch(`${API_BASE_URL}/api/donations/count`);
  if (!response.ok) throw new Error("Failed to fetch donation count");
  const data = await response.json();
  return data.count || 0;
}

export const getDatabaseMessage = async (): Promise<string> => {
  const response = await fetch(`${API_BASE_URL}/api/database`);
  if (!response.ok) throw new Error("Failed to load database status");
  const data = await response.json();
  return data?.message || "No message";
};