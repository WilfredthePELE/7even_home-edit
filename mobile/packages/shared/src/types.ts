export interface Property {
  id: string;
  title: string;
  description: string;
  price: number;
  neighborhood: string;
  type: string;
  beds: number;
  baths: number;
  sqft: number;
  rating: number;
  images: string[];
  amenities: string[];
  highlights: string[];
  location: { lat: number; lng: number };
  hostName: string;
  hostAvatar: string;
  status: 'draft' | 'pending_review' | 'approved' | 'rejected' | 'suspended' | 'archived' | 'Active' | 'Leased';
  createdBy: string;
  rules?: {
    checkIn?: string;
    checkOut?: string;
    maxGuests?: number;
    minNights?: number;
    cleaningFee?: number;
    securityDeposit?: number;
    smoking?: boolean;
    pets?: boolean;
    parties?: boolean;
  };
}

export interface Booking {
  id: string;
  propertyId: string;
  property: Property;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled';
  createdAt: string;
  paymentMethod: 'card' | 'bank';
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'guest' | 'host' | 'admin';
  avatar?: string;
  phone?: string;
}

export interface SearchFilters {
  query: string;
  neighborhood: string;
  type: string;
  minPrice: number;
  maxPrice: number;
  beds: number;
  baths: number;
  sortBy: 'price_asc' | 'price_desc' | 'newest' | 'rating';
}

export interface TourScene {
  id: string;
  property_id: string;
  room_name: string;
  image_url: string;
  sort_order: number;
}
