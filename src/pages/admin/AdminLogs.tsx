/**
 * Admin Activity Log — audit trail
 */
import { useState, useEffect } from 'react';
import { Loader2, ClipboardList, Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { api } from '@/services/api';
import { cn } from '@/lib/utils';

const ACTION_COLORS: Record<string, string> = {
  create_property: 'bg-emerald-100 text-emerald-700',
  update_property: 'bg-blue-100 text-blue-700',
  delete_property: 'bg-red-100 text-red-700',
  change_property_status: 'bg-amber-100 text-amber-700',
  update_booking: 'bg-violet-100 text-violet-700',
  delete_booking: 'bg-red-100 text-red-700',
  change_user_role: 'bg-purple-100 text-purple-700',
  update_user: 'bg-cyan-100 text-cyan-700',
};

export default function AdminLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAdminLogs(100).then(d => { setLogs(d.logs); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-slate-900">Activity Log</h1>
        <p className="text-slate-500 text-sm mt-1">Audit trail of all admin actions</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <ClipboardList size={48} className="text-gray-300 mb-4" />
            <p className="text-lg font-semibold text-gray-500">No activity yet</p>
            <p className="text-sm text-gray-400">Admin actions will appear here</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Action</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Admin</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Target</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Details</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {logs.map((log: any) => (
                  <tr key={log.id} className="hover:bg-gray-50/50">
                    <td className="p-4">
                      <Badge className={cn("text-xs font-medium", ACTION_COLORS[log.action] || 'bg-gray-100 text-gray-600')}>
                        {log.action.replace(/_/g, ' ')}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <p className="font-semibold text-sm">{log.admin_name}</p>
                      <p className="text-xs text-gray-500">{log.admin_email}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-gray-600">
                        {log.target_type}: <span className="font-mono text-xs">{log.target_id?.slice(0, 8)}</span>
                      </p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-gray-600">{log.details || '-'}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-gray-500">{new Date(log.created_at).toLocaleString()}</p>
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
