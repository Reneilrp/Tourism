export const HALAL_TIERS = {
  tier1: {
    id: 'tier1',
    tierNumber: 1,
    label: 'Certified Halal',
    shortLabel: 'Certified',
    icon: 'shield-checkmark',
    badgeBg: '#E3FCEF',
    badgeBorder: '#0B875B',
    textColor: '#075E3D',
    description: 'Officially verified & audited by accredited certification authorities (e.g. JAKIM, MUIS, IFANCA).',
    requirements: ['Accredited Certificate on display', 'Strict source traceability', '100% Halal kitchen & storage'],
  },
  tier2: {
    id: 'tier2',
    tierNumber: 2,
    label: 'Muslim-Owned',
    shortLabel: 'Muslim-Owned',
    icon: 'heart-circle',
    badgeBg: '#EBFBEE',
    badgeBorder: '#2B8A3E',
    textColor: '#1E632D',
    description: 'Fully owned and operated by Muslims. 100% Halal kitchen with zero alcohol or pork.',
    requirements: ['100% Muslim ownership/management', 'Zero alcohol/pork on premises', 'Dedicated Halal supply chain'],
  },
  tier3: {
    id: 'tier3',
    tierNumber: 3,
    label: 'Muslim-Friendly',
    shortLabel: 'Muslim-Friendly',
    icon: 'heart-outline',
    badgeBg: '#FFF1F2',
    badgeBorder: '#F43F5E',
    textColor: '#BE123C',
    description: 'Establishments with verified Muslim-friendly services: segregated Halal cookware, transparent suppliers, and customer prayer rooms.',
    requirements: ['Separate Halal & Non-Halal cookware', 'Dedicated on-site musalla / prayer room', 'Transparent Halal supplier source'],
  },
  tier4: {
    id: 'tier4',
    tierNumber: 4,
    label: 'Plant / Seafood',
    shortLabel: 'Vegan / Seafood',
    icon: 'leaf',
    badgeBg: '#E0F2FE',
    badgeBorder: '#0284C7',
    textColor: '#0369A1',
    description: 'Strictly vegetarian, vegan, or pescatarian kitchen without animal meats or alcohol infusion.',
    requirements: ['No land animal meat/derivatives', 'No alcohol in cooking/sauces', 'Pescatarian or plant-based kitchen'],
  },
};

export const POI_CATEGORIES = [
  { id: 'all', label: 'All Places', icon: 'apps-outline' },
  { id: 'dining', label: 'Food & Dining', icon: 'restaurant-outline' },
  { id: 'worship', label: 'Mosques & Prayer', icon: 'moon-outline' },
  { id: 'church', label: 'Churches & Shrines', icon: 'flame-outline' },
  { id: 'cultural', label: 'Cultural & Heritage', icon: 'compass-outline' },
  { id: 'market', label: 'Markets & Grocers', icon: 'cart-outline' },
  { id: 'packages', label: 'Tour Packages', icon: 'map-outline' },
];

export const REGIONS = [
  { id: 'all', label: 'All Regions' },
  { id: 'Region IX', label: 'Region IX (Zamboanga Peninsula)' },
  { id: 'BARMM', label: 'BARMM (ZAMBASULTA)' },
];

export const PROVINCES = [
  { id: 'all', label: 'All Provinces / Cities' },
  { id: 'Zamboanga City', label: 'Zamboanga City' },
  { id: 'Basilan', label: 'Basilan (Isabela/Lamitan)' },
  { id: 'Sulu', label: 'Sulu (Jolo)' },
  { id: 'Tawi-Tawi', label: 'Tawi-Tawi (Bongao/Simunul)' },
  { id: 'Zamboanga del Norte', label: 'Zamboanga del Norte' },
  { id: 'Zamboanga del Sur', label: 'Zamboanga del Sur' },
  { id: 'Zamboanga Sibugay', label: 'Zamboanga Sibugay' },
];

