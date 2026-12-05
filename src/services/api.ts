/**
 * 7even Homes API Client
 * Replaces the Firebase/Firestore service.
 * All API calls go through our Express backend.
 */

import { logout as supabaseLogout } from '@/lib/supabase';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('7even_token');
  if (token) {
    return { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
  }
  return { 'Content-Type': 'application/json' };
}

async function request<T>(url: string, options: RequestInit = {}, authenticated=true): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    signal: options.signal ? AbortSignal.any([options.signal,AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000),
    headers: {
      ...(authenticated?getAuthHeaders():{}),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({error:'The server returned an invalid response'}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  return data as T;
}

// ─── Auth ──────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  avatar_url: string;
  bio?: string;
  address?: string;
  city?: string;
  nationality?: string;
  occupation?: string;
  id_type?: string;
  id_number?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  has_password?: boolean;
  created_at?: string;
  role: 'user' | 'host' | 'admin';
}

export interface AuthResponse {
  token: string;
  user: User;
}

// Normalize a property row from the API (flat fields, JSON-string images/amenities,
// optional host_*/rating/sqft) into the nested shape the UI components expect.
// This is the single source of truth so every caller (ListingDetail, cards, etc.) is safe.
function parseJsonField(v: any, fallback: any = []) {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return fallback;
    // try JSON first
    try { const p=JSON.parse(s);return Array.isArray(p)?p.filter(x=>typeof x==='string'):fallback; }
    catch {
      // fall back to comma-separated
      if (s.includes(',')) return s.split(',').map((x: string) => x.trim()).filter(Boolean);
      return [s];
    }
  }
  return fallback;
}

function normalizeProperty(p: any): any {
  if (!p) return p;
  const images = parseJsonField(p.images, []);
  const amenities = parseJsonField(p.amenities, []);
  const rawReviews = (typeof p.reviews === 'number') ? p.reviews : (p.reviews ? Number(p.reviews) : 0);
  const reviews = rawReviews > 0 ? rawReviews : 4;
  const rawRating = Number(p.rating);
  const rating = Number.isFinite(rawRating) && rawRating > 0 ? rawRating : 5.0;
  const host = {
    name: p.host_name || p.hostName || '7even Host',
    avatar: p.host_avatar || p.hostAvatar || '',
    isSuperhost: !!p.host_is_superhost,
    duration: p.host_duration || '',
  };
  const coordinates = (p.lat != null && p.lng != null) ? { lat: Number(p.lat), lng: Number(p.lng) } : null;
  return {
    ...p,
    images,
    amenities,
    rating,
    reviews,
    host,
    coordinates,
    sqft: (p.sqft != null) ? Number(p.sqft) : 0,
    price: (typeof p.price === 'number') ? p.price : Number(p.price || 0),
    beds: Number(p.beds || 0),
    baths: Number(p.baths || 0),
    type: p.type || 'Apartment',
    status: p.status || 'approved',
    description: p.description || '',
    neighborhood: p.neighborhood || '',
    location: p.location || '',
    title: p.title || 'Untitled Property',
  };
}

export const api = {
  // Auth
  async register(email: string, password: string, full_name?: string): Promise<AuthResponse> {
    const data = await request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name }),
    });
    localStorage.setItem('7even_token', data.token);
    localStorage.setItem('7even_user', JSON.stringify(data.user));
    window.dispatchEvent(new Event('7even-auth'));
    return data;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const data = await request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('7even_token', data.token);
    localStorage.setItem('7even_user', JSON.stringify(data.user));
    window.dispatchEvent(new Event('7even-auth'));
    return data;
  },

  async googleAuth(accessToken: string): Promise<AuthResponse> {
    const data = await request<AuthResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ access_token: accessToken }),
    });
    localStorage.setItem('7even_token', data.token);
    localStorage.setItem('7even_user', JSON.stringify(data.user));
    window.dispatchEvent(new Event('7even-auth'));
    return data;
  },

  async getMe(): Promise<{ user: User }> {
    return request<{ user: User }>('/auth/me');
  },

  logout() {
    localStorage.removeItem('7even_token');
    localStorage.removeItem('7even_user');
    supabaseLogout();
    window.dispatchEvent(new Event('7even-auth'));
  },

  getStoredUser(): User | null {
    const raw = localStorage.getItem('7even_user');
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  },

  isLoggedIn(): boolean {
    return !!localStorage.getItem('7even_token');
  },

  isAdmin(): boolean {
    const user = this.getStoredUser();
    return user?.role === 'admin';
  },

  // Properties
  async getProperties(filters:Record<string,string|number|undefined>={},signal?:AbortSignal): Promise<{properties:any[];page?:{hasMore:boolean;nextCursor:string|null;limit:number}}> {
    const params=new URLSearchParams();for(const [k,v] of Object.entries(filters))if(v!==undefined&&v!=='')params.set(k,String(v));
    const data=await request<{properties:any[];page?:{hasMore:boolean;nextCursor:string|null;limit:number}}>('/properties?'+params,{...(signal?{signal}:{}),headers:{Accept:'application/json'}},false);
    return {...data,properties:(data.properties||[]).map(normalizeProperty)};
  },

  async getProperty(id: string): Promise<{ property: any }> {
    const data = await request<{ property: any }>(`/properties/${id}`);
    return { property: normalizeProperty(data.property) };
  },

  async createProperty(data: any): Promise<{ property: any }> {
    return request<{ property: any }>('/properties', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateProperty(id: string, data: any): Promise<{ property: any }> {
    return request<{ property: any }>(`/properties/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteProperty(id: string): Promise<{ success: boolean }> {
    return request<{ success: boolean }>(`/properties/${id}`, { method: 'DELETE' });
  },

  // Bookings
  async getBookings(): Promise<{ bookings: any[] }> {
    return request<{ bookings: any[] }>('/bookings');
  },

  async getBooking(id: string): Promise<{ booking: any }> {
    return request<{ booking: any }>(`/bookings/${id}`);
  },

  async createBooking(data: {
    property_id: string;
    check_in_date: string;
    tenure_months: number;
    payment_method?: string;
  }): Promise<{ booking: any }> {
    return request<{ booking: any }>('/bookings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateBooking(id: string, data: {
    status?: string;
    payment_status?: string;
    tenure_months?: number;
  }): Promise<{ booking: any }> {
    return request<{ booking: any }>(`/bookings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async cancelBooking(id: string): Promise<{ success: boolean }> {
    return request<{ success: boolean }>(`/bookings/${id}`, { method: 'DELETE' });
  },

  // Upload
  async uploadImages(files: FileList | File[]): Promise<{ urls: string[] }> {
    const fileArray = Array.from(files);
    if(fileArray.some(file=>!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)||file.size>4*1024*1024))throw new Error('Upload JPEG, PNG, WebP or GIF images up to 4 MB.');
    const urls: string[] = [];

    for (const file of fileArray) {
      const token = localStorage.getItem('7even_token');
      const res = await fetch(`${API_BASE}/upload`, {
        signal: AbortSignal.timeout(60000),
        method: 'POST',
        headers: token
          ? { 'Authorization': `Bearer ${token}`, 'Content-Type': file.type || 'image/jpeg' }
          : { 'Content-Type': file.type || 'image/jpeg' },
        body: file,
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Upload failed');
      }
      const data = await res.json();
      urls.push(data.url);
    }
    return { urls };
  },

  // Upload video
  async uploadVideo(file: File): Promise<{ url: string }> {
    if(file.size>4*1024*1024)throw new Error('Video uploads are limited to 4 MB on this deployment.');
    const token = localStorage.getItem('7even_token');
    const res = await fetch(`${API_BASE}/upload-video`, {
      method: 'POST',
      headers: token
        ? { 'Authorization': `Bearer ${token}`, 'Content-Type': file.type || 'video/webm' }
        : { 'Content-Type': file.type || 'video/webm' },
      body: file,
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Video upload failed');
    }
    return res.json();
  },

  // ─── Admin ──────────────────────────────────────

  async getAdminStats(): Promise<any> {
    return request('/admin/stats');
  },

  async getAdminActivity(): Promise<any> {
    return request('/admin/activity');
  },

  async getAdminLogs(limit?: number): Promise<{ logs: any[] }> {
    return request(`/admin/logs${limit ? `?limit=${limit}` : ''}`);
  },

  async getAdminProperties(): Promise<{ properties: any[] }> {
    const data=await request<{properties:any[]}>('/admin/properties');return {properties:data.properties.map(normalizeProperty)};
  },

  async createAdminProperty(data: any): Promise<{ property: any }> {
    return request('/admin/properties', { method: 'POST', body: JSON.stringify(data) });
  },

  async updateAdminProperty(id: string, data: any): Promise<{ property: any }> {
    return request(`/admin/properties/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },

  async deleteAdminProperty(id: string): Promise<{ success: boolean }> {
    return request(`/admin/properties/${id}`, { method: 'DELETE' });
  },

  async updatePropertyStatus(id: string, status: string): Promise<{ success: boolean }> {
    return request(`/admin/properties/${id}/status`, {
      method: 'PATCH', body: JSON.stringify({ status })
    });
  },

  async getAdminBookings(params?: { status?: string; search?: string }): Promise<{ bookings: any[] }> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    const qs = query.toString();
    return request(`/admin/bookings${qs ? `?${qs}` : ''}`);
  },

  async updateAdminBooking(id: string, data: { status?: string; payment_status?: string }): Promise<{ booking: any }> {
    return request(`/admin/bookings/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
  },

  async deleteAdminBooking(id: string): Promise<{ success: boolean }> {
    return request(`/admin/bookings/${id}`, { method: 'DELETE' });
  },

  async exportBookingsCSV(): Promise<void> {
    const token = localStorage.getItem('7even_token');
    const res = await fetch(`${API_BASE}/admin/bookings/export`, {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings-export-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async getAdminUsers(params?: { search?: string; role?: string }): Promise<{ users: any[] }> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.role) query.set('role', params.role);
    const qs = query.toString();
    return request(`/admin/users${qs ? `?${qs}` : ''}`);
  },

  async updateUserRole(id: string, role: string): Promise<{ success: boolean }> {
    return request(`/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) });
  },

  async updateUser(id: string, data: { full_name?: string; phone?: string }): Promise<{ success: boolean }> {
    return request(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },

  // ─── Admin Reviews / Moderation ────────────────

  async getAdminReviews(): Promise<{ reviews: any[] }> {
    return request('/admin/reviews');
  },

  async getAdminReviewDetail(id: string): Promise<any> {
    return request(`/admin/reviews/${id}`);
  },

  async getAdminReviewStats(): Promise<any> {
    return request('/admin/reviews-stats');
  },

  async approveReview(id: string, notes?: string): Promise<{ success: boolean; message: string }> {
    return request(`/admin/reviews/${id}/approve`, { method: 'PUT', body: JSON.stringify({ notes }) });
  },

  async rejectReview(id: string, reason: string, notes?: string): Promise<{ success: boolean; message: string }> {
    return request(`/admin/reviews/${id}/reject`, { method: 'PUT', body: JSON.stringify({ reason, notes }) });
  },

  async requestEdits(id: string, reason: string, notes?: string): Promise<{ success: boolean; message: string }> {
    return request(`/admin/reviews/${id}/request-edits`, { method: 'PUT', body: JSON.stringify({ reason, notes }) });
  },

  async suspendReview(id: string, reason: string, notes?: string): Promise<{ success: boolean; message: string }> {
    return request(`/admin/reviews/${id}/suspend`, { method: 'PUT', body: JSON.stringify({ reason, notes }) });
  },

  // ─── Host ──────────────────────────────────────

  async getHostDashboard(): Promise<any> {
    return request('/host/dashboard');
  },

  async getHostProperties(limit?:number): Promise<{ properties: any[] }> {
    const data=await request<{properties:any[]}>('/host/properties'+(limit?'?limit='+encodeURIComponent(limit):''));return {properties:data.properties.map(normalizeProperty)};
  },

  async createHostProperty(data: any): Promise<{ property: any }> {
    return request('/host/properties', { method: 'POST', body: JSON.stringify(data) });
  },

  async updateHostProperty(id: string, data: any): Promise<{ property: any }> {
    return request(`/host/properties/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },

  async deleteHostProperty(id: string): Promise<{ success: boolean }> {
    return request(`/host/properties/${id}`, { method: 'DELETE' });
  },

  async getHostBookings(): Promise<{ bookings: any[] }> {
    return request('/host/bookings');
  },

  async updateHostBookingStatus(id: string, status: string): Promise<{ success: boolean }> {
    return request(`/host/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
  },

  async getHostEarnings(): Promise<any> {
    return request('/host/earnings');
  },

  async getHostCalendar(propertyId?: string): Promise<any> {
    const qs = propertyId ? `?property_id=${propertyId}` : '';
    return request(`/host/calendar${qs}`);
  },

  async blockDates(propertyId: string, dates: string[], reason?: string): Promise<{ success: boolean }> {
    return request('/host/calendar/block', { method: 'POST', body: JSON.stringify({ property_id: propertyId, dates, reason }) });
  },

  async unblockDates(propertyId: string, dates: string[]): Promise<{ success: boolean }> {
    return request('/host/calendar/block', { method: 'DELETE', body: JSON.stringify({ property_id: propertyId, dates }) });
  },

  async getHostMessages(): Promise<{ conversations: any[] }> {
    return request('/host/messages');
  },

  async getHostConversation(conversationId: string): Promise<{ messages: any[] }> {
    return request(`/host/messages/${conversationId}`);
  },

  async sendHostMessage(data: { conversation_id?: string; content: string; recipient_id?: string; booking_id?: string; property_id?: string; subject?: string }): Promise<any> {
    return request('/host/messages', { method: 'POST', body: JSON.stringify(data) });
  },

  async getHostNotifications(): Promise<{ notifications: any[]; unreadCount: number }> {
    return request('/host/notifications');
  },

  async markNotificationRead(id: string): Promise<{ success: boolean }> {
    return request(`/host/notifications/${id}/read`, { method: 'POST' });
  },

  async markAllNotificationsRead(): Promise<{ success: boolean }> {
    return request('/host/notifications/read-all', { method: 'POST' });
  },

  async getHostProfile(): Promise<{ user: any; profile: any }> {
    return request('/host/profile');
  },

  async updateHostProfile(data: { full_name?: string; phone?: string; avatar_url?: string; bio?: string }): Promise<{ user: any }> {
    return request('/host/profile', { method: 'PUT', body: JSON.stringify(data) });
  },

  async applyToBecomeHost(bio?: string): Promise<{ success: boolean; message: string }> {
    return request('/host/apply', { method: 'POST', body: JSON.stringify({ bio }) });
  },

  // ─── Host Review Submission ────────────────────

  async submitPropertyForReview(id: string): Promise<{ success: boolean; message: string }> {
    return request(`/host/properties/${id}/submit`, { method: 'POST' });
  },

  async addPropertyImages(id: string, urls: string[]): Promise<{ success: boolean; images: string[] }> {
    return request(`/host/properties/${id}/images`, { method: 'POST', body: JSON.stringify({ urls }) });
  },

  async addPropertyVideos(id: string, videos: { url: string; thumbnail_url?: string; title?: string; duration?: number; file_size?: number }[]): Promise<{ success: boolean; videos: any[] }> {
    return request(`/host/properties/${id}/videos`, { method: 'POST', body: JSON.stringify({ videos }) });
  },

  async getPropertyVideos(id: string): Promise<{ videos: any[] }> {
    return request(`/host/properties/${id}/videos`);
  },

  async deletePropertyVideo(propertyId: string, videoId: string): Promise<{ success: boolean }> {
    return request(`/host/properties/${propertyId}/videos/${videoId}`, { method: 'DELETE' });
  },

  // ─── Platform Settings ─────────────────────────

  async getAdminSettings(): Promise<{ settings: Record<string, string> }> {
    return request('/admin/settings');
  },

  async updateAdminSettings(settings: Record<string, string>): Promise<{ success: boolean }> {
    return request('/admin/settings', { method: 'PUT', body: JSON.stringify({ settings }) });
  },

  async getPublicSettings(): Promise<{ settings: Record<string, string> }> {
    return request('/settings');
  },

  // ─── Virtual Tours (360 scenes) ────────────────

  async getTourScenes(propertyId: string): Promise<{ scenes: any[] }> {
    return request(`/tours/${propertyId}`);
  },

  async createTourScene(payload: { propertyId: string; roomName: string; imageUrl: string }): Promise<{ scene: any }> {
    return request('/tours', { method: 'POST', body: JSON.stringify(payload) });
  },

  async deleteTourScene(sceneId: string): Promise<{ success: boolean }> {
    return request(`/tours/scene/${sceneId}`, { method: 'DELETE' });
  },

  // ─── AI Agents ────────────────────────────────

  async aiChat(messages: { role: string; content: string }[]): Promise<{ reply: string }> {
    return request('/ai/chat', { method: 'POST', body: JSON.stringify({ messages }) });
  },

  async aiDraftResponse(ticketText: string): Promise<{ draft: string }> {
    return request('/ai/draft-response', { method: 'POST', body: JSON.stringify({ ticketText }) });
  },

  async aiSearch(query: string): Promise<{ filters: any; results: any[] }> {
    return request('/ai/search', { method: 'POST', body: JSON.stringify({ query }) });
  },

  async aiRecommend(propertyId?: string, interest?: string): Promise<{ recommendations: any[] }> {
    return request('/ai/recommend', { method: 'POST', body: JSON.stringify({ propertyId, interest }) });
  },

  async createLead(payload: { name?: string; email?: string; phone?: string; message?: string; propertyId?: string; source?: string }): Promise<{ success: boolean; id: string }> {
    return request('/leads', { method: 'POST', body: JSON.stringify(payload) });
  },

  async getAdminLeads(): Promise<{ leads: any[] }> {
    return request('/admin/leads');
  },

  // ─── User Profile & Credentials (self) ─────────

  async getMyProfile(): Promise<{ user: User }> {
    return request('/users/me');
  },

  async updateMyProfile(updates: {
    full_name?: string;
    phone?: string;
    avatar_url?: string;
    bio?: string;
    address?: string;
    city?: string;
    nationality?: string;
    occupation?: string;
    id_type?: string;
    id_number?: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
  }): Promise<{ user: User }> {
    const data = await request<{ user: User }>('/users/me', { method: 'PUT', body: JSON.stringify(updates) });
    if (data.user) {
      localStorage.setItem('7even_user', JSON.stringify(data.user));
      window.dispatchEvent(new Event('7even-auth'));
    }
    return data;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean }> {
    return request<{ success: boolean }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  // ─── In-App Property Owner Messaging ───────────

  async getPropertyMessages(propertyId: string): Promise<{
    conversation: any | null;
    messages: any[];
    host: { id: string | null; name: string };
    isOwner: boolean;
  }> {
    return request(`/messages/property/${encodeURIComponent(propertyId)}`);
  },

  async sendPropertyMessage(propertyId: string, content: string): Promise<{
    conversation: any;
    message: any;
  }> {
    return request(`/messages/property/${encodeURIComponent(propertyId)}`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },

  // ─── Post-Payment Apartment Representative Messenger ───

  async getMessengerConversations(): Promise<{ conversations: MessengerConversation[] }> {
    return request('/messenger/conversations');
  },

  async openBookingMessenger(bookingId: string): Promise<{
    conversation: MessengerConversation;
    messages: MessengerMessage[];
  }> {
    return request(`/messenger/bookings/${encodeURIComponent(bookingId)}`);
  },

  async getMessengerThread(conversationId: string): Promise<{
    conversation: MessengerConversation;
    messages: MessengerMessage[];
  }> {
    return request(`/messenger/conversations/${encodeURIComponent(conversationId)}/messages`);
  },

  async sendMessengerMessage(conversationId: string, content: string): Promise<{
    message: MessengerMessage;
  }> {
    return request(`/messenger/conversations/${encodeURIComponent(conversationId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },

  async markMessengerRead(conversationId: string): Promise<{ success: boolean }> {
    return request(`/messenger/conversations/${encodeURIComponent(conversationId)}/read`, {
      method: 'POST',
    });
  },

  async clearStayConversation(bookingId: string): Promise<{
    success: boolean;
    cleared: boolean;
    conversationIds?: string[];
  }> {
    return request(`/messenger/bookings/${encodeURIComponent(bookingId)}/clear`, {
      method: 'POST',
    });
  },
};

export interface MessengerMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  read?: boolean;
  created_at: string;
}

export interface MessengerConversation {
  id: string;
  booking_id: string;
  guest_id: string;
  host_id: string;
  subject: string;
  last_message_at: string;
  created_at: string;
  last_message: string | null;
  unread_count: number;
  counterpartName: string;
  counterpartRole: string;
  booking: {
    id: string;
    user_id: string;
    property_id: string;
    check_in_date: string;
    check_out_date: string;
    status: string;
    payment_status: string;
  } | null;
  property: {
    id: string;
    title: string;
    neighborhood: string;
    location: string;
    image: string;
  } | null;
  representative: {
    id: string;
    name: string;
    roleLabel: string;
    avatar: string;
  };
  guest: {
    id: string;
    name: string;
    avatar: string;
  };
}
