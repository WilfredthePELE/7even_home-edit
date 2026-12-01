/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Search, Plus, Filter, MoreVertical, Edit2, Trash2, Eye, MapPin, Home } from 'lucide-react';
import { PROPERTIES, Property } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function PropertyManagement() {
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProperties = PROPERTIES.filter(p => {
    if (filter !== 'All' && p.status !== filter) return false;
    if (searchQuery && !p.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
           <h1 className="text-3xl font-heading font-bold text-slate-900">Property Management</h1>
           <p className="text-slate-500 font-light">Listing inventory and status control center.</p>
        </div>
        <Link to="/dashboard/properties/new">
           <Button className="bg-primary text-white font-bold rounded-xl h-12 px-8 shadow-lg shadow-primary/20 hover:brightness-105 gap-2">
              <Plus size={18} /> New Property
           </Button>
        </Link>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
           <Tabs defaultValue="All" onValueChange={setFilter} className="w-full md:w-auto">
              <TabsList className="bg-slate-50 p-1 h-11 rounded-xl">
                 {['All', 'Active', 'Leased', 'Draft'].map(t => (
                    <TabsTrigger 
                       key={t} 
                       value={t}
                       className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold text-xs"
                    >
                       {t}
                    </TabsTrigger>
                 ))}
              </TabsList>
           </Tabs>
           
           <div className="relative w-full md:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <Input 
                placeholder="Search by title..." 
                className="pl-12 bg-slate-50 border-none rounded-xl h-11 text-sm focus:ring-1 focus:ring-primary" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
           </div>
        </div>

        <Table>
           <TableHeader className="bg-slate-50/50">
              <TableRow className="hover:bg-transparent border-slate-100">
                 <TableHead className="w-[450px] font-bold text-[10px] uppercase tracking-widest text-slate-400 py-6 pl-8">Listing Details</TableHead>
                 <TableHead className="font-bold text-[10px] uppercase tracking-widest text-slate-400 py-6">Type</TableHead>
                 <TableHead className="font-bold text-[10px] uppercase tracking-widest text-slate-400 py-6">Pricing</TableHead>
                 <TableHead className="font-bold text-[10px] uppercase tracking-widest text-slate-400 py-6">Status</TableHead>
                 <TableHead className="text-right font-bold text-[10px] uppercase tracking-widest text-slate-400 py-6 pr-8">Actions</TableHead>
              </TableRow>
           </TableHeader>
           <TableBody>
              {filteredProperties.map((prop) => (
                 <TableRow key={prop.id} className="hover:bg-slate-50 transition-colors border-slate-100 group">
                    <TableCell className="py-5 pl-8">
                       <div className="flex items-center gap-4">
                          <div className="w-16 h-20 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0">
                             <img src={prop.images[0]} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0">
                             <p className="font-heading font-bold text-slate-900 group-hover:text-primary transition-colors truncate">{prop.title}</p>
                             <p className="text-xs text-slate-500 font-light mt-1 flex items-center gap-1">
                                <MapPin size={10} /> {prop.neighborhood}, {prop.location}
                             </p>
                          </div>
                       </div>
                    </TableCell>
                    <TableCell>
                       <span className="text-sm font-medium text-slate-600">{prop.type}</span>
                    </TableCell>
                    <TableCell>
                       <div>
                          <p className="text-sm font-bold text-slate-900">${prop.price.toLocaleString()}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">per month</p>
                       </div>
                    </TableCell>
                    <TableCell>
                       <Badge className={cn(
                          "text-[10px] uppercase font-bold tracking-widest border-none px-3 py-1",
                          prop.status === 'Active' ? "bg-emerald-50 text-emerald-600" :
                          prop.status === 'Leased' ? "bg-slate-100 text-slate-600" :
                          "bg-amber-50 text-amber-600"
                       )}>
                          {prop.status}
                       </Badge>
                    </TableCell>
                    <TableCell className="text-right pr-8">
                       <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                             <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-slate-200 rounded-full">
                                <MoreVertical size={16} />
                             </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40 rounded-xl p-2 bg-white border-slate-100 shadow-xl mt-1">
                             <DropdownMenuItem className="gap-2 py-3 cursor-pointer rounded-lg">
                                <Eye size={14} className="text-slate-400" /> View Live
                             </DropdownMenuItem>
                             <DropdownMenuItem className="gap-2 py-3 cursor-pointer rounded-lg">
                                <Edit2 size={14} className="text-slate-400" /> Edit Listing
                             </DropdownMenuItem>
                             <DropdownMenuItem className="gap-2 py-3 cursor-pointer rounded-lg text-red-600 focus:text-red-600 focus:bg-red-50">
                                <Trash2 size={14} /> Remove
                             </DropdownMenuItem>
                          </DropdownMenuContent>
                       </DropdownMenu>
                    </TableCell>
                 </TableRow>
              ))}
           </TableBody>
        </Table>

        {filteredProperties.length === 0 && (
           <div className="py-32 text-center">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-dashed border-slate-200">
                 <Home size={24} className="text-slate-300" />
              </div>
              <h3 className="text-xl font-heading font-bold text-slate-900 mb-2">No properties found</h3>
              <p className="text-slate-500 font-light">Try adjusting your search or filters.</p>
           </div>
        )}
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
