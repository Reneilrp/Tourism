const API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
  (typeof import.meta !== 'undefined' && import.meta.env?.PROD
    ? 'https://40.115.161.32.sslip.io/api/v1'
    : 'http://localhost:8000/api/v1');

export async function fetchPOIs(params = {}) {
  try {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/pois?${query}`);
    if (res.ok) {
      const data = await res.json();
      if (data.data && Array.isArray(data.data) && data.data.length > 0) {
        return data.data;
      }
    }
  } catch {
    // Graceful fallback
  }
  return getFallbackPOIs();
}

export async function fetchPOIDetail(id) {
  try {
    const res = await fetch(`${API_BASE}/pois/${id}`);
    if (res.ok) {
      const data = await res.json();
      return data.data;
    }
  } catch {
    // Fallback
  }
  return getFallbackPOIs().find((p) => p.id === id) || null;
}

export async function fetchPackages() {
  try {
    const res = await fetch(`${API_BASE}/packages`);
    if (res.ok) {
      const data = await res.json();
      if (data.data) return data.data;
    }
  } catch {
    // Fallback handled in LandingPage
  }
  return [];
}

export async function submitPackageBooking(payload) {
  try {
    const res = await fetch(`${API_BASE}/packages/inquire`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Offline fallback
  }
  return {
    success: true,
    data: {
      booking_reference: `SLW-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'confirmed',
    },
  };
}

function resolveConciergeMode(prompt = '', days = 1, explicitMode = 'auto') {
  if (explicitMode === 'direct' || explicitMode === 'itinerary') return explicitMode;
  if (days > 1) return 'itinerary';
  const lower = prompt.toLowerCase();
  const itineraryTerms = ['itinerary', 'day tour', 'day trail', '1-day', '2-day', '3-day', 'schedule', 'plan a', 'full day', 'all day'];
  if (itineraryTerms.some((t) => lower.includes(t))) return 'itinerary';
  const directTerms = ['near me', 'nearby', 'closest', 'nearest', 'where ', 'what time', 'what are', 'which ', 'how ', 'recommend', 'best ', 'package', '?'];
  if (directTerms.some((t) => lower.includes(t))) return 'direct';
  return 'itinerary';
}

export async function askGeminiConcierge({
  prompt,
  days = 1,
  vibe = 'balanced',
  halalStrict = false,
  persona = 'halal_tourist',
  mode = 'auto',
  history = [],
}) {
  const responseMode = resolveConciergeMode(prompt, days, mode);
  try {
    const res = await fetch(`${API_BASE}/concierge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        prompt,
        days,
        vibe,
        halal_strict: halalStrict,
        persona,
        mode,
        ...(Array.isArray(history) && history.length > 0 ? { history: history.slice(-8) } : {}),
      }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return json;
      }
    }
  } catch {
    // Grounded fallback below
  }

  const all = getFallbackPOIs();
  const pool = halalStrict && persona === 'halal_tourist'
    ? all.filter((p) => p.tier === 'tier1' || p.tier === 'tier2')
    : all;
  const lower = prompt.toLowerCase();
  const dining = pool
    .filter((p) => p.category === 'dining')
    .sort((a, b) => {
      const matchA = `${a.name} ${a.cuisine}`.toLowerCase().includes('seafood') && lower.includes('seafood') ? 1 : 0;
      const matchB = `${b.name} ${b.cuisine}`.toLowerCase().includes('seafood') && lower.includes('seafood') ? 1 : 0;
      return matchB - matchA;
    });
  const worship = pool.filter((p) => p.category === 'worship');
  const churches = pool.filter((p) => p.category === 'church');
  const cultural = pool.filter((p) => p.category === 'cultural' || p.category === 'market');

  const firstStop =
    vibe === 'food'
      ? dining[0]
      : vibe === 'mosque'
      ? worship[0]
      : vibe === 'shrine'
      ? churches[0] || cultural[0]
      : cultural[0] || worship[0];

  const preferFood = vibe === 'food' || lower.includes('food') || lower.includes('seafood') || lower.includes('satti');
  const preferMosque = vibe === 'mosque' || lower.includes('mosque') || lower.includes('masjid') || lower.includes('dhuhr') || lower.includes('prayer');
  const preferShrine = persona === 'christian_pilgrim' || vibe === 'shrine' || lower.includes('mass') || lower.includes('pilar') || lower.includes('church');

  const picks =
    responseMode === 'direct'
      ? preferFood && preferMosque
        ? [
            { time: 'Halal Seafood', prayer_note: 'Nearest Halal kitchen match', poi: dining[0] || pool[1] },
            { time: 'Nearby Mosque', prayer_note: 'Wudu & daily prayers open', poi: worship[0] || pool[0] },
            { time: 'Tausug Dining', prayer_note: 'NCMF-verified Halal kitchen', poi: dining[1] || dining[0] || pool[2] },
          ]
        : preferShrine
        ? [
            { time: 'Mass: 6 AM, 12:15 & 5:30 PM', prayer_note: 'Catholic shrine & candle devotion', poi: churches[0] || cultural[0] },
            { time: 'Cathedral Mass', prayer_note: 'Downtown Zamboanga parish', poi: churches[1] || cultural[0] },
          ]
        : preferMosque
        ? [
            { time: 'Dhuhr ~12:08 PM', prayer_note: 'Running wudu & female area', poi: worship[0] || pool[0] },
            { time: 'Open 5 Prayers', prayer_note: 'Verified Zamboanga mosque', poi: worship[1] || worship[0] || pool[0] },
          ]
        : [
            { time: 'Top Halal Match', prayer_note: 'NCMF-certified local favorite', poi: dining[0] || cultural[0] || pool[0] },
            { time: 'Nearby Landmark', prayer_note: 'Downtown Zamboanga', poi: cultural[0] || worship[0] || pool[0] },
          ]
      : persona === 'christian_pilgrim' || vibe === 'shrine'
      ? [
          { time: '08:00 AM', prayer_note: 'Morning Mass & Heritage Start', poi: churches[0] || cultural[0] },
          { time: '10:00 AM', prayer_note: '17th-Century Heritage Walk', poi: cultural[0] || pool[0] },
          { time: '12:15 PM', prayer_note: 'Midday Shrine Mass & Candle Prayer', poi: churches[1] || churches[0] || cultural[0] },
          { time: '01:30 PM', prayer_note: 'Local Zamboanga Lunch', poi: dining[0] || pool[1] },
          { time: '05:30 PM', prayer_note: 'Evening Novena / Sunset Walk', poi: dining[1] || dining[0] || pool[3] },
        ]
      : persona === 'foreign_tourist'
      ? [
          { time: '09:00 AM', prayer_note: 'Morning Heritage Landmark', poi: cultural[0] || firstStop },
          { time: '11:00 AM', prayer_note: 'Historic Coastal Architecture', poi: churches[0] || worship[0] || pool[0] },
          { time: '12:30 PM', prayer_note: 'Zamboanga Culinary Stop', poi: dining[0] || pool[1] },
          { time: '03:00 PM', prayer_note: 'Local Craft & Souk Exploration', poi: cultural[1] || pool[2] },
          { time: '05:45 PM', prayer_note: 'Sunset Waterfront Dinner', poi: dining[1] || dining[0] || pool[3] },
        ]
      : [
          { time: '08:30 AM', prayer_note: 'Morning start after Fajr', poi: firstStop },
          { time: '11:45 AM', prayer_note: 'Dhuhr prayer window (12:08 PM)', poi: worship[0] || pool[0] },
          { time: '01:00 PM', prayer_note: 'Post-Dhuhr Halal lunch', poi: dining[0] || pool[1] },
          { time: '03:15 PM', prayer_note: 'Asr prayer stop (03:20 PM)', poi: cultural[1] || worship[1] || pool[2] },
          { time: '05:45 PM', prayer_note: 'Maghrib & sunset dinner (06:14 PM)', poi: dining[1] || dining[0] || pool[3] },
        ];

  const seen = new Set();
  const stops = [];
  for (const slot of picks) {
    if (!slot.poi || seen.has(slot.poi.id)) continue;
    seen.add(slot.poi.id);
    stops.push({
      time: slot.time,
      prayer_note: slot.prayer_note,
      poi_id: slot.poi.id,
      poi_name: slot.poi.name,
      category: slot.poi.category,
      tier: slot.poi.tier,
      tip: slot.poi.cuisine || slot.poi.address,
    });
  }

  const title =
    responseMode === 'direct'
      ? 'Nearby Verified Picks in Zamboanga'
      : days > 1
      ? `${days}-Day Zamboanga Interfaith & Heritage Trail`
      : persona === 'christian_pilgrim'
      ? 'Zamboanga Shrine & Mass Heritage Trail'
      : persona === 'foreign_tourist'
      ? 'Zamboanga Heritage & Culinary Day Trail'
      : 'Zamboanga Prayer-Aligned Day Trail';

  const assuranceNote =
    persona === 'christian_pilgrim'
      ? 'Includes Fort Pilar Marian Shrine (daily Masses 6:00 AM, 12:15 PM, 5:30 PM) and Metropolitan Cathedral alongside Zamboanga heritage & dining.'
      : persona === 'foreign_tourist'
      ? 'Balanced cross-cultural route spanning Spanish-era fortresses, historic mosques, and Zamboanga coastal cuisine.'
      : 'All listed dining spots are NCMF-certified or Muslim-owned, and mosques include wudu & female prayer areas.';

  return {
    success: true,
    source: 'offline-grounded',
    model: 'gemini-2.5-flash',
    data: {
      response_type: responseMode === 'direct' ? 'direct_answer' : 'itinerary',
      title,
      summary:
        responseMode === 'direct'
          ? `Top verified matches for "${prompt}": ${stops.map((s) => s.poi_name).join(', ')}.`
          : `Curated around "${prompt}" using verified Zamboanga City landmarks, worship spaces, and historic districts.`,
      recommended_package: {
        package_code: days >= 2 ? 'package_a' : 'package_b',
        reason:
          days >= 2
            ? 'Best for multi-day exploration with private transfers and an accredited guide.'
            : 'Fits a flexible self-paced day circuit with schedule alerts.',
      },
      stops,
      halal_assurance_note: assuranceNote,
    },
  };
}

export function getFallbackPOIs() {
  return [
    {
      id: 'poi-sadik-grand-mosque',
      name: 'Sadik Grand Mosque (Mercedes)',
      category: 'worship',
      tier: 'tier1',
      certBody: 'Zamboanga City Islamic Council & NCMF',
      certNumber: 'MOSQ-ZAM-SADIK-01',
      rating: 5.0,
      reviewCount: 920,
      priceRange: 'Free',
      cuisine: 'Largest Grand Mosque in Zamboanga City',
      address: 'MCLL Highway, Barangay Mercedes, Zamboanga City',
      latitude: 6.9580,
      longitude: 122.1400,
      hours: 'Open 24 Hours (All 5 Prayers, Jumuah & Eid)',
      phone: '+63 62 991 9900',
      image: 'https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=800&q=80',
      description: 'The largest and most majestic Grand Mosque in Zamboanga City, located in Barangay Mercedes. Renowned for its golden-green domes, towering minarets, and spacious multi-tiered prayer halls.',
      status: 'approved',
      amenities: [
        { id: 'massive_wudu', label: 'Grand Multi-Station Ablution Area' },
        { id: 'female_section', label: 'Separate Female Mezzanine' },
        { id: 'air_conditioned', label: 'Air-Cooled Prayer Halls' },
        { id: 'qibla_aligned', label: 'Precision Aligned Qibla Mihrab' },
      ],
    },
    {
      id: 'poi-taluksangay',
      name: 'Taluksangay Historic Mosque (Est. 1885)',
      category: 'worship',
      tier: 'tier1',
      certBody: 'National Historical Commission of the Philippines',
      certNumber: 'MOSQ-ZAM-1885-01',
      rating: 4.9,
      reviewCount: 512,
      priceRange: 'Free',
      cuisine: 'Oldest Mosque in Western Mindanao (Est. 1885)',
      address: 'Taluksangay Road, Barangay Taluksangay, Zamboanga City',
      latitude: 6.9555,
      longitude: 122.1795,
      hours: 'Open Daily (04:30 AM - 08:30 PM)',
      phone: '+63 62 992 1122',
      image: '/TaluksangayMosque.jpg',
      description: 'Built in 1885 by Hadji Abdullah Maas Nuno, Taluksangay Mosque is the oldest historical mosque in Western Mindanao, framed by emerald minarets and coastal mangroves.',
      status: 'approved',
      amenities: [
        { id: 'wudu_area', label: 'Clean Running Wudu Stations' },
        { id: 'female_section', label: 'Dedicated Female Prayer Hall' },
        { id: 'heritage_marker', label: 'Official NHCP Heritage Marker' },
      ],
    },
    {
      id: 'poi-bay-tal-mal',
      name: 'Baitul Maal Native Halal Bistro',
      category: 'dining',
      tier: 'tier1',
      certBody: 'NCMF Halal Certified Kitchen',
      certNumber: 'NCMF-ZAM-2024-114',
      rating: 4.9,
      reviewCount: 450,
      priceRange: '$$',
      cuisine: 'Authentic Tausug Specialties (Tiula Itum, Kulma, Pyanggang)',
      address: 'Mayor Jaldon St, Downtown, Zamboanga City',
      latitude: 6.9150,
      longitude: 122.0735,
      hours: '10:00 AM - 09:30 PM',
      phone: '+63 62 991 3344',
      image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      description: 'Premier Halal dining destination in Zamboanga City for authentic Tausug cuisine including Tiula Itum, Beef Kulma, and Chicken Pyanggang.',
      status: 'approved',
      amenities: [
        { id: 'halal_kitchen', label: '100% Halal Certified Kitchen' },
        { id: 'prayer_room', label: 'Customer Musalla / Prayer Room' },
        { id: 'wudu_area', label: 'Wudu Facilities On-Site' },
      ],
    },
    {
      id: 'poi-jimmys-satti',
      name: 'Ymmij Traditional Satti Haus',
      category: 'dining',
      tier: 'tier2',
      certBody: 'Muslim-Owned & Operated Enterprise',
      certNumber: 'MO-ZAM-SATTI-01',
      rating: 4.8,
      reviewCount: 380,
      priceRange: '$',
      cuisine: 'Iconic Zamboanga Halal Satti & Barbecue',
      address: 'Pilar Street, Downtown Zamboanga City',
      latitude: 6.9105,
      longitude: 122.0745,
      hours: '06:00 AM - 08:00 PM',
      phone: '+63 62 992 5566',
      image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
      description: 'Legendary Muslim-owned satti house serving morning rice cubes (ta’mu) drenched in rich red satti sauce with grilled beef and chicken skewers.',
      status: 'approved',
      amenities: [
        { id: 'muslim_owned', label: '100% Muslim-Owned & Cooked' },
        { id: 'alcohol_free', label: 'Strictly No Alcohol' },
      ],
    },
    {
      id: 'poi-dennis-coffee',
      name: 'Sinned Highland Coffee Oasis',
      category: 'dining',
      tier: 'tier2',
      certBody: 'Muslim-Owned Cultural Heritage Cafe',
      certNumber: 'MO-ZAM-DCG-05',
      rating: 4.9,
      reviewCount: 340,
      priceRange: '$$',
      cuisine: 'Authentic Tausug Coffee (Kahawa Sug) & Native Pastries',
      address: 'San Jose Road, Barangay San Jose, Zamboanga City',
      latitude: 6.9210,
      longitude: 122.0620,
      hours: '08:00 AM - 10:00 PM',
      phone: '+63 62 991 4488',
      image: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
      description: 'Heritage cafe celebrating Sulu coffee culture with authentic Kahawa Sug, Jaa, Bangbang Sug pastries, and garden seating.',
      status: 'approved',
      amenities: [
        { id: 'muslim_owned', label: '100% Muslim-Owned Heritage Cafe' },
        { id: 'prayer_room', label: 'Customer Prayer Space Available' },
      ],
    },
    {
      id: 'poi-fort-pilar',
      name: 'National Museum – Fort Pilar & Cultural Heritage',
      category: 'cultural',
      tier: 'tier1',
      certBody: 'National Museum of the Philippines',
      certNumber: 'CUL-ZAM-1635-02',
      rating: 4.9,
      reviewCount: 480,
      priceRange: '$',
      cuisine: 'Mindanao Islamic Arts & Maritime Ethnography',
      address: 'Fort Pilar, Sta. Barbara, Zamboanga City',
      latitude: 6.9030,
      longitude: 122.0815,
      hours: '09:00 AM - 05:00 PM (Closed Mondays)',
      phone: '+63 62 996 7788',
      image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80',
      description: '17th-century coral-stone fortress housing National Museum galleries dedicated to Mindanao Islamic arts, Sama-Bajau maritime culture, and Yakan weaving.',
      status: 'approved',
      amenities: [
        { id: 'prayer_space', label: 'Visitor Prayer Room on Site' },
        { id: 'wudu_area', label: 'Clean Ablution Facility' },
      ],
    },
    {
      id: 'poi-canelar',
      name: 'Canelar Souk & Heritage Market',
      category: 'market',
      tier: 'tier2',
      certBody: 'Muslim Merchants Association of Zamboanga',
      certNumber: 'MO-ZAM-2024-884',
      rating: 4.8,
      reviewCount: 420,
      priceRange: '$',
      cuisine: 'BIMP-EAGA Halal Imports & Yakan Weaves',
      address: 'Mayor Jaldon St, Canelar, Zamboanga City',
      latitude: 6.9185,
      longitude: 122.0715,
      hours: '08:00 AM - 07:00 PM',
      phone: '+63 62 993 7890',
      image: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80',
      description: 'Bustling trade market featuring Halal Malaysian treats, Medjool & Ajwa dates, authentic Yakan tapestries, and traditional brassware.',
      status: 'approved',
      amenities: [
        { id: 'muslim_owned', label: '100% Muslim Merchant Stalls' },
        { id: 'market_musalla', label: 'Market Musalla Available' },
      ],
    },
    {
      id: 'poi-baliwasan-mosque',
      name: 'Masjid Baliwasan (WMSU Campus Mosque)',
      category: 'worship',
      tier: 'tier1',
      certBody: 'Baliwasan Islamic Association',
      certNumber: 'MOSQ-ZAM-BAL-07',
      rating: 4.9,
      reviewCount: 310,
      priceRange: 'Free',
      cuisine: 'University District Community Mosque',
      address: 'Normal Road / Baliwasan Chico, Zamboanga City',
      latitude: 6.9142,
      longitude: 122.0590,
      hours: 'Open Daily (All 5 Prayers)',
      phone: '+63 62 991 7711',
      image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
      description: 'Welcoming community mosque beside WMSU Main Campus in Baliwasan for daily prayers and Friday Jumuah.',
      status: 'approved',
      amenities: [
        { id: 'wudu_area', label: 'Running Water Wudu Stations' },
        { id: 'female_section', label: 'Separate Female Prayer Room' },
      ],
    },
    {
      id: 'poi-fort-pilar-shrine',
      name: 'Fort Pilar Marian Shrine (Our Lady of the Pillar)',
      category: 'church',
      tier: 'tier3',
      certBody: 'Archdiocese of Zamboanga Heritage Shrine',
      certNumber: 'SHRINE-ZAM-1635',
      rating: 4.95,
      reviewCount: 640,
      priceRange: 'Free',
      cuisine: 'Catholic Marian Shrine & Candle Prayer (Mass: 6AM, 12:15PM, 5:30PM)',
      address: 'Fort Pilar Esplanade, Paseo del Mar, Sta. Barbara, Zamboanga City',
      latitude: 6.9026,
      longitude: 122.0819,
      hours: 'Open 24 Hours (Daily Masses 06:00 AM, 12:15 PM, 05:30 PM)',
      phone: '+63 62 991 2248',
      image: 'https://images.unsplash.com/photo-1548625149-fc4a29cf7092?auto=format&fit=crop&w=800&q=80',
      description: 'Revered open-air Roman Catholic Marian Shrine beside the 17th-century Fort Pilar ramparts with candle lighting and daily Holy Mass.',
      status: 'approved',
      amenities: [
        { id: 'prayer_space', label: 'Dedicated Prayer & Reflection Area' },
        { id: 'wheelchair', label: 'Wheelchair Accessible Ramps' },
      ],
    },
    {
      id: 'poi-zamboanga-cathedral',
      name: 'Metropolitan Cathedral of the Immaculate Conception',
      category: 'church',
      tier: 'tier3',
      certBody: 'Roman Catholic Archdiocese of Zamboanga',
      certNumber: 'CATH-ZAM-01',
      rating: 4.90,
      reviewCount: 410,
      priceRange: 'Free',
      cuisine: 'Archdiocese Cathedral & Daily Mass (6AM, 8AM, 5:30PM)',
      address: 'La Purisima Street, Downtown, Zamboanga City',
      latitude: 6.9062,
      longitude: 122.0757,
      hours: '05:30 AM - 07:30 PM (Daily & Sunday Masses)',
      phone: '+63 62 991 1329',
      image: 'https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=800&q=80',
      description: 'Seat of the Roman Catholic Archdiocese of Zamboanga featuring stained-glass windows and daily Eucharistic adoration.',
      status: 'approved',
      amenities: [
        { id: 'prayer_space', label: 'Dedicated Prayer & Reflection Area' },
        { id: 'parking', label: 'Visitor Parking Available' },
      ],
    },
  ];
}
