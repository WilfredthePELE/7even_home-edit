/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ChevronRight, ChevronLeft, Check, Upload, MapPin, Building, DollarSign, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { motion, AnimatePresence } from 'motion/react';

const STEPS = [
  { id: 1, title: 'Identity', description: 'Basic property info', icon: Building },
  { id: 2, title: 'Details', description: 'Specs & Amenities', icon: HomeIcon },
  { id: 3, title: 'Pricing', description: 'Lease & Costs', icon: DollarSign },
  { id: 4, title: 'Media', description: 'Visual showcase', icon: Upload },
  { id: 5, title: 'Finalize', description: 'Review & Publish', icon: Check },
];

function HomeIcon(props: any) { return <Building {...props} />; } // Local helper for Step icon

export default function NewProperty() {
  const [currentStep, setCurrentStep] = useState(1);
  const progress = (currentStep / STEPS.length) * 100;

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-20">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
           <h1 className="text-3xl font-heading font-bold text-slate-900">List New Property</h1>
           <p className="text-slate-500 font-light">Follow our curation standards for high-end listings.</p>
        </div>
        <div className="text-right">
           <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Step {currentStep} of 5</span>
           <div className="w-40 mt-2">
              <Progress value={progress} className="h-1 bg-slate-200" />
           </div>
        </div>
      </div>

      {/* Wizard Content */}
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-xl overflow-hidden min-h-[600px] flex flex-col">
         <div className="bg-slate-50 border-b border-slate-100 px-10 py-6 flex justify-between items-center overflow-x-auto no-scrollbar gap-12">
            {STEPS.map((step) => {
               const isActive = step.id === currentStep;
               const isCompleted = step.id < currentStep;
               return (
                  <div key={step.id} className="flex items-center gap-4 shrink-0">
                     <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500",
                        isActive ? "bg-primary text-slate-900 shadow-lg shadow-primary/20 scale-110" :
                        isCompleted ? "bg-emerald-500 text-white" :
                        "bg-slate-200 text-slate-400"
                     )}>
                        {isCompleted ? <Check size={18} /> : <step.icon size={18} />}
                     </div>
                     <div className="hidden sm:block">
                        <p className={cn("text-xs font-bold uppercase tracking-widest", isActive ? "text-slate-900" : "text-slate-400")}>{step.title}</p>
                        <p className="text-[10px] text-slate-400 line-clamp-1">{step.description}</p>
                     </div>
                  </div>
               );
            })}
         </div>

         <div className="flex-1 p-10 md:p-16">
            <AnimatePresence mode="wait">
               <motion.div
                 key={currentStep}
                 initial={{ opacity: 0, x: 20 }}
                 animate={{ opacity: 1, x: 0 }}
                 exit={{ opacity: 0, x: -20 }}
                 transition={{ duration: 0.3 }}
                 className="space-y-8"
               >
                  {currentStep === 1 && (
                     <div className="space-y-8 max-w-2xl">
                        <div className="space-y-6">
                           <h3 className="text-2xl font-heading font-bold text-slate-900">Property Identity</h3>
                           <p className="text-slate-500 font-light text-sm">Tell us about the property's character and location.</p>
                        </div>
                        <div className="grid gap-6">
                           <div className="space-y-2">
                              <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Property Title</label>
                              <Input placeholder="e.g., The Skyline Penthouse" className="h-12 border-slate-200 focus:ring-primary rounded-xl" />
                           </div>
                           <div className="grid grid-cols-2 gap-6">
                              <div className="space-y-2">
                                 <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Property Type</label>
                                 <Select>
                                    <SelectTrigger className="h-12 rounded-xl border-slate-200">
                                       <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                       <SelectItem value="apartment">Apartment</SelectItem>
                                       <SelectItem value="villa">Villa</SelectItem>
                                       <SelectItem value="house">House</SelectItem>
                                    </SelectContent>
                                 </Select>
                              </div>
                              <div className="space-y-2">
                                 <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Neighborhood</label>
                                 <Input placeholder="e.g., Chelsea" className="h-12 border-slate-200 focus:ring-primary rounded-xl" />
                              </div>
                           </div>
                           <div className="space-y-2">
                              <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Detailed Address</label>
                              <div className="relative">
                                 <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                                 <Input placeholder="Search address..." className="pl-12 h-12 border-slate-200 focus:ring-primary rounded-xl" />
                              </div>
                           </div>
                        </div>
                     </div>
                  )}

                  {currentStep === 2 && (
                     <div className="space-y-8">
                        <div className="space-y-6">
                           <h3 className="text-2xl font-heading font-bold text-slate-900">Architectural Details</h3>
                           <p className="text-slate-500 font-light text-sm">Specify the size and features that make your property unique.</p>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                           {[
                              { label: 'Bedrooms', icon: 'Bed' },
                              { label: 'Bathrooms', icon: 'Bath' },
                              { label: 'Sq. Footage', icon: 'Maximize' },
                              { label: 'Year Built', icon: 'Calendar' }
                           ].map((item) => (
                              <div key={item.label} className="space-y-2">
                                 <label className="text-xs font-bold uppercase tracking-widest text-slate-500">{item.label}</label>
                                 <Input type="number" placeholder="0" className="h-12 border-slate-200 focus:ring-primary rounded-xl" />
                              </div>
                           ))}
                        </div>
                        <div className="space-y-4">
                           <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Amenities Showcase</label>
                           <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                              {['Private Pool', 'Wine Cellar', 'Smart Home', 'Terrace', 'Guest Support', 'Home Theater', 'Direct Elevator', 'Library'].map((amenity) => (
                                 <div key={amenity} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-primary/30 cursor-pointer transition-all">
                                    <div className="w-4 h-4 rounded border border-slate-300" />
                                    <span className="text-sm font-medium text-slate-600">{amenity}</span>
                                 </div>
                              ))}
                           </div>
                        </div>
                     </div>
                  )}

                  {currentStep === 3 && (
                     <div className="space-y-8 max-w-2xl">
                        <div className="space-y-6">
                           <h3 className="text-2xl font-heading font-bold text-slate-900">Financial Structure</h3>
                           <p className="text-slate-500 font-light text-sm">Set your lease terms and pricing expectations.</p>
                        </div>
                        <div className="grid gap-8">
                           <div className="p-8 bg-slate-950 rounded-2xl text-white relative overflow-hidden">
                              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                              <div className="flex flex-col md:flex-row justify-between items-center gap-8">
                                 <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Monthly Rent (USD)</label>
                                    <div className="relative">
                                       <span className="absolute left-0 top-1/2 -translate-y-1/2 text-5xl font-heading font-bold text-primary">$</span>
                                       <input 
                                          type="number" 
                                          placeholder="0.00" 
                                          className="bg-transparent border-none focus:ring-0 text-5xl font-heading font-bold text-white w-full pl-12 placeholder:text-slate-800" 
                                       />
                                    </div>
                                 </div>
                                 <div className="w-full md:w-px h-px md:h-20 bg-slate-800" />
                                 <div className="space-y-2 w-full md:w-auto">
                                    <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Security Deposit</label>
                                    <div className="relative">
                                       <span className="absolute left-0 top-1/2 -translate-y-1/2 text-2xl font-heading font-bold text-slate-400">$</span>
                                       <input 
                                         type="number" 
                                         placeholder="0.00" 
                                         className="bg-transparent border-none focus:ring-0 text-2xl font-heading font-bold text-white w-full pl-8 placeholder:text-slate-800" 
                                       />
                                    </div>
                                 </div>
                              </div>
                           </div>
                           
                           <div className="grid grid-cols-2 gap-6">
                              <div className="space-y-2">
                                 <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Min. Lease (Months)</label>
                                 <Select defaultValue="12">
                                    <SelectTrigger className="h-12 rounded-xl border-slate-200">
                                       <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                       <SelectItem value="6">6 Months</SelectItem>
                                       <SelectItem value="12">12 Months</SelectItem>
                                       <SelectItem value="24">24 Months</SelectItem>
                                    </SelectContent>
                                 </Select>
                              </div>
                              <div className="space-y-2">
                                 <label className="text-xs font-bold uppercase tracking-widest text-slate-500">Move-in Availability</label>
                                 <Input type="date" className="h-12 border-slate-200 rounded-xl" />
                              </div>
                           </div>
                        </div>
                     </div>
                  )}

                  {currentStep === 4 && (
                     <div className="space-y-8">
                        <div className="space-y-6">
                           <h3 className="text-2xl font-heading font-bold text-slate-900">Visual Curation</h3>
                           <p className="text-slate-500 font-light text-sm">Professional imagery is required for Luxe Estate listings. Minimum 5 photos.</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                           <div className="aspect-[4/5] bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-4 group hover:bg-slate-100 hover:border-primary/50 transition-all cursor-pointer">
                              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-slate-400 group-hover:text-primary shadow-sm transition-colors">
                                 <Upload size={24} />
                              </div>
                              <div className="text-center">
                                 <p className="text-sm font-bold text-slate-900 group-hover:text-primary transition-colors">Hero Image</p>
                                 <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mt-1">Recommended 4000x5000px</p>
                              </div>
                           </div>
                           
                           {/* Multi-upload slots */}
                           {[1, 2, 3, 4].map((i) => (
                              <div key={i} className="aspect-[4/5] bg-slate-50 border border-slate-100 rounded-2xl flex flex-col items-center justify-center gap-2 opacity-60">
                                 <Upload size={18} className="text-slate-300" />
                                 <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Optional Slot</span>
                              </div>
                           ))}
                        </div>
                     </div>
                  )}

                  {currentStep === 5 && (
                     <div className="space-y-12 text-center py-10">
                        <motion.div 
                          initial={{ scale: 0.5, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="w-24 h-24 bg-primary/20 rounded-full flex items-center justify-center text-primary mx-auto"
                        >
                           <Check size={48} strokeWidth={3} />
                        </motion.div>
                        <div className="space-y-4">
                           <h3 className="text-3xl font-heading font-bold text-slate-900">Portfolio Ready</h3>
                           <p className="text-slate-500 font-light max-w-md mx-auto leading-relaxed">
                              Your listing has been formatted to our Luxury Standards. Once published, it will be visible to our curated pool of high-net-worth tenants.
                           </p>
                        </div>
                        <div className="bg-slate-50 p-8 rounded-2xl inline-block text-left border border-slate-100">
                           <div className="flex items-center gap-6 mb-6">
                              <div className="w-20 h-24 bg-slate-200 rounded-lg" />
                              <div>
                                 <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em] mb-1">Preview</p>
                                 <h4 className="font-heading font-bold text-xl">The Skyline Penthouse</h4>
                                 <p className="text-xs text-slate-500">Chelsea, Metropolis NY</p>
                              </div>
                           </div>
                           <div className="flex gap-4">
                              <span className="text-xs font-bold px-3 py-1 bg-white rounded-full border border-slate-200">₦145,000/day</span>
                              <span className="text-xs font-bold px-3 py-1 bg-white rounded-full border border-slate-200">3 Beds</span>
                              <span className="text-xs font-bold px-3 py-1 bg-white rounded-full border border-slate-200">Triplex</span>
                           </div>
                        </div>
                     </div>
                  )}
               </motion.div>
            </AnimatePresence>
         </div>

         {/* Actions */}
         <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-between items-center px-10 md:px-16">
            <Button 
               variant="ghost" 
               onClick={prevStep} 
               disabled={currentStep === 1}
               className="gap-2 font-bold text-slate-500 hover:text-slate-900"
            >
               <ChevronLeft size={18} /> Previous Step
            </Button>
            
            {currentStep === STEPS.length ? (
               <Button className="bg-slate-950 text-white font-bold h-12 px-12 rounded-xl transition-all hover:bg-slate-800 shadow-xl shadow-slate-900/10">
                  Publish Marketplace Listing
               </Button>
            ) : (
               <Button 
                 onClick={nextStep} 
                 className="bg-primary text-slate-900 font-bold h-12 px-12 rounded-xl gap-2 transition-all hover:brightness-105 shadow-xl shadow-primary/20"
               >
                  Save & Continue <ChevronRight size={18} />
               </Button>
            )}
         </div>
      </div>
    </div>
  );
}
