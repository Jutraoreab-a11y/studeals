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
  stripe_account_id: string | null;
  payouts_enabled: boolean;
  pay_test: boolean;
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
  shipping_price: number;
  parcel_g: number | null;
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

export interface Offer {
  id: string;
  listing_id: string | null;
  gig_id: string | null;
  member_id: string;
  owner_id: string;
  amount: number;
  last_by: string;
  status: "pending" | "accepted" | "declined";
  updated_at: string;
}

export type OrderStatus = "pending" | "held" | "disputed" | "released" | "refunded" | "failed";

export interface Order {
  id: string;
  type: "listing" | "gig";
  reference_id: string;
  buyer_id: string;
  seller_id: string;
  title: string;
  amount: number;
  shipping: number;
  platform_fee: number;
  seller_fee: number;
  seller_total: number;
  parcel_g: number | null;
  relay: { code: string; name: string; address: string; postal_code: string; city: string } | null;
  delivered_at: string | null;
  delivery: "hand" | "post" | "service";
  status: OrderStatus;
  is_test: boolean;
  ship_address: { name: string; line1: string; line2: string | null; postal_code: string; city: string } | null;
  tracking: string | null;
  created_at: string;
  held_at: string | null;
  shipped_at: string | null;
  released_at: string | null;
  closed_at: string | null;
  close_reason: string | null;
}
