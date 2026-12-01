/** @license Apache-2.0 */
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function BackButton({ className, label = 'Back' }: { className?: string; label?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
      className={cn(
        "inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-gray-500 hover:text-orange-500 transition-colors px-2 py-1.5 rounded-lg hover:bg-orange-50 cursor-pointer",
        className
      )}
    >
      <ArrowLeft size={14} /> {label}
    </button>
  );
}
