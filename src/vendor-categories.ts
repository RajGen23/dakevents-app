// Full vendor directory taxonomy used by the "Check all our vendor list" flow.
// Each subcategory carries a search query (`q`) that the /vendors API uses to
// surface matching vendors (matches against name, slogan, description, category,
// region and tags).

export type Subcategory = {
  key: string;
  fr: string;
  en: string;
  icon: string;
  q: string; // search term passed to backend
};

export type ParentCategory = {
  key: "venues" | "vendors";
  fr: string;
  en: string;
  icon: string;
  subs: Subcategory[];
};

export const VENDOR_DIRECTORY: ParentCategory[] = [
  {
    key: "venues",
    fr: "Lieux de Mariage",
    en: "Wedding Venues",
    icon: "business",
    subs: [
      { key: "ballrooms", fr: "Salles de bal & banquets", en: "Ballrooms & Banquet Halls", icon: "business", q: "Ballroom" },
      { key: "beaches", fr: "Plages & front de mer", en: "Beaches & Waterfront", icon: "boat", q: "Beach" },
      { key: "boats", fr: "Bateaux", en: "Boats", icon: "boat", q: "Boat" },
      { key: "churches", fr: "Églises & Temples", en: "Churches & Temples", icon: "library", q: "Church Temple" },
      { key: "country_clubs", fr: "Clubs & Golf", en: "Country Clubs & Golf", icon: "trophy", q: "Country Club Golf" },
      { key: "farms_barns", fr: "Fermes & Granges", en: "Farms & Barns", icon: "leaf", q: "Farm Barn" },
      { key: "gardens", fr: "Jardins", en: "Gardens", icon: "flower", q: "Garden" },
      { key: "historic", fr: "Domaines historiques", en: "Historic Estates & Mansions", icon: "library", q: "Historic Mansion" },
      { key: "hotels", fr: "Hôtels, Auberges & Resorts", en: "Hotels, Inns & Resorts", icon: "bed", q: "Hotel Resort" },
      { key: "lodges", fr: "Lodges & Retraites", en: "Lodges & Retreats", icon: "home", q: "Lodge Retreat" },
      { key: "museums", fr: "Musées & Galeries", en: "Museums & Galleries", icon: "color-palette", q: "Museum Gallery" },
      { key: "parks", fr: "Parcs & Extérieur", en: "Parks & Outdoor", icon: "leaf", q: "Park Outdoor" },
      { key: "restaurants", fr: "Restaurants & Brasseries", en: "Restaurants & Breweries", icon: "restaurant", q: "Restaurant Brewery" },
      { key: "rooftops", fr: "Toits-terrasses", en: "Rooftops", icon: "business", q: "Rooftop" },
      { key: "urban", fr: "Urbain & Centre-ville", en: "Urban & Downtown", icon: "business", q: "Urban Downtown" },
      { key: "vineyards", fr: "Vignobles", en: "Vineyards & Wineries", icon: "wine", q: "Vineyard Winery" },
      { key: "zoos", fr: "Zoos", en: "Zoos", icon: "paw", q: "Zoo" },
    ],
  },
  {
    key: "vendors",
    fr: "Prestataires de Mariage",
    en: "Wedding Vendors",
    icon: "briefcase",
    subs: [
      // Photo & Video
      { key: "photographers", fr: "Photographes", en: "Photographers", icon: "camera", q: "photography" },
      { key: "photo_booth", fr: "Photo Booth", en: "Photo Booth Rentals", icon: "camera", q: "Photo Booth" },
      { key: "videographers", fr: "Vidéographes", en: "Videographers", icon: "videocam", q: "Video" },
      // Entertainment
      { key: "dj", fr: "DJ", en: "DJ", icon: "musical-notes", q: "dj" },
      { key: "band", fr: "Groupe & Musique live", en: "Band & Live Music", icon: "musical-notes", q: "Band Live Music" },
      { key: "entertainment", fr: "Divertissement", en: "Entertainment", icon: "happy", q: "Entertainment" },
      { key: "dance_lessons", fr: "Cours de danse", en: "Dance Lessons", icon: "body", q: "Dance" },
      // Decor & Details
      { key: "decorations", fr: "Décoration & Éclairage", en: "Decorations & Lighting", icon: "flower", q: "decoration" },
      { key: "event_rentals", fr: "Location événementielle", en: "Event Rentals", icon: "cube", q: "Rental" },
      { key: "essentials", fr: "Essentiels de mariage", en: "Wedding Essentials", icon: "heart", q: "Essentials" },
      // Planning
      { key: "wedding_planners", fr: "Wedding planners", en: "Wedding Planners", icon: "calendar", q: "Planner" },
      { key: "masters_of_ceremony", fr: "Maître de cérémonie", en: "Masters of Ceremonies", icon: "mic", q: "Master Ceremony" },
      { key: "officiants", fr: "Officiants", en: "Officiants", icon: "ribbon", q: "Officiant" },
      // Food
      { key: "flowers", fr: "Fleurs", en: "Flowers", icon: "flower", q: "Flower" },
      { key: "cakes", fr: "Gâteaux & Desserts", en: "Cakes & Desserts", icon: "ice-cream", q: "Cake Dessert" },
      { key: "bar_services", fr: "Bar & Boissons", en: "Bar Services & Beverages", icon: "wine", q: "Bar Beverage" },
      { key: "catering", fr: "Traiteur", en: "Catering", icon: "restaurant", q: "catering" },
      // Logistics
      { key: "transportation", fr: "Transport", en: "Transportation", icon: "car", q: "Transport" },
      { key: "invitations", fr: "Invitations & papeterie", en: "Invitations & Paper Goods", icon: "mail", q: "Invitation Paper" },
      { key: "favors", fr: "Cadeaux invités", en: "Favors & Gifts", icon: "gift", q: "Favor Gift" },
      // Fashion
      { key: "wedding_dresses", fr: "Robes de mariée", en: "Wedding Dresses + Bridal Shops", icon: "shirt", q: "Wedding Dress Bridal" },
      { key: "rings_jewelry", fr: "Alliances & Bijoux", en: "Rings & Jewelry", icon: "diamond", q: "Ring Jewelry" },
      { key: "menswear", fr: "Costumes & Vêtements homme", en: "Menswear & Suits", icon: "shirt", q: "Suit Menswear" },
      { key: "attire", fr: "Tenues", en: "Attire", icon: "shirt", q: "Attire" },
      // Beauty
      { key: "hair_stylists", fr: "Coiffeurs & Salons", en: "Hair Stylists & Salons", icon: "cut", q: "Hair Stylist Salon" },
      { key: "makeup", fr: "Maquillage", en: "Makeup", icon: "color-palette", q: "makeup" },
      { key: "health_beauty", fr: "Santé & Beauté", en: "Health + Beauty", icon: "sparkles", q: "Health Beauty" },
      { key: "body_henna", fr: "Body & Henné", en: "Body & Henna Artists", icon: "color-palette", q: "Henna Body Art" },
      // Other
      { key: "rehearsal_dinner", fr: "Dîner de répétition", en: "Rehearsal Dinner", icon: "restaurant", q: "Rehearsal Dinner" },
      { key: "bridal_showers", fr: "Enterrement de vie", en: "Bridal Showers", icon: "balloon", q: "Bridal Shower" },
      { key: "honeymoon", fr: "Lune de miel & Agences", en: "Honeymoon & Travel Agents", icon: "airplane", q: "Honeymoon Travel" },
      { key: "alterations", fr: "Retouches & Préservation", en: "Alterations & Preservation", icon: "construct", q: "Alteration Preservation" },
      { key: "calligraphers", fr: "Calligraphes", en: "Calligraphers", icon: "pencil", q: "Calligrapher" },
      { key: "registry", fr: "Listes de mariage", en: "Registry Services", icon: "list", q: "Registry" },
      { key: "service_staff", fr: "Personnel de service", en: "Service Staff", icon: "people", q: "Service Staff" },
      { key: "unique_services", fr: "Services uniques", en: "Unique Services", icon: "star", q: "Unique Service" },
    ],
  },
];
