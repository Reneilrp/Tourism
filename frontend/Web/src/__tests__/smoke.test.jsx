import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import App from '../App';
import * as api from '../services/api';

const mockPois = [
  {
    id: 'poi-sadik-grand-mosque',
    name: 'Sadik Grand Mosque (Mercedes)',
    category: 'worship',
    tier: 'tier1',
    address: 'MCLL Highway, Barangay Mercedes, Zamboanga City',
    latitude: 6.958,
    longitude: 122.14,
    rating: 5.0,
    reviewCount: 920,
    cuisine: 'Largest Grand Mosque in Zamboanga City',
    priceRange: 'Free',
    image: 'https://images.unsplash.com/photo-1564769625905-50e93615e769',
    description: 'Grand mosque in Mercedes.',
  },
  {
    id: 'poi-bay-tal-mal',
    name: 'Baitul Maal Native Halal Bistro',
    category: 'dining',
    tier: 'tier1',
    address: 'Mayor Jaldon St, Zamboanga City',
    latitude: 6.915,
    longitude: 122.0735,
    rating: 4.9,
    reviewCount: 450,
    cuisine: 'Traditional Tausug & Moro Feast',
    priceRange: '$$',
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5',
    description: 'Authentic Tiula Itum kitchen.',
  },
];

const mockPackages = [
  {
    package_code: 'package_a',
    code_label: 'PACKAGE A',
    title: 'Guided Heritage Expedition (All-Inclusive)',
    tagline: 'Accredited Bilingual Guide & Private Transfers',
    price_php: 6500,
    price_unit: '/ person',
    duration: '3 Days / 2 Nights',
    inclusions: ['Accredited Bilingual Guide', 'Private AC Van'],
  },
];

describe('SafarGo Tourist-Only Web Suite', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(api, 'fetchPOIs').mockResolvedValue(mockPois);
    vi.spyOn(api, 'fetchPackages').mockResolvedValue(mockPackages);
    vi.spyOn(api, 'askGeminiConcierge').mockResolvedValue({
      success: true,
      source: 'gemini-api',
      model: 'gemini-2.5-flash',
      data: {
        title: 'Zamboanga Coastal Mosque & Halal Trail',
        summary: 'A 1-day prayer-aligned itinerary.',
        recommended_package: {
          package_code: 'package_b',
          reason: 'Great for 1-day city exploration.',
        },
        stops: [
          {
            time: '11:45 AM',
            prayer_note: 'Dhuhr prayer window',
            poi_id: 'poi-sadik-grand-mosque',
            poi_name: 'Sadik Grand Mosque (Mercedes)',
            category: 'worship',
            tier: 'tier1',
            tip: 'Visit the grand courtyard before Dhuhr.',
          },
        ],
        halal_assurance_note: 'NCMF-verified dining included.',
      },
    });
    vi.spyOn(api, 'submitPackageBooking').mockResolvedValue({
      success: true,
      data: { booking_reference: 'SLW-2026-9901' },
    });
  });

  it('1. Renders the SafarGo tourist landing page without admin or merchant buttons', async () => {
    render(<App />);

    expect(screen.getByText(/Where the Coral Sea Meets the Minarets/i)).toBeInTheDocument();
    expect(screen.queryByText(/Officer Sign In/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Admin Dashboard/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/MSME/i)).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText('Baitul Maal Native Halal Bistro').length).toBeGreaterThan(0);
    });

    const showcase = document.getElementById('showcase');
    const places = document.getElementById('places');
    expect(showcase).toBeInTheDocument();
    expect(places).toBeInTheDocument();
    expect(showcase.compareDocumentPosition(places) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('2. Filters places by category chip', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getAllByText('Baitul Maal Native Halal Bistro').length).toBeGreaterThan(0);
    });

    const filterGroup = screen.getByRole('group', { name: /Filter places by category/i });
    fireEvent.click(within(filterGroup).getByRole('button', { name: /^Halal Food$/i }));
    expect(screen.getAllByText('Baitul Maal Native Halal Bistro').length).toBeGreaterThan(0);
  });

  it('3. Generates an itinerary via the Gemini AI Concierge with traveler persona support', async () => {
    render(<App />);

    const modeGroup = screen.getByRole('group', { name: /Traveler mode/i });
    fireEvent.click(within(modeGroup).getByRole('button', { name: /Christian Pilgrim/i }));

    const genBtn = screen.getByRole('button', { name: /Generate AI Itinerary/i });
    fireEvent.click(genBtn);

    await waitFor(() => {
      expect(api.askGeminiConcierge).toHaveBeenCalledWith(
        expect.objectContaining({
          persona: 'christian_pilgrim',
          halalStrict: false,
        })
      );
      expect(screen.getByText('Zamboanga Coastal Mosque & Halal Trail')).toBeInTheDocument();
      expect(screen.getByText('Live Gemini 2.5 Flash')).toBeInTheDocument();
      expect(screen.getByText('NCMF-verified dining included.')).toBeInTheDocument();
    });
  });

  it('4. Opens and submits the tourist tour package booking modal', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Reserve This Package/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Reserve This Package/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Ahmad bin Abdullah/i), {
      target: { value: 'Nurul Huda' },
    });
    fireEvent.change(screen.getByPlaceholderText(/traveler@email\.com/i), {
      target: { value: 'nurul@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/\+63 917/i), {
      target: { value: '+63 917 555 0000' },
    });

    const dateInput = document.querySelector('input[type="date"]');
    fireEvent.change(dateInput, { target: { value: '2026-12-15' } });

    fireEvent.click(screen.getByRole('button', { name: /Confirm Tourist Reservation/i }));

    await waitFor(() => {
      expect(screen.getByText(/Reservation Confirmed/i)).toBeInTheDocument();
      expect(screen.getByText('SLW-2026-9901')).toBeInTheDocument();
    });
  });

  it('5. Removes asked quick question chip from FloatingBotWidget after answering', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Open SafarGo AI travel bot/i }));

    const quickQuestion = screen.getByRole('button', { name: 'Halal seafood & mosques near me' });
    fireEvent.click(quickQuestion);

    await waitFor(() => {
      expect(api.askGeminiConcierge).toHaveBeenCalledWith(
        expect.objectContaining({
          prompt: 'Halal seafood & mosques near me',
        })
      );
      expect(screen.queryByRole('button', { name: 'Halal seafood & mosques near me' })).not.toBeInTheDocument();
    });
  });

  it('6. Renders Android APK download CTA and surfaces build status cleanly when local binary is absent', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      headers: new Headers({ 'content-type': 'text/html' }),
    });

    render(<App />);

    const apkBtn = screen.getByRole('button', { name: /Download Android APK/i });
    fireEvent.click(apkBtn);

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/public\/safargo\.apk/i);
    });

    fetchSpy.mockRestore();
  });
});
