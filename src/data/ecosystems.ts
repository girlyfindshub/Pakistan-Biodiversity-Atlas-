import type { EcosystemRecord } from '../types/biodiversity';

export const ECOSYSTEMS: EcosystemRecord[] = [
  {
    id: 'cholistan-desert',
    name: 'Cholistan Desert',
    regionLabel: 'South Punjab (Bahawalpur, Bahawalnagar, Rahim Yar Khan)',
    habitatCategory: 'Desert',
    isSouthPunjabFocus: true,
    elevationRange: '90–140 m',
    climateNote: 'Arid subtropical · Mean annual rainfall 100–250 mm',
    image: '/src/assets/images/hero_cholistan_dawn_1798714493379.jpg',
    imageCaption: 'Dunes and scattered desert trees (Prosopis cineraria / scrub) across Cholistan at dawn. Editorial landscape plate.',
    overview:
      'Covering roughly 26,000 km² across southeastern Punjab, Cholistan forms the western extension of the Thar–Cholistan desert biome. Alternating stabilized sand ridges, mobile dunes, and saline alluvial clay flats (dahars) sustain specialized xeric flora, reptiles, ungulates, and migratory desert avifauna.',
    keyLocations: ['Cholistan Wildlife Sanctuary', 'Lal Suhanra National Park', 'Derawar region', 'Yazman', 'Fort Abbas'],
    ecologicalValue:
      'Maintains genetic reservoirs of drought-adapted native trees and grasses, provides seasonal wintering habitat for migratory Houbara Bustard, and supports pastoral livelihoods through deep-rooted browse species.',
    conservationPressures: [
      'Overgrazing and fuelwood harvesting of Prosopis and Tamarix stands',
      'Agricultural conversion along canal fringes reducing contiguous desert scrub',
      'Illegal hunting and trapping of bustards, ungulates, and spiny-tailed lizards',
    ],
    sourceIds: ['punjab_wildlife', 'gbif', 'iucn'],
  },
  {
    id: 'indus-river-ecosystem',
    name: 'Indus River & Braided Floodplains',
    regionLabel: 'South Punjab, Punjab, Sindh, Khyber Pakhtunkhwa',
    habitatCategory: 'River',
    isSouthPunjabFocus: true,
    elevationRange: '0–160 m across plains',
    climateNote: 'Snowmelt & monsoon-fed seasonal flood pulse',
    image: '/src/assets/images/ecosystem_indus_riverine_1798714493985.jpg',
    imageCaption: 'Braided alluvial channels and tamarisk-lined sandbars representative of the Indus corridor in South Punjab. Editorial landscape plate.',
    overview:
      'The Indus mainstem and its lower Punjab tributaries (Chenab, Sutlej, Ravi) carve dynamic sandy islands, side channels, and oxbow pools through alluvial plains. In South Punjab, the stretch from Taunsa Barrage south through Muzaffargarh, Dera Ghazi Khan, Rajanpur, and Rahim Yar Khan sustains freshwater dolphins, gharial historical range, breeding terns, and commercial-ecological fish populations.',
    keyLocations: ['Taunsa Barrage Wildlife Sanctuary', 'Mithankot / Panjnad confluence', 'Chashma Barrage', 'Guddu–Sukkur Reserve'],
    ecologicalValue:
      'Supports the endemic Indus River Dolphin (Platanista minor), regulates nutrient deposition across fertile plains, and serves as a migratory fish spawning corridor.',
    conservationPressures: [
      'Water diversion and dry-season channel fragmentation at barrages',
      'Bycatch and entanglement in monofilament gillnets',
      'Agricultural runoff, plastic waste, and unregulated sand mining',
    ],
    sourceIds: ['wwf_pk', 'ramsar', 'fishbase', 'gbif'],
  },
  {
    id: 'lal-suhanra-interface',
    name: 'Desert Wetlands & Scrubland Interface',
    regionLabel: 'Bahawalpur, South Punjab',
    habitatCategory: 'Wetland',
    isSouthPunjabFocus: true,
    elevationRange: '115–140 m',
    climateNote: 'Semi-arid transitional ecotone',
    image: '/src/assets/images/ecosystem_lal_suhanra_1798714495581.jpg',
    imageCaption: 'Shallow reed-fringed marshland adjoining arid acacia scrub at Lal Suhanra National Park. Editorial landscape plate.',
    overview:
      'Where seepage ponds, canal-fed reservoirs (such as Patisar Lake), and seasonal rain flats meet arid scrubland, high-contrast edge habitats emerge. These desert wetlands draw migratory ducks, herons, raptors, amphibians, and emergent aquatic macrophytes far from major rivers.',
    keyLocations: ['Lal Suhanra National Park', 'Patisar Lake', 'Taunsa eastern seepage marshes'],
    ecologicalValue:
      'Acts as a critical stepping stone along the Central Asian Flyway and supports reintroduced populations of Blackbuck alongside native Chinkara and waterbirds.',
    conservationPressures: [
      'Water level fluctuations and invasive aquatic weed encroachment',
      'Siltation of shallow reservoir basins',
      'Disturbance from unregulated recreational access',
    ],
    sourceIds: ['punjab_wildlife', 'ebird', 'ramsar'],
  },
  {
    id: 'riverine-bela-forests',
    name: 'Riverine (Bela) Forests',
    regionLabel: 'Indus, Chenab & Sutlej floodplains (South Punjab & Sindh)',
    habitatCategory: 'Forest',
    isSouthPunjabFocus: true,
    elevationRange: '85–150 m',
    climateNote: 'Periodically inundated subtropical riparian woodland',
    overview:
      'Linear hardwood stands dominated by Dalbergia sissoo (Sheesham), Vachellia nilotica (Kikar), Populus euphratica, and Tamarix species colonize active floodplain silt deposits. Bela forests shelter nesting vultures, fishing cats, wild boar, reptiles, and dense understory reeds.',
    keyLocations: ['Muzaffargarh riverine tracts', 'Rajanpur kacha', 'Dera Ghazi Khan floodplain', 'Upper Sindh riverine belts'],
    ecologicalValue:
      'Stabilizes eroding riverbanks, filters agricultural runoff, moderates floodplain microclimates, and provides nesting substrate for threatened birds of prey.',
    conservationPressures: [
      'Clearing for seasonal agriculture in kacha lands',
      'Reduced monsoon flood inundation due to upstream regulation',
      'Illegal timber extraction of mature Dalbergia sissoo',
    ],
    sourceIds: ['powo', 'punjab_wildlife', 'flora_pk'],
  },
  {
    id: 'agricultural-canal-landscapes',
    name: 'Agricultural Landscapes & Canal Systems',
    regionLabel: 'South & Central Punjab, Sindh Plains',
    habitatCategory: 'Agricultural landscape',
    isSouthPunjabFocus: true,
    elevationRange: '80–180 m',
    climateNote: 'Irrigated subtropical plains',
    overview:
      'One of the world’s largest contiguous canal networks shapes modern South Punjab across Multan, Lodhran, Vehari, Khanewal, and Rahim Yar Khan. Unlined canal banks, mango orchards, hedgerows, and fallow margins retain surprising populations of native insects, amphibians, small mammals, owls, and medicinal weeds.',
    keyLocations: ['Multan orchards', 'Khanewal irrigated plantations', 'Lodhran & Vehari canal banks'],
    ecologicalValue:
      'Provides dispersal corridors across fragmented lowland habitats, supports native pollinators, and sustains farmland birds including Indian Peafowl and barn owls.',
    conservationPressures: [
      'Broad-spectrum pesticide and herbicide runoff',
      'Removal of old roadside and field-edge native trees',
      'Decline of scavenging raptors due to historic veterinary diclofenac use',
    ],
    sourceIds: ['ebird', 'gbif', 'punjab_wildlife'],
  },
  {
    id: 'northern-temperate-forests',
    name: 'Northern Temperate Conifer Forests',
    regionLabel: 'Khyber Pakhtunkhwa, Gilgit-Baltistan, Azad Kashmir',
    habitatCategory: 'Forest',
    isSouthPunjabFocus: false,
    elevationRange: '1,200–3,200 m',
    climateNote: 'Cool temperate · Monsoon & winter snow influence',
    image: '/src/assets/images/ecosystem_northern_deodar_1798714495801.jpg',
    imageCaption: 'Temperate Cedrus deodara forest ridges in northern Pakistan under morning cloud cover. Editorial landscape plate.',
    overview:
      'Western Himalayan and Hindu Kush valleys sustain old-growth conifer stands led by Cedrus deodara (Deodar), Pinus wallichiana, Abies pindrow, and Picea smithiana. These forests harbor rich fungal diversity including Morels (Morchella spp.), understory medicinal herbs, pheasants, and mountain ungulates.',
    keyLocations: ['Chitral', 'Swat & Dir', 'Kaghan Valley', 'Neelum Valley', 'Astor'],
    ecologicalValue:
      'Protects critical upper Indus watersheds against soil erosion and flash flooding while sequestering carbon across steep mountain catchments.',
    conservationPressures: [
      'Timber extraction and linear infrastructure fragmentation',
      'Unsustainable harvest of medicinal flora and wild morels',
      'Climate-driven shifts in snowpack and pest outbreaks',
    ],
    sourceIds: ['flora_pk', 'powo', 'mycobank', 'iucn'],
  },
  {
    id: 'alpine-mountain-zones',
    name: 'Alpine Meadows & High-Altitude Steppe',
    regionLabel: 'Gilgit-Baltistan, Upper KP, Azad Kashmir',
    habitatCategory: 'Mountain',
    isSouthPunjabFocus: false,
    elevationRange: '3,200–5,500+ m',
    climateNote: 'Cold alpine & sub-nival · Short summer growing season',
    overview:
      'Above the treeline in the Karakoram, Himalaya, and Hindu Kush, rocky scree slopes, glacial streams, and summer herb meadows sustain flagship apex predators and wild caprines including Snow Leopard, Markhor, Himalayan Ibex, and specialized alpine flora.',
    keyLocations: ['Deosai National Park', 'Khunjerab National Park', 'Central Karakoram', 'Chitral Gol'],
    ecologicalValue:
      'Harbors high rates of regional endemism and feeds glacial meltwater systems vital to the entire Indus Basin.',
    conservationPressures: [
      'Retaliatory persecution linked to livestock predation',
      'Overgrazing in summer alpine pastures',
      'Accelerated glacial retreat altering alpine hydrology',
    ],
    sourceIds: ['iucn', 'mdd', 'gbif'],
  },
  {
    id: 'arabian-sea-coastal',
    name: 'Coastal Mangroves & Arabian Sea',
    regionLabel: 'Sindh (Indus Delta) & Balochistan (Makran Coast)',
    habitatCategory: 'Marine environment',
    isSouthPunjabFocus: false,
    elevationRange: '0 m (intertidal to pelagic)',
    climateNote: 'Arid coastal & tropical/subtropical marine upwelling',
    overview:
      'Pakistan’s roughly 1,050 km coastline spans mudflats and Avicennia marina mangrove creeks in the Indus Delta westward to rocky headlands, coral-bearing waters around Astola Island, and nesting beaches of the Arabian Sea.',
    keyLocations: ['Indus Delta / Keti Bunder', 'Sandspit & Hawke’s Bay', 'Astola Island MPA', 'Hingol Estuary'],
    ecologicalValue:
      'Provides marine nursery grounds for prawns and commercial fishes, shelters coastal cetaceans and sea turtles, and buffers delta communities against cyclones.',
    conservationPressures: [
      'Reduced freshwater inflow into the Indus Delta causing hypersalinity',
      'Untreated industrial and municipal coastal discharge',
      'Unregulated bottom trawling and ghost fishing nets',
    ],
    sourceIds: ['fishbase', 'wwf_pk', 'iucn', 'ramsar'],
  },
];
