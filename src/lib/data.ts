/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PropertyType = 'Apartment' | 'Villa' | 'House';
export type PropertyStatus = 'Active' | 'Leased' | 'Draft';

export interface PropertyHighlight {
  icon?: string;
  title: string;
  desc: string;
}

export interface Property {
  highlights?: PropertyHighlight[];
  lat?: number;
  lng?: number;
  id: string;
  title: string;
  location: string;
  neighborhood: string;
  price: number;
  type: PropertyType;
  status: PropertyStatus;
  beds: number;
  baths: number;
  sqft: number;
  yearBuilt: number;
  rating: number;
  reviews: number;
  images: string[];
  host: {
    name: string;
    avatar: string;
    isSuperhost: boolean;
    duration: string;
  };
  amenities: string[];
  description: string;
  availableDate: string;
  coordinates: {
    lat: number;
    lng: number;
  };
}

export const CATEGORIES: PropertyType[] = ['Apartment', 'Villa', 'House'];

export const PROPERTIES: Property[] = [
  {
    id: '1',
    title: 'The Platinum Penthouse',
    location: 'Port Harcourt, NG',
    neighborhood: 'Old GRA',
    price: 8500000,
    type: 'Apartment',
    status: 'Active',
    beds: 3,
    baths: 3.5,
    sqft: 3200,
    yearBuilt: 2023,
    rating: 4.98,
    reviews: 42,
    images: [
      '/images/ph-penthouse-living.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
      '/images/ph-courtyard-terrace.jpg',
    ],
    host: {
      name: 'Elena Vance',
      avatar: '',
      isSuperhost: true,
      duration: '4 years',
    },
    amenities: ['Private Elevator', 'Wifi', 'AC', '24/7 Concierge', 'Security', 'Parking'],
    description:
      'A bespoke architectural masterpiece within the heart of Old GRA. This penthouse offers sunlit living spaces, a travertine kitchen island, and sweeping balcony views of the city canopy.',
    availableDate: '2026-06-01',
    coordinates: { lat: 4.8156, lng: 7.0123 },
  },
  {
    id: '2',
    title: 'Riviera Lagoon Manor',
    location: 'Port Harcourt, NG',
    neighborhood: 'Peter Odili',
    price: 15000000,
    type: 'Villa',
    status: 'Active',
    beds: 6,
    baths: 8,
    sqft: 8500,
    yearBuilt: 2021,
    rating: 5.0,
    reviews: 12,
    images: [
      '/images/ph-waterfront-villa.jpg',
      '/images/ph-courtyard-terrace.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ],
    host: {
      name: 'Jameson Locke',
      avatar: '',
      isSuperhost: true,
      duration: '8 years',
    },
    amenities: ['Pool', 'Wifi', 'Generator', 'Gym', 'Parking', 'Security'],
    description:
      'Commanding a premier position along the exclusive waterfront corridor of Peter Odili Road, this manor blends serene indoor-outdoor living with generous entertaining terraces.',
    availableDate: 'Available Now',
    coordinates: { lat: 4.8256, lng: 7.0423 },
  },
  {
    id: '3',
    title: 'The Trans-Amadi Royal Assets',
    location: 'Port Harcourt, NG',
    neighborhood: 'Trans Amadi',
    price: 12000000,
    type: 'House',
    status: 'Leased',
    beds: 5,
    baths: 4.5,
    sqft: 5200,
    yearBuilt: 2015,
    rating: 4.85,
    reviews: 28,
    images: [
      '/images/ph-duplex-exterior.jpg',
      '/images/ph-penthouse-living.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ],
    host: {
      name: 'Sarah Whitaker',
      avatar: '',
      isSuperhost: false,
      duration: '2 years',
    },
    amenities: ['Security', 'Parking', 'Generator', 'Wifi', 'AC'],
    description:
      'A distinguished estate situated within a tranquil residential pocket of Trans Amadi, pairing warm timber interiors with gated compound security.',
    availableDate: '2026-09-15',
    coordinates: { lat: 4.8106, lng: 7.0523 },
  },
  {
    id: '4',
    title: 'Gravity Heights Executive Suites',
    location: 'Port Harcourt, NG',
    neighborhood: 'GRA Phase 2',
    price: 4500000,
    type: 'Apartment',
    status: 'Active',
    beds: 2,
    baths: 2,
    sqft: 1800,
    yearBuilt: 2022,
    rating: 4.9,
    reviews: 15,
    images: [
      '/images/ph-executive-apartment.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
      '/images/ph-modern-loft.jpg',
    ],
    host: {
      name: 'Michael Chen',
      avatar: '',
      isSuperhost: true,
      duration: '5 years',
    },
    amenities: ['Gym', 'Parking', 'Wifi', 'AC', 'Security'],
    description:
      'Modern, minimalist living at its finest. Executive suites designed for professionals who value efficiency, crisp architectural finishes, and quiet access in GRA Phase 2.',
    availableDate: 'Available Now',
    coordinates: { lat: 4.8056, lng: 7.0223 },
  },
  {
    id: '5',
    title: 'The Orchard Heritage Villa',
    location: 'Port Harcourt, NG',
    neighborhood: 'Woji',
    price: 9000000,
    type: 'Villa',
    status: 'Active',
    beds: 5,
    baths: 6,
    sqft: 6000,
    yearBuilt: 2018,
    rating: 4.7,
    reviews: 10,
    images: [
      '/images/ph-courtyard-terrace.jpg',
      '/images/ph-waterfront-villa.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ],
    host: {
      name: 'Jessica Alade',
      avatar: '',
      isSuperhost: false,
      duration: '3 years',
    },
    amenities: ['Pool', 'Generator', 'Wifi', 'Parking', 'Security'],
    description:
      'A lush retreat in Woji offering private courtyard lounging, landscaped gardens, and spacious family reception rooms.',
    availableDate: '2026-07-01',
    coordinates: { lat: 4.8356, lng: 7.0623 },
  },
  {
    id: '6',
    title: 'D-Line Metropolitan Lofts',
    location: 'Port Harcourt, NG',
    neighborhood: 'D-Line',
    price: 2500000,
    type: 'Apartment',
    status: 'Active',
    beds: 1,
    baths: 1.5,
    sqft: 950,
    yearBuilt: 2024,
    rating: 4.95,
    reviews: 5,
    images: [
      '/images/ph-modern-loft.jpg',
      '/images/ph-executive-apartment.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ],
    host: {
      name: 'Marcus Graham',
      avatar: '',
      isSuperhost: true,
      duration: '1 year',
    },
    amenities: ['Wifi', 'AC', 'Security', 'Parking'],
    description:
      'Sun-filled urban lofts in D-Line crafted for remote founders and visiting executives seeking clean proportions and fiber connectivity.',
    availableDate: 'Available Now',
    coordinates: { lat: 4.7956, lng: 7.0123 },
  },
  {
    id: '7',
    title: 'Ada George Sanctuary House',
    location: 'Port Harcourt, NG',
    neighborhood: 'Ada George',
    price: 5500000,
    type: 'House',
    status: 'Active',
    beds: 4,
    baths: 4,
    sqft: 3800,
    yearBuilt: 2019,
    rating: 4.8,
    reviews: 18,
    images: [
      '/images/ph-duplex-exterior.jpg',
      '/images/ph-courtyard-terrace.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ],
    host: {
      name: 'Angela Briggs',
      avatar: '',
      isSuperhost: false,
      duration: '6 years',
    },
    amenities: ['Parking', 'Security', 'Generator', 'AC'],
    description:
      'A family-centric duplex located in a serene Ada George cul-de-sac, featuring generous bedrooms and bright open dining.',
    availableDate: 'Available Now',
    coordinates: { lat: 4.8456, lng: 6.9823 },
  },
  {
    id: '8',
    title: 'Rainbow Town Vista Apartment',
    location: 'Port Harcourt, NG',
    neighborhood: 'Rainbow Town',
    price: 3800000,
    type: 'Apartment',
    status: 'Active',
    beds: 3,
    baths: 3,
    sqft: 2200,
    yearBuilt: 2020,
    rating: 4.65,
    reviews: 35,
    images: [
      '/images/ph-penthouse-living.jpg',
      '/images/ph-modern-loft.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ],
    host: {
      name: 'Victor Kene',
      avatar: '',
      isSuperhost: false,
      duration: '4 years',
    },
    amenities: ['Wifi', 'AC', 'Security', 'Parking'],
    description:
      'Strategic living in Rainbow Town with fast access to business hubs and landscaped residential grounds.',
    availableDate: 'Available Now',
    coordinates: { lat: 4.8356, lng: 7.0523 },
  },
  {
    id: '9',
    title: 'Eliozu Modern Residence',
    location: 'Port Harcourt, NG',
    neighborhood: 'Eliozu',
    price: 4200000,
    type: 'House',
    status: 'Active',
    beds: 4,
    baths: 4,
    sqft: 3400,
    yearBuilt: 2022,
    rating: 4.88,
    reviews: 12,
    images: [
      '/images/hero-bg.jpg',
      '/images/ph-duplex-exterior.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ],
    host: {
      name: 'Patience Amadi',
      avatar: '',
      isSuperhost: true,
      duration: '7 years',
    },
    amenities: ['Pool', 'Parking', 'Security', 'Wifi', 'AC'],
    description:
      'A crisp modern residence in Eliozu finished to high architectural standards with warm timber cabinetry and sunlit balconies.',
    availableDate: 'Available Now',
    coordinates: { lat: 4.8606, lng: 7.0223 },
  },
  {
    id: '10',
    title: 'Abuloma Waterfront Villa',
    location: 'Port Harcourt, NG',
    neighborhood: 'Abuloma',
    price: 6800000,
    type: 'Villa',
    status: 'Active',
    beds: 5,
    baths: 5,
    sqft: 4500,
    yearBuilt: 2021,
    rating: 4.6,
    reviews: 7,
    images: [
      '/images/ph-waterfront-villa.jpg',
      '/images/ph-courtyard-terrace.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ],
    host: {
      name: 'Tariq Jack',
      avatar: '',
      isSuperhost: false,
      duration: '2 years',
    },
    amenities: ['Wifi', 'Security', 'Generator', 'Parking'],
    description:
      'Experience waterfront living in Abuloma with cool river breezes, wide terraces, and serene coastal vistas.',
    availableDate: 'Available Now',
    coordinates: { lat: 4.7856, lng: 7.0523 },
  },
];

export const STATS = [
  { label: 'Real Estate Assets', value: '240+', icon: 'building' },
  { label: 'Strategic Locations', value: '50+', icon: 'map' },
  { label: 'Portfolio Occupancy', value: '98%', icon: 'users' },
  { label: 'Yield Assessment', value: '4.9', icon: 'star' },
];
