export type Role = "player" | "owner" | "admin";

export type BookingStatus =
  | "Pending"
  | "Paid"
  | "Approved"
  | "Completed"
  | "Cancelled";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  avatar_url: string | null;
  phone: string | null;
  city: string | null;
  bio: string;
  preferred_position: string | null;
  business_name: string | null;
  profile_completed: boolean;
  is_featured: boolean;
  is_flagged: boolean;
  flag_reason: string | null;
  flagged_at: string | null;
  is_blocked: boolean;
  created_at: string;
}

export interface TurfImage {
  id: number;
  turf_id: number;
  url: string;
  public_id: string;
  sort_order: number;
  created_at: string;
}

export interface Turf {
  id: number;
  owner_id: number;
  owner_name?: string;
  name: string;
  area: string;
  size: string;
  price_per_hour: number;
  open_hour: number;
  close_hour: number;
  description: string;
  image_url: string | null;
  location_address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  images?: TurfImage[];
  is_featured?: boolean;
  featured_at?: string | null;
  created_at: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TurfSlot {
  hour: number;
  label: string;
  price: number;
  available: boolean;
  status: BookingStatus | null;
}

export interface Booking {
  id: number;
  turf_id: number;
  player_id: number;
  date: string;
  hour: number;
  amount: number;
  status: BookingStatus;
  created_at: string;
  turf_name?: string;
  turf_area?: string;
  turf_size?: string;
  turf_image_url?: string | null;
  player_name?: string;
  player_email?: string;
  payment_status?: string | null;
  payment_tran_id?: string | null;
}

export interface PaymentRecord {
  id: number;
  booking_id: number;
  player_id: number;
  tran_id: string;
  val_id: string | null;
  amount: number;
  status: string;
  created_at: string;
  player_name: string;
  player_email: string;
  booking_date: string;
  booking_hour: number;
  booking_status: BookingStatus;
  turf_name: string;
}

export interface OwnerStats {
  totalTurfs: number;
  totalBookings: number;
  pendingApprovals: number;
  approvedBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  revenue: number;
}

export type FeatureRequestStatus = "Pending" | "Approved" | "Rejected";
export type FeatureRequestType = "turf" | "profile";

export interface FeatureRequest {
  id: number;
  owner_id: number;
  turf_id: number | null;
  request_type: FeatureRequestType;
  message: string;
  status: FeatureRequestStatus;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  owner_name?: string;
  owner_email?: string;
  owner_avatar_url?: string | null;
  owner_is_flagged?: boolean;
  owner_is_featured?: boolean;
  turf_name?: string | null;
  turf_area?: string | null;
  turf_is_featured?: boolean | null;
  message_count?: number;
  last_message?: string | null;
}

export interface RequestMessage {
  id: number;
  request_id: number;
  sender_id: number;
  sender_role: "owner" | "admin";
  sender_name: string;
  body: string;
  created_at: string;
}

export interface FeaturedOwner {
  id: number;
  name: string;
  avatar_url: string | null;
  city: string | null;
  business_name: string | null;
  bio: string;
  turf_count: number;
}

export interface AdminStats {
  totalUsers: number;
  totalPlayers: number;
  totalOwners: number;
  blockedUsers: number;
  flaggedUsers: number;
  pendingFeatureRequests: number;
  featuredTurfs: number;
  totalTurfs: number;
  totalBookings: number;
  activeBookings: number;
  completedBookings: number;
  totalPayments: number;
  paidPayments: number;
  totalRevenue: number;
}
