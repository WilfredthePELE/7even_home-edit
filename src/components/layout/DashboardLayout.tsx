/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Outlet } from 'react-router-dom';
import DashboardSidebar from '@/components/layout/DashboardSidebar';
import { Menu } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

export default function DashboardLayout() {
  return (
    <div className="min-h-screen bg-[#F1F1EF]">
      <DashboardSidebar />
      
      {/* Mobile Nav */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-slate-950 flex items-center justify-between px-4 z-40">
         <span className="text-white font-heading font-bold">LUXE ESTATE</span>
         <Sheet>
            <SheetTrigger className="text-white p-0">
                  <Menu size={24} />
            </SheetTrigger>
            <SheetContent side="left" className="p-0 border-none bg-slate-950 w-[280px]">
               <DashboardSidebar />
            </SheetContent>
         </Sheet>
      </div>

      <main className="lg:ml-[280px] min-h-screen p-6 lg:p-12 pt-24 lg:pt-12">
        <div className="max-w-7xl mx-auto">
           <Outlet />
        </div>
      </main>
    </div>
  );
}
