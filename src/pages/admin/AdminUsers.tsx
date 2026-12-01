/**
 * Admin Users — table with search, role management
 */
import { useState, useEffect } from 'react';
import { Search, Loader2, Users, Shield, User, UserCog, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { api } from '@/services/api';
import { cn } from '@/lib/utils';

export default function AdminUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => { loadUsers(); }, [roleFilter]);

  const loadUsers = async () => {
    try {
      const params: any = {};
      if (roleFilter !== 'all') params.role = roleFilter;
      const data = await api.getAdminUsers(params);
      setUsers(data.users);
    } catch (err) {
      console.error('Failed to load users', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleToggle = async (userId: string, currentRole: string) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    setUpdating(userId);
    try {
      await api.updateUserRole(userId, newRole);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (err: any) {
      alert('Role update failed: ' + err.message);
    } finally {
      setUpdating(null);
    }
  };

  const filtered = users.filter(u => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (u.full_name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q);
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-slate-900">Users</h1>
          <p className="text-slate-500 text-sm mt-1">{users.length} registered users</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search users by name or email..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2.5 w-full rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
          <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary">
            <option value="all">All Roles</option>
            <option value="admin">Admins</option>
            <option value="user">Regular Users</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Users size={48} className="text-gray-300 mb-4" />
            <p className="text-lg font-semibold text-gray-500">No users found</p>
            <p className="text-sm text-gray-400">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">User</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Email</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Role</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Bookings</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Joined</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(user => (
                  <tr key={user.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className={cn("text-xs font-bold",
                            user.role === 'admin' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-600')}>
                            {(user.full_name || user.email || 'U').charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <p className="font-semibold text-sm text-slate-900">
                          {user.full_name || 'Unnamed User'}
                        </p>
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-gray-600">{user.email}</p>
                      {user.phone && <p className="text-xs text-gray-400">{user.phone}</p>}
                    </td>
                    <td className="p-4">
                      <Badge className={cn("text-xs font-medium gap-1",
                        user.role === 'admin'
                          ? 'bg-primary/10 text-primary'
                          : 'bg-gray-100 text-gray-600')}>
                        {user.role === 'admin' ? <Shield size={12} /> : <User size={12} />}
                        {user.role}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <p className="font-semibold text-sm">{user.booking_count || 0}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-gray-500">
                        {new Date(user.created_at).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => handleRoleToggle(user.id, user.role)}
                        disabled={updating === user.id}
                        className={cn("px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1",
                          user.role === 'admin'
                            ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                            : 'bg-blue-50 text-blue-700 hover:bg-blue-100')}
                      >
                        <UserCog size={12} />
                        {updating === user.id ? '...' : user.role === 'admin' ? 'Demote' : 'Promote'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
