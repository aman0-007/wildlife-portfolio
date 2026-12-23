import type { Place } from './types';

/** Places on the map. Photographs point here with `location: '<id>'`. */
export const places: Place[] = [
  { id: 'kanha', name: 'Kanha', country: 'India', region: 'Asia', lat: 22.33, lon: 80.61, description: 'Sal forest opening onto wide meadows. In the cold months the mist holds until eight, and the alarm calls carry a long way.' },
  { id: 'panna', name: 'Panna', country: 'India', region: 'Asia', lat: 24.72, lon: 80.0, description: 'Dry teak plateau above the Ken river gorge, all ledges and shade. Leopard country.' },
  { id: 'keoladeo', name: 'Keoladeo', country: 'India', region: 'Asia', lat: 27.16, lon: 77.52, description: 'A shallow, man-made wetland at Bharatpur that fills with waterbirds each winter. Best explored slowly, by bicycle.' },
  { id: 'minneriya', name: 'Minneriya', country: 'Sri Lanka', region: 'Asia', lat: 8.03, lon: 80.85, description: 'An ancient reservoir that shrinks in the dry season and leaves a lawn behind. Elephants walk in from every side of it.' },
  { id: 'kaohsiung', name: 'Kaohsiung hills', country: 'Taiwan', region: 'Asia', lat: 22.88, lon: 120.32, description: 'Low farmland and warm gardens in the south of the island, loud with butterflies from spring until late autumn.' },
  { id: 'daintree', name: 'Daintree', country: 'Australia', region: 'Oceania', lat: -16.17, lon: 145.42, description: 'Old rainforest that meets the reef. Everything small here is worth kneeling for, after checking what you kneel on.' },
  { id: 'serengeti', name: 'Serengeti', country: 'Tanzania', region: 'Africa', lat: -2.33, lon: 34.83, description: 'Grass to the edge of sight, broken by granite kopjes where cats lie up through the heat.' },
  { id: 'amboseli', name: 'Amboseli', country: 'Kenya', region: 'Africa', lat: -2.65, lon: 37.26, description: 'Elephant families crossing a dry lakebed towards the swamps, with Kilimanjaro behind them on a clear morning.' },
  { id: 'kruger', name: 'Kruger', country: 'South Africa', region: 'Africa', lat: -23.99, lon: 31.55, description: 'Riverine bush and red dirt roads. Most of the good encounters start with a bend in the road and a switched-off engine.' },
  { id: 'okavango', name: 'Okavango Delta', country: 'Botswana', region: 'Africa', lat: -19.28, lon: 22.85, description: 'A river that never reaches the sea. It spreads over the sand each winter and the animals follow the water.' },
  { id: 'hortobagy', name: 'Hortobágy', country: 'Hungary', region: 'Europe', lat: 47.58, lon: 21.15, description: 'Flat, open steppe. Tens of thousands of cranes stop here in October, and small owls watch from the farm roofs.' },
  { id: 'veluwe', name: 'Veluwe', country: 'Netherlands', region: 'Europe', lat: 52.09, lon: 5.82, description: 'Heath, pine and drifting sand. The deer are out before the walkers.' },
  { id: 'richmond', name: 'Richmond Park', country: 'United Kingdom', region: 'Europe', lat: 51.44, lon: -0.27, description: 'Old oaks, bracken and six hundred deer inside the city of London. In October the mist does the rest.' },
  { id: 'dovrefjell', name: 'Dovrefjell', country: 'Norway', region: 'Europe', lat: 62.3, lon: 9.4, description: 'High, bare mountains with weather that changes its mind. Long walks with a heavy bag.' },
  { id: 'blackwater', name: 'Blackwater', country: 'United States', region: 'Americas', lat: 38.42, lon: -76.12, description: 'Tidal marsh off the Chesapeake Bay. Bald eagles and ospreys share the same dead pines and argue about fish.' },
  { id: 'monteverde', name: 'Monteverde', country: 'Costa Rica', region: 'Americas', lat: 10.3, lon: -84.8, description: 'Cloud forest. The lens fogs, the moss drips, and something bright always goes past the moment you look down.' },
];
