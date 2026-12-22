export type ListingStatus = "active" | "reserved" | "sold" | "removed";
export type GigStatus = "open" | "in_progress" | "completed" | "cancelled";

export interface UserProfile {
  id: string;
  email: string | null;
  display_name: string | null;
  password_set_at: string | null;
  deleted_at: string | null;
  city: string | null;
  avatar_url: string | null;
  is_admin: boolean;
  is_banned: boolean;
  created_at: string;
}

export interface Listing {
  id: string;
  seller_id: string;
  city: string;
  title: string;
  description: string | null;
  price: number;
  category: "goods" | "room_match";
  subcategory: string;
  delivery: "hand" | "post" | "both";
  is_urgent: boolean;
  images: string[];
  status: ListingStatus;
  created_at: string;
}

export interface Gig {
  id: string;
  requester_id: string;
  worker_id: string | null;
  city: string;
  category: string;
  title: string;
  description: string | null;
  reward_amount: number;
  is_sos: boolean;
  status: GigStatus;
  created_at: string;
}
