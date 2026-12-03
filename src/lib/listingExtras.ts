import { Property } from '@/lib/data';

export interface GuestReview {
  id: string;
  author: string;
  tenure: string;
  rating: number;
  dateLabel: string;
  stayLength?: string;
  comment: string;
  expandable?: boolean;
}

export interface RatingDistributionItem {
  stars: number;
  percent: number;
}

export interface RatingCategoryItem {
  key: 'cleanliness' | 'accuracy' | 'checkin' | 'communication' | 'location' | 'value';
  label: string;
  score: number;
  ariaLabel: string;
}

export interface LocationAttraction {
  name: string;
  distance: string;
  summary: string;
  bullets?: string[];
}

export interface LocationGuide {
  regionTitle: string;
  introTitle: string;
  introText: string;
  centralTitle: string;
  centralText: string;
  attractions: LocationAttraction[];
  marketsBullets: string[];
  gettingAroundBullets: string[];
  whyLoveList: string[];
  thingsToDoTips: Record<'cafe' | 'transit' | 'dining', { title: string; detail: string }>;
}

export const RATING_DISTRIBUTION: RatingDistributionItem[] = [
  { stars: 5, percent: 100 },
  { stars: 4, percent: 0 },
  { stars: 3, percent: 0 },
  { stars: 2, percent: 0 },
  { stars: 1, percent: 0 },
];

export const REVIEW_CATEGORIES: RatingCategoryItem[] = [
  { key: 'cleanliness', label: 'Cleanliness', score: 5.0, ariaLabel: 'Rated 5.0 out of 5 stars for cleanliness' },
  { key: 'accuracy', label: 'Accuracy', score: 5.0, ariaLabel: 'Rated 5.0 out of 5 stars for accuracy' },
  { key: 'checkin', label: 'Check-in', score: 5.0, ariaLabel: 'Rated 5.0 out of 5 stars for check-in' },
  { key: 'communication', label: 'Communication', score: 5.0, ariaLabel: 'Rated 5.0 out of 5 stars for communication' },
  { key: 'location', label: 'Location', score: 5.0, ariaLabel: 'Rated 5.0 out of 5 stars for location' },
  { key: 'value', label: 'Value', score: 5.0, ariaLabel: 'Rated 5.0 out of 5 stars for value' },
];

export function getHostFirstName(property: Property): string {
  const raw = (property.host?.name || '').trim();
  if (!raw || raw.toLowerCase() === '7even host') return 'Daniel';
  return raw.split(/\s+/)[0] || 'Daniel';
}

export function getHostDisplayName(property: Property): string {
  const raw = (property.host?.name || '').trim();
  if (!raw || raw.toLowerCase() === '7even host') return 'Daniel';
  return raw;
}

export function getApartmentReviews(property: Property): GuestReview[] {
  const hostFirst = getHostFirstName(property);
  const unitWord = property.type === 'Villa' ? 'villa' : property.type === 'House' ? 'residence' : 'apartment';
  return [
    {
      id: `${property.id}-rev-1`,
      author: 'Andrew',
      tenure: '5 years on 7even Homes',
      rating: 5,
      dateLabel: '3 weeks ago',
      stayLength: 'Stayed a few nights',
      comment: 'Great host, I’d recommend his place.',
    },
    {
      id: `${property.id}-rev-2`,
      author: 'Kenneth',
      tenure: '12 years on 7even Homes',
      rating: 5,
      dateLabel: 'October 2026',
      stayLength: 'Stayed a few nights',
      comment: `I loved my stay at the ${unitWord} and had all I needed to make my stay comfortable. Response to phone call and messages was instant. Will definitely stay at the ${unitWord} when next I visit`,
      expandable: true,
    },
    {
      id: `${property.id}-rev-3`,
      author: 'Brandon',
      tenure: '1 month on 7even Homes',
      rating: 5,
      dateLabel: 'October 2026',
      stayLength: 'Stayed a few nights',
      comment: 'Great place! Great host and management. I enjoyed my stay!',
    },
    {
      id: `${property.id}-rev-4`,
      author: 'Ashraf',
      tenure: '2 years on 7even Homes',
      rating: 5,
      dateLabel: 'April 2026',
      comment: `${hostFirst}’s place was fantastic. The property is in a great central location, which means we were never too far away from the city’s attractions. We enjoyed our stay here and will surely be back.`,
      expandable: true,
    },
  ];
}

export function getLocationGuide(property: Property): LocationGuide {
  const area = (property.neighborhood || '').trim();
  const city = (property.location || 'Port Harcourt, NG').trim();
  const isAbuja = `${area} ${city}`.toLowerCase().includes('abuja') || `${area} ${city}`.toLowerCase().includes('garki');

  if (isAbuja) {
    return {
      regionTitle: 'Abuja, Federal Capital Territory, Nigeria',
      introTitle: 'Location Guide & Nearby Tourist Attractions',
      introText:
        'This stylish 24/7 solar-powered suite in Garki, Abuja is perfectly located for guests who want comfort, convenience, and easy access to Abuja’s top attractions. Whether you’re visiting for tourism, business, or relaxation, this central location puts you close to everything that matters.',
      centralTitle: 'Central & Accessible Location',
      centralText:
        'The apartment is situated in CBN Estate, Garki, one of Abuja’s most secure and well-connected neighbourhoods. From here, guests enjoy short drive times to major landmarks, parks, markets, and entertainment hubs, making it ideal for both short and long stays.',
      attractions: [
        {
          name: 'Millennium Park',
          distance: 'Approx. 10–15 mins',
          summary: 'Abuja’s largest and most popular park. Perfect for:',
          bullets: ['Morning walks & jogging', 'Picnics and relaxation', 'Photography and sightseeing'],
        },
        {
          name: 'Abuja National Mosque',
          distance: 'Approx. 10 mins',
          summary: 'One of Abuja’s most iconic landmarks, open to visitors and tourists. A must-see for first-time visitors to the city.',
        },
        {
          name: 'Aso Rock & Presidential Zone',
          distance: 'Approx. 15 mins',
          summary: 'Experience Abuja’s most famous natural landmark and surrounding government district — great for photos and city exploration.',
        },
        {
          name: 'Arts & Crafts Village',
          distance: 'Approx. 15–20 mins',
          summary: 'Ideal for guests interested in:',
          bullets: ['Local Nigerian art & souvenirs', 'Cultural shopping', 'Handmade crafts and gifts'],
        },
        {
          name: 'Jabi Lake & Jabi Park',
          distance: 'Approx. 20 mins',
          summary: 'A popular leisure destination offering:',
          bullets: ['Lake views & kayaking', 'Restaurants & nightlife', 'Relaxed outdoor atmosphere'],
        },
        {
          name: 'National Children’s Park & Zoo',
          distance: 'Approx. 15 mins',
          summary: 'Great for families and animal lovers, combining a zoo with green recreational spaces.',
        },
      ],
      marketsBullets: [
        'Garki International Market – Experience local shopping, food, and culture just minutes away',
        'Easy access to restaurants, lounges, supermarkets, and cafés',
        'Close to Wuse, Central Business District, and major commercial areas',
      ],
      gettingAroundBullets: [
        'Easily accessible by Uber, Bolt, and taxis',
        'Smooth road connections to Wuse, Maitama, Asokoro, and Central Abuja',
        'Free parking available on the premises',
      ],
      whyLoveList: [
        'Central Abuja location',
        'Close to top tourist attractions',
        'Secure and quiet estate',
        'Ideal for tourists, business travellers & couples',
        'Easy access to parks, landmarks & entertainment',
      ],
      thingsToDoTips: {
        cafe: {
          title: 'Local cafés near Garki & Wuse II',
          detail: 'Artisan espresso bars, fresh pastries, and quiet co-working cafés are 8–12 minutes away in Wuse II and Central Business District.',
        },
        transit: {
          title: 'Getting around Abuja',
          detail: 'Uber, Bolt, and private car hires arrive at the estate gate in 3–5 minutes, with direct expressway access to Maitama, Asokoro, and Nnamdi Azikiwe Airport.',
        },
        dining: {
          title: 'Dining & waterfront lounges',
          detail: 'Enjoy Nigerian grill spots, Lebanese cuisine, and Jabi Lake waterfront restaurants within a 10–20 minute drive.',
        },
      },
    };
  }

  const labelArea = area || 'Old GRA';
  return {
    regionTitle: `${labelArea}, Port Harcourt, Rivers State, Nigeria`,
    introTitle: 'Location Guide & Nearby Tourist Attractions',
    introText: `This stylish 24/7 power-backed ${property.type.toLowerCase()} in ${labelArea}, Port Harcourt is perfectly located for guests who want comfort, convenience, and easy access to the Garden City’s top attractions. Whether you’re visiting for tourism, business, or relaxation, this central location puts you close to everything that matters.`,
    centralTitle: 'Central & Accessible Location',
    centralText: `The residence is situated in ${labelArea}, one of Port Harcourt’s most secure and well-connected neighbourhoods. From here, guests enjoy short drive times to major landmarks, parks, markets, and entertainment hubs, making it ideal for both short and long stays.`,
    attractions: [
      {
        name: 'Port Harcourt Pleasure Park',
        distance: 'Approx. 10–15 mins',
        summary: 'Port Harcourt’s premier outdoor leisure park. Perfect for:',
        bullets: ['Morning walks & jogging', 'Picnics, paddle boats & relaxation', 'Photography and sightseeing'],
      },
      {
        name: 'Isaac Boro Park',
        distance: 'Approx. 10 mins',
        summary: 'A historic central landmark and green space along Aba Road — great for tranquil afternoon strolls in the heart of the city.',
      },
      {
        name: 'Port Harcourt Golf & Polo Club',
        distance: 'Approx. 10–15 mins',
        summary: 'Experience one of the Garden City’s most established social and sporting grounds in the leafy GRA district.',
      },
      {
        name: 'Bole & Cultural Dining Quarter',
        distance: 'Approx. 10–15 mins',
        summary: 'Ideal for guests interested in:',
        bullets: ['Authentic Rivers State roasted plantain & fish', 'Local art, gifts & artisan markets', 'Vibrant evening dining'],
      },
      {
        name: 'Port Harcourt Tourist Beach & Waterfront',
        distance: 'Approx. 15–20 mins',
        summary: 'A popular waterfront leisure destination offering:',
        bullets: ['Creek views & river breezes', 'Waterfront lounges & grilled seafood', 'Relaxed weekend atmosphere'],
      },
      {
        name: 'Port Harcourt Mall (SPAR) & Cinema',
        distance: 'Approx. 10 mins',
        summary: 'Convenient shopping, groceries, pharmacies, and family entertainment near the Government House corridor.',
      },
    ],
    marketsBullets: [
      'Garrison, Mile 1 & local specialty markets – Experience fresh produce, local shopping, and city culture minutes away',
      'Easy access to GRA restaurants, lounges, supermarkets, and cafés',
      `Quick routes to Old GRA, GRA Phase 2, Peter Odili, and Trans Amadi commercial hubs`,
    ],
    gettingAroundBullets: [
      'Easily accessible by Uber, Bolt, and local taxis',
      `Smooth road connections across ${labelArea}, GRA, Aba Road, and Port Harcourt International Airport`,
      'Free secure parking available on the premises',
    ],
    whyLoveList: [
      'Central Port Harcourt location',
      'Close to top tourist attractions & dining',
      'Secure and quiet gated estate',
      'Ideal for tourists, business travellers & couples',
      'Easy access to parks, landmarks & commercial hubs',
    ],
    thingsToDoTips: {
      cafe: {
        title: `Local cafés near ${labelArea}`,
        detail: 'Specialty coffee roasters, bakeries, and quiet remote-work cafés in Old GRA and GRA Phase 2 are just 5–10 minutes away.',
      },
      transit: {
        title: 'Public transit & rideshare',
        detail: 'Uber, Bolt, and vetted private drivers are available 24/7 at your gate, with quick arterial links to Aba Road and Trans Amadi.',
      },
      dining: {
        title: 'Explore dining & nightlife',
        detail: 'From signature Rivers State seafood and suya spots to upscale lounges along Peter Odili and GRA, great dining is minutes from your door.',
      },
    },
  };
}
