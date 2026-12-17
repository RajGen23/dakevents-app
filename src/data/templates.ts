// Invitation template catalog.
// Each template is a self-contained HTML string with {{placeholders}}.
// 7 categories × ~4-6 designs each = ~32 templates.
// First 2 templates of each category are FREE; the rest require the 1 000 FCFA premium unlock.

export type TemplateCategory =
  | "wedding"
  | "save_the_date"
  | "birthday"
  | "dinner"
  | "engagement"
  | "baby_shower"
  | "welcome_sign";

export type TemplateField = {
  key: string;
  label_fr: string;
  label_en: string;
  default: string;
  multiline?: boolean;
  type?: "text" | "image"; // image fields use the image picker
};

// Decorative pattern presets that can be overlaid on any template.
// Selected via the editor's pattern picker; applied as a CSS background
// behind the card via {{pattern_overlay}}.
export type PatternPreset = {
  key: string;
  name_fr: string;
  name_en: string;
  // CSS for the .pattern-overlay layer
  css: string;
};

export const PATTERN_PRESETS: PatternPreset[] = [
  { key: "none", name_fr: "Aucun", name_en: "None", css: "background:transparent;" },
  { key: "floral", name_fr: "Floral", name_en: "Floral",
    css: `background-image: radial-gradient(circle at 10% 20%, #f9a8d4 0 6px, transparent 7px),
                          radial-gradient(circle at 90% 30%, #fbcfe8 0 5px, transparent 6px),
                          radial-gradient(circle at 30% 90%, #f9a8d4 0 4px, transparent 5px),
                          radial-gradient(circle at 75% 85%, #fce7f3 0 7px, transparent 8px);
          background-size: 100% 100%; opacity:0.7;`,
  },
  { key: "geometric", name_fr: "Géométrique", name_en: "Geometric",
    css: `background-image: repeating-linear-gradient(45deg, #fce7f3 0 8px, transparent 8px 16px),
                          repeating-linear-gradient(-45deg, #fce7f3 0 8px, transparent 8px 16px);
          opacity:0.4;`,
  },
  { key: "kente", name_fr: "Pagne Kente", name_en: "Kente Cloth",
    css: `background: repeating-linear-gradient(0deg, #fde68a 0 12px, #16a34a 12px 18px, #dc2626 18px 24px, #1e3a8a 24px 30px),
                      repeating-linear-gradient(90deg, transparent 0 28px, rgba(0,0,0,0.12) 28px 32px);
          opacity:0.55;`,
  },
  { key: "bogolan", name_fr: "Bogolan", name_en: "Bogolan (Mud Cloth)",
    css: `background-color: #f5deb3;
          background-image: radial-gradient(#4b2e16 1px, transparent 1px),
                            radial-gradient(#4b2e16 1px, #f5deb3 1px);
          background-size: 22px 22px; background-position: 0 0, 11px 11px;
          opacity:0.45;`,
  },
  { key: "adinkra", name_fr: "Adinkra", name_en: "Adinkra Symbols",
    css: `background-image: radial-gradient(circle, #92400e 8%, transparent 9%),
                            radial-gradient(circle, #92400e 8%, transparent 9%);
          background-size: 60px 60px; background-position: 0 0, 30px 30px;
          opacity:0.25;`,
  },
  { key: "wax", name_fr: "Wax Africain", name_en: "African Wax",
    css: `background-image: repeating-radial-gradient(circle at 20px 20px, #ea580c 0 4px, transparent 4px 12px),
                            repeating-linear-gradient(45deg, #fed7aa 0 6px, transparent 6px 12px);
          opacity:0.5;`,
  },
];

const PATTERN_OVERLAY_SLOT = `<div class="pattern-overlay" style="position:absolute;inset:0;pointer-events:none;{{pattern_css}}"></div>`;

export type InvitationTemplate = {
  id: string;
  category: TemplateCategory;
  name_fr: string;
  name_en: string;
  thumbnail: string; // Unsplash preview image
  is_premium: boolean;
  fields: TemplateField[];
  html: string; // Renders with placeholders substituted in
};

export const CATEGORY_META: Record<TemplateCategory, { fr: string; en: string; icon: string; color: string }> = {
  wedding:       { fr: "Mariage",        en: "Wedding",       icon: "heart",            color: "#D6577A" },
  save_the_date: { fr: "Save the Date",  en: "Save the Date", icon: "calendar",         color: "#A347B5" },
  birthday:      { fr: "Anniversaire",   en: "Birthday",      icon: "gift",             color: "#F59E0B" },
  dinner:        { fr: "Dîner",          en: "Dinner Party",  icon: "restaurant",       color: "#0EA5E9" },
  engagement:    { fr: "Fiançailles",    en: "Engagement",    icon: "diamond",          color: "#EC4899" },
  baby_shower:   { fr: "Baby Shower",    en: "Baby Shower",   icon: "balloon",          color: "#10B981" },
  welcome_sign:  { fr: "Bienvenue",      en: "Welcome Sign",  icon: "ribbon",           color: "#8B5CF6" },
};

// Common base styles for all templates
const baseCSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Cormorant+Garamond:ital@0;1&family=Great+Vibes&family=Cinzel:wght@400;700&family=Poppins:wght@300;400;600&family=Dancing+Script:wght@400;700&display=swap');
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Poppins', sans-serif; padding: 0; }
.card { width: 100%; max-width: 600px; margin: 0 auto; min-height: 800px; position: relative; overflow: hidden; }
.serif { font-family: 'Playfair Display', serif; }
.script { font-family: 'Great Vibes', cursive; }
.cormorant { font-family: 'Cormorant Garamond', serif; }
.cinzel { font-family: 'Cinzel', serif; letter-spacing: 4px; }
.dancing { font-family: 'Dancing Script', cursive; }
.center { text-align: center; }
hr { border: none; border-top: 1px solid currentColor; width: 50%; margin: 20px auto; opacity: 0.5; }
`;

const tmpl = (body: string) => `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><style>${baseCSS}</style></head><body>${body}</body></html>`;

// Standard couple fields
const COUPLE_FIELDS: TemplateField[] = [
  { key: "bride", label_fr: "Mariée", label_en: "Bride", default: "Aïcha" },
  { key: "groom", label_fr: "Marié", label_en: "Groom", default: "Kwame" },
  { key: "date", label_fr: "Date", label_en: "Date", default: "15 février 2027" },
  { key: "time", label_fr: "Heure", label_en: "Time", default: "16h00" },
  { key: "venue", label_fr: "Lieu", label_en: "Venue", default: "Villa Belle Étoile, Abidjan" },
  { key: "message", label_fr: "Message", label_en: "Message", default: "Avec joie, nous vous invitons à célébrer notre union.", multiline: true },
  { key: "photo", label_fr: "Votre photo (optionnel)", label_en: "Your photo (optional)", default: "", type: "image" },
];

const BIRTHDAY_FIELDS: TemplateField[] = [
  { key: "name", label_fr: "Nom", label_en: "Name", default: "Sarah" },
  { key: "age", label_fr: "Âge", label_en: "Age", default: "30" },
  { key: "date", label_fr: "Date", label_en: "Date", default: "12 mars 2027" },
  { key: "time", label_fr: "Heure", label_en: "Time", default: "20h00" },
  { key: "venue", label_fr: "Lieu", label_en: "Venue", default: "Café Lounge, Cocody" },
  { key: "message", label_fr: "Message", label_en: "Message", default: "Venez fêter mon anniversaire !", multiline: true },
  { key: "photo", label_fr: "Votre photo (optionnel)", label_en: "Your photo (optional)", default: "", type: "image" },
];

const DINNER_FIELDS: TemplateField[] = [
  { key: "host", label_fr: "Hôte", label_en: "Host", default: "Famille Koffi" },
  { key: "date", label_fr: "Date", label_en: "Date", default: "20 mars 2027" },
  { key: "time", label_fr: "Heure", label_en: "Time", default: "19h30" },
  { key: "venue", label_fr: "Adresse", label_en: "Address", default: "10 rue des Acacias, Cocody" },
  { key: "rsvp", label_fr: "RSVP avant", label_en: "RSVP by", default: "10 mars" },
  { key: "message", label_fr: "Message", label_en: "Message", default: "Vous êtes cordialement invité(e) à dîner.", multiline: true },
];

const BABY_FIELDS: TemplateField[] = [
  { key: "mother", label_fr: "Future maman", label_en: "Mother-to-be", default: "Aïcha" },
  { key: "date", label_fr: "Date", label_en: "Date", default: "5 avril 2027" },
  { key: "time", label_fr: "Heure", label_en: "Time", default: "15h00" },
  { key: "venue", label_fr: "Lieu", label_en: "Venue", default: "Maison Koffi" },
  { key: "message", label_fr: "Message", label_en: "Message", default: "Célébrons ensemble l'arrivée de bébé !", multiline: true },
];

const WELCOME_FIELDS: TemplateField[] = [
  { key: "bride", label_fr: "Mariée", label_en: "Bride", default: "Aïcha" },
  { key: "groom", label_fr: "Marié", label_en: "Groom", default: "Kwame" },
  { key: "date", label_fr: "Date", label_en: "Date", default: "15 février 2027" },
];

// Couple fields with optional photo upload
const COUPLE_FIELDS_PHOTO: TemplateField[] = [
  { key: "bride", label_fr: "Mariée", label_en: "Bride", default: "Aïcha" },
  { key: "groom", label_fr: "Marié", label_en: "Groom", default: "Kwame" },
  { key: "date", label_fr: "Date", label_en: "Date", default: "15 février 2027" },
  { key: "time", label_fr: "Heure", label_en: "Time", default: "16h00" },
  { key: "venue", label_fr: "Lieu", label_en: "Venue", default: "Villa Belle Étoile, Abidjan" },
  { key: "message", label_fr: "Message", label_en: "Message", default: "Avec joie, nous vous invitons à célébrer notre union.", multiline: true },
  { key: "photo", label_fr: "Votre photo", label_en: "Your photo", default: "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=600&q=70", type: "image" },
];

export const TEMPLATES: InvitationTemplate[] = [
  // ────────── WEDDING (6) ──────────
  {
    id: "w-elegant-rose",
    category: "wedding",
    name_fr: "Rose Élégante",
    name_en: "Elegant Rose",
    thumbnail: "https://images.unsplash.com/photo-1519741497674-611481863552?w=600&q=70",
    is_premium: false,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(180deg,#fff5f7,#fce0e8);padding:60px 40px;border:8px double #D6577A;">
      <p class="cinzel center" style="color:#8a3a52;font-size:11px;">~ INVITATION ~</p>
      <h1 class="script center" style="color:#D6577A;font-size:68px;margin:30px 0 10px;">{{bride}}</h1>
      <p class="serif center" style="color:#8a3a52;font-style:italic;font-size:20px;">&amp;</p>
      <h1 class="script center" style="color:#D6577A;font-size:68px;margin:10px 0 30px;">{{groom}}</h1>
      {{photo_block}}
      <hr style="color:#D6577A"/>
      <p class="center cormorant" style="font-size:18px;color:#1F1A1B;">{{message}}</p>
      <div class="center" style="margin-top:40px;font-family:'Cinzel',serif;color:#1F1A1B;">
        <p style="font-size:14px;letter-spacing:3px;">{{date}}</p>
        <p style="font-size:12px;letter-spacing:2px;margin-top:6px;opacity:0.7;">{{time}} · {{venue}}</p>
      </div>
    </div>`),
  },
  {
    id: "w-minimal-gold",
    category: "wedding",
    name_fr: "Minimaliste Or",
    name_en: "Minimal Gold",
    thumbnail: "https://images.unsplash.com/photo-1606800052052-a08af7148866?w=600&q=70",
    is_premium: false,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:#fffdf9;padding:80px 50px;border-top:6px solid #C9A961;border-bottom:6px solid #C9A961;">
      <p class="cinzel center" style="color:#C9A961;font-size:10px;">SAVE THE DATE</p>
      <h1 class="serif center" style="color:#1F1A1B;font-size:48px;margin:50px 0 12px;font-weight:400;letter-spacing:-1px;">{{bride}}</h1>
      <p class="dancing center" style="color:#C9A961;font-size:32px;">and</p>
      <h1 class="serif center" style="color:#1F1A1B;font-size:48px;margin:12px 0 50px;font-weight:400;letter-spacing:-1px;">{{groom}}</h1>
      {{photo_block}}
      <p class="center cormorant" style="font-size:18px;color:#444;font-style:italic;line-height:1.6;">{{message}}</p>
      <div class="center" style="margin-top:60px;">
        <p class="cinzel" style="font-size:13px;color:#C9A961;letter-spacing:3px;">{{date}}</p>
        <p style="font-size:11px;color:#888;margin-top:8px;letter-spacing:2px;">{{time}}  ·  {{venue}}</p>
      </div>
    </div>`),
  },
  {
    id: "w-botanical",
    category: "wedding",
    name_fr: "Botanique Verdoyante",
    name_en: "Botanical Greenery",
    thumbnail: "https://images.unsplash.com/photo-1597157639073-69284dc0fdaf?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(180deg,#f3f7f0,#e2efe1);padding:60px 40px;">
      <div style="border:2px solid #5a7c50;padding:50px 30px;">
        <p class="cinzel center" style="color:#5a7c50;font-size:11px;letter-spacing:4px;">— VOUS ÊTES INVITÉ —</p>
        <h1 class="script center" style="color:#3d5b35;font-size:62px;margin:40px 0 0;">{{bride}}</h1>
        <p class="serif center" style="color:#5a7c50;font-size:22px;font-style:italic;">&amp;</p>
        <h1 class="script center" style="color:#3d5b35;font-size:62px;">{{groom}}</h1>
        {{photo_block}}
        <hr style="color:#5a7c50"/>
        <p class="center cormorant" style="font-size:17px;color:#3d3d3d;font-style:italic;">{{message}}</p>
        <p class="center cinzel" style="font-size:13px;color:#5a7c50;margin-top:30px;letter-spacing:3px;">{{date}}  ·  {{time}}</p>
        <p class="center" style="font-size:12px;color:#666;margin-top:6px;font-family:'Poppins'">{{venue}}</p>
      </div>
    </div>`),
  },
  {
    id: "w-royal-burgundy",
    category: "wedding",
    name_fr: "Royal Bourgogne",
    name_en: "Royal Burgundy",
    thumbnail: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:#5e1832;padding:60px 40px;color:#f4d3a1;">
      <p class="cinzel center" style="font-size:11px;letter-spacing:5px;opacity:0.8;">~ INVITATION ROYALE ~</p>
      <h1 class="script center" style="color:#f4d3a1;font-size:64px;margin:40px 0 0;">{{bride}}</h1>
      <p class="cormorant center" style="font-size:22px;font-style:italic;color:#fff;">~ &amp; ~</p>
      <h1 class="script center" style="color:#f4d3a1;font-size:64px;">{{groom}}</h1>
      {{photo_block}}
      <div style="height:2px;background:#f4d3a1;width:30%;margin:30px auto;"></div>
      <p class="center cormorant" style="font-size:17px;font-style:italic;color:#fff;line-height:1.7;">{{message}}</p>
      <div class="center" style="margin-top:40px;">
        <p class="cinzel" style="font-size:14px;color:#f4d3a1;letter-spacing:4px;">{{date}}</p>
        <p style="font-size:12px;color:#fff;margin-top:8px;opacity:0.85;letter-spacing:1.5px;">{{time}} · {{venue}}</p>
      </div>
    </div>`),
  },
  {
    id: "w-african-print",
    category: "wedding",
    name_fr: "Pagne Africain",
    name_en: "African Print",
    thumbnail: "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:#fef3c7;padding:0;">
      <div style="background:linear-gradient(135deg,#d97706 0%,#dc2626 50%,#92400e 100%);padding:30px;text-align:center;color:#fef3c7;">
        <p class="cinzel" style="font-size:11px;letter-spacing:4px;">— VOUS ÊTES INVITÉS —</p>
      </div>
      <div style="padding:50px 35px;background:#fef3c7;">
        <h1 class="script center" style="color:#92400e;font-size:60px;margin-bottom:6px;">{{bride}}</h1>
        <p class="serif center" style="color:#d97706;font-size:20px;font-style:italic;">&amp;</p>
        <h1 class="script center" style="color:#92400e;font-size:60px;margin-top:6px;">{{groom}}</h1>
        {{photo_block}}
        <hr style="color:#d97706"/>
        <p class="center cormorant" style="font-size:17px;color:#5b3a1a;line-height:1.7;">{{message}}</p>
        <p class="center cinzel" style="font-size:13px;color:#92400e;margin-top:25px;letter-spacing:3px;">{{date}} · {{time}}</p>
        <p class="center" style="font-size:11px;color:#7c4a0e;margin-top:6px;">{{venue}}</p>
      </div>
      <div style="background:linear-gradient(135deg,#92400e 0%,#dc2626 50%,#d97706 100%);height:30px;"></div>
    </div>`),
  },
  {
    id: "w-watercolor-blush",
    category: "wedding",
    name_fr: "Aquarelle Blush",
    name_en: "Watercolor Blush",
    thumbnail: "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:radial-gradient(ellipse at top,#fce7f3,#fff5f7 70%);padding:80px 40px;">
      <p class="dancing center" style="color:#be185d;font-size:30px;">together with their families</p>
      <h1 class="serif center" style="color:#831843;font-size:54px;margin:30px 0 4px;font-weight:400;">{{bride}}</h1>
      <p class="dancing center" style="color:#be185d;font-size:36px;">&amp;</p>
      <h1 class="serif center" style="color:#831843;font-size:54px;margin:4px 0 30px;font-weight:400;">{{groom}}</h1>
      {{photo_block}}
      <p class="center cormorant" style="font-size:17px;color:#831843;font-style:italic;">{{message}}</p>
      <hr style="color:#be185d;margin-top:30px;"/>
      <p class="cinzel center" style="font-size:14px;color:#831843;letter-spacing:4px;">{{date}}</p>
      <p class="center" style="font-size:12px;color:#9d174d;margin-top:6px;letter-spacing:1px;">{{time}} · {{venue}}</p>
    </div>`),
  },

  // ────────── SAVE THE DATE (4) ──────────
  {
    id: "std-modern",
    category: "save_the_date",
    name_fr: "Moderne",
    name_en: "Modern",
    thumbnail: "https://images.unsplash.com/photo-1469371670807-013ccf25f16a?w=600&q=70",
    is_premium: false,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:#0f172a;color:#fff;padding:80px 50px;text-align:center;">
      <p class="cinzel" style="font-size:11px;letter-spacing:6px;color:#fbbf24;">SAVE THE DATE</p>
      <h1 class="serif" style="font-size:54px;margin-top:50px;line-height:1.1;font-weight:400;">{{bride}}<br/><span style="color:#fbbf24;font-size:32px;font-style:italic;">and</span><br/>{{groom}}</h1>
      <div style="margin-top:50px;font-family:'Cinzel',serif;letter-spacing:3px;">
        <p style="font-size:36px;color:#fbbf24;">{{date}}</p>
        <p style="font-size:12px;margin-top:12px;opacity:0.8;">{{venue}}</p>
      </div>
    </div>`),
  },
  {
    id: "std-floral",
    category: "save_the_date",
    name_fr: "Floral Pastel",
    name_en: "Floral Pastel",
    thumbnail: "https://images.unsplash.com/photo-1490723286627-4b66e6b2882a?w=600&q=70",
    is_premium: false,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(135deg,#fce7f3,#dbeafe);padding:70px 40px;text-align:center;">
      <p class="dancing" style="color:#9d174d;font-size:36px;">save the date</p>
      <h1 class="serif" style="color:#1e3a8a;font-size:46px;margin-top:30px;font-weight:400;">{{bride}} &amp; {{groom}}</h1>
      <p class="dancing" style="color:#1e40af;font-size:60px;margin-top:30px;">{{date}}</p>
      <p style="color:#3730a3;font-size:12px;margin-top:14px;letter-spacing:2px;">{{venue}}</p>
      <p style="color:#475569;font-size:11px;margin-top:30px;font-style:italic;">Invitation à suivre</p>
    </div>`),
  },
  {
    id: "std-photo-overlay",
    category: "save_the_date",
    name_fr: "Photo en Fond",
    name_en: "Photo Overlay",
    thumbnail: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:url('https://images.unsplash.com/photo-1519741497674-611481863552?w=1000&q=80') center/cover;position:relative;">
      <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0.1) 0%,rgba(0,0,0,0.7) 100%);"></div>
      <div style="position:relative;padding:60px 40px 80px;text-align:center;color:#fff;min-height:780px;display:flex;flex-direction:column;justify-content:flex-end;">
        <p class="cinzel" style="font-size:11px;letter-spacing:5px;opacity:0.9;">SAVE OUR DATE</p>
        <h1 class="script" style="font-size:60px;margin:18px 0 6px;">{{bride}} &amp; {{groom}}</h1>
        <p class="cinzel" style="font-size:18px;letter-spacing:4px;margin-top:10px;">{{date}}</p>
        <p style="font-size:13px;opacity:0.9;margin-top:8px;">{{venue}}</p>
      </div>
    </div>`),
  },
  {
    id: "std-monogram",
    category: "save_the_date",
    name_fr: "Monogramme Doré",
    name_en: "Gold Monogram",
    thumbnail: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:#fdfaf3;padding:60px 40px;text-align:center;">
      <div style="border:3px solid #b8860b;padding:60px 30px;">
        <div style="display:inline-block;width:90px;height:90px;border:2px solid #b8860b;border-radius:50%;line-height:88px;font-size:38px;font-family:'Playfair Display',serif;color:#b8860b;">A&amp;K</div>
        <p class="cinzel" style="font-size:11px;letter-spacing:5px;color:#b8860b;margin-top:30px;">SAVE THE DATE</p>
        <h1 class="serif" style="font-size:44px;color:#1F1A1B;margin-top:20px;font-weight:400;">{{bride}}<br/><span style="color:#b8860b;">&amp;</span><br/>{{groom}}</h1>
        <p class="cinzel" style="font-size:14px;color:#b8860b;letter-spacing:3px;margin-top:30px;">{{date}}</p>
        <p style="font-size:12px;color:#666;margin-top:6px;">{{venue}}</p>
      </div>
    </div>`),
  },

  // ────────── BIRTHDAY (5) ──────────
  {
    id: "b-confetti",
    category: "birthday",
    name_fr: "Confetti Fête",
    name_en: "Confetti Party",
    thumbnail: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=600&q=70",
    is_premium: false,
    fields: BIRTHDAY_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(135deg,#f59e0b,#ef4444);padding:0;">
      <div style="padding:60px 40px;text-align:center;color:#fff;position:relative;">
        <p class="cinzel" style="font-size:11px;letter-spacing:5px;">— YOU'RE INVITED —</p>
        <p class="dancing" style="font-size:44px;margin-top:20px;">It's a Party!</p>
        <h1 class="serif" style="font-size:80px;margin:30px 0;font-weight:700;line-height:1;">{{age}}</h1>
        <p class="script" style="font-size:54px;">{{name}}</p>
        <hr style="border-color:#fff;opacity:0.5"/>
        <p class="cormorant" style="font-size:18px;font-style:italic;">{{message}}</p>
        <p style="margin-top:30px;font-size:14px;font-weight:600;">{{date}} · {{time}}</p>
        <p style="margin-top:6px;font-size:12px;opacity:0.9;">{{venue}}</p>
      </div>
    </div>`),
  },
  {
    id: "b-balloons",
    category: "birthday",
    name_fr: "Ballons Joyeux",
    name_en: "Happy Balloons",
    thumbnail: "https://images.unsplash.com/photo-1464347744102-11db6282f854?w=600&q=70",
    is_premium: false,
    fields: BIRTHDAY_FIELDS,
    html: tmpl(`<div class="card" style="background:#fef3c7;padding:0;">
      <div style="background:repeating-linear-gradient(45deg,#fbbf24,#fbbf24 20px,#fde68a 20px,#fde68a 40px);height:80px;"></div>
      <div style="padding:50px 35px;text-align:center;">
        <p class="dancing" style="color:#dc2626;font-size:44px;">Happy Birthday</p>
        <h1 class="serif" style="color:#92400e;font-size:60px;margin:20px 0;font-weight:700;">{{name}}</h1>
        <p style="font-size:14px;color:#7c2d12;letter-spacing:3px;">CELEBRATING {{age}} YEARS</p>
        <hr style="color:#dc2626;margin-top:20px;"/>
        <p class="cormorant" style="font-size:17px;color:#7c2d12;font-style:italic;">{{message}}</p>
        <p style="font-size:14px;color:#92400e;margin-top:25px;font-weight:600;">{{date}} · {{time}}</p>
        <p style="font-size:12px;color:#7c2d12;margin-top:4px;">{{venue}}</p>
      </div>
      <div style="background:repeating-linear-gradient(45deg,#fbbf24,#fbbf24 20px,#fde68a 20px,#fde68a 40px);height:30px;"></div>
    </div>`),
  },
  {
    id: "b-elegant-noir",
    category: "birthday",
    name_fr: "Élégance Noire",
    name_en: "Black Elegance",
    thumbnail: "https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=600&q=70",
    is_premium: true,
    fields: BIRTHDAY_FIELDS,
    html: tmpl(`<div class="card" style="background:#000;padding:60px 40px;text-align:center;color:#fff;">
      <p class="cinzel" style="font-size:11px;color:#fbbf24;letter-spacing:6px;">ÉLÉGANCE</p>
      <h1 class="script" style="font-size:64px;color:#fbbf24;margin:30px 0 10px;">{{name}}</h1>
      <p class="serif" style="font-size:18px;font-style:italic;color:#aaa;">— turns —</p>
      <h1 class="serif" style="font-size:80px;color:#fbbf24;font-weight:700;margin:10px 0;">{{age}}</h1>
      <hr style="border-color:#fbbf24"/>
      <p class="cormorant" style="font-size:17px;color:#ddd;font-style:italic;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;color:#fbbf24;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="font-size:12px;color:#888;margin-top:6px;">{{venue}}</p>
    </div>`),
  },
  {
    id: "b-pastel",
    category: "birthday",
    name_fr: "Pastel Doux",
    name_en: "Soft Pastel",
    thumbnail: "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=600&q=70",
    is_premium: true,
    fields: BIRTHDAY_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(135deg,#fce7f3,#dbeafe,#fce7f3);padding:70px 40px;text-align:center;">
      <p class="dancing" style="color:#be185d;font-size:36px;">You're Invited</p>
      <h1 class="serif" style="font-size:56px;color:#1e3a8a;margin-top:30px;font-weight:400;">{{name}}'s {{age}}<sup style="font-size:24px;">th</sup></h1>
      <p class="dancing" style="color:#be185d;font-size:32px;margin-top:6px;">Birthday Bash</p>
      <p class="cormorant" style="font-size:17px;color:#3730a3;font-style:italic;margin-top:30px;">{{message}}</p>
      <p style="font-size:14px;color:#1e40af;letter-spacing:2px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="font-size:12px;color:#3730a3;margin-top:4px;">{{venue}}</p>
    </div>`),
  },
  {
    id: "b-tropical",
    category: "birthday",
    name_fr: "Tropical Vibes",
    name_en: "Tropical Vibes",
    thumbnail: "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=600&q=70",
    is_premium: true,
    fields: BIRTHDAY_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(135deg,#10b981,#f59e0b);padding:0;">
      <div style="padding:60px 40px;text-align:center;color:#fff;">
        <p class="dancing" style="font-size:38px;">Aloha!</p>
        <h1 class="serif" style="font-size:56px;margin-top:30px;font-weight:700;">{{name}}</h1>
        <p style="font-size:14px;letter-spacing:4px;margin-top:10px;">TURNS {{age}}</p>
        <hr style="border-color:#fff;opacity:0.7"/>
        <p class="cormorant" style="font-size:17px;font-style:italic;">{{message}}</p>
        <p style="font-size:14px;font-weight:600;margin-top:30px;">{{date}} · {{time}}</p>
        <p style="font-size:12px;opacity:0.9;margin-top:6px;">{{venue}}</p>
      </div>
    </div>`),
  },

  // ────────── DINNER (4) ──────────
  {
    id: "d-classic",
    category: "dinner",
    name_fr: "Dîner Classique",
    name_en: "Classic Dinner",
    thumbnail: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=70",
    is_premium: false,
    fields: DINNER_FIELDS,
    html: tmpl(`<div class="card" style="background:#fffaf0;padding:60px 50px;text-align:center;">
      <p class="cinzel" style="color:#0c4a6e;font-size:11px;letter-spacing:5px;">— INVITATION —</p>
      <h1 class="script" style="color:#0c4a6e;font-size:60px;margin-top:30px;">Dinner Party</h1>
      <p class="cormorant" style="font-size:18px;color:#1e3a8a;font-style:italic;margin-top:20px;">hosted by</p>
      <h2 class="serif" style="font-size:32px;color:#1e3a8a;margin-top:10px;font-weight:400;">{{host}}</h2>
      <hr style="color:#0c4a6e"/>
      <p class="cormorant" style="font-size:17px;color:#0c4a6e;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;color:#0c4a6e;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="font-size:13px;color:#1e3a8a;margin-top:10px;">{{venue}}</p>
      <p style="font-size:11px;color:#0c4a6e;margin-top:20px;opacity:0.7;">RSVP: {{rsvp}}</p>
    </div>`),
  },
  {
    id: "d-rustic",
    category: "dinner",
    name_fr: "Dîner Rustique",
    name_en: "Rustic Supper",
    thumbnail: "https://images.unsplash.com/photo-1551218808-94e220e084d2?w=600&q=70",
    is_premium: false,
    fields: DINNER_FIELDS,
    html: tmpl(`<div class="card" style="background:#fef3c7;padding:60px 40px;text-align:center;border:3px dashed #92400e;">
      <p class="dancing" style="color:#92400e;font-size:38px;">A Cozy Dinner</p>
      <h2 class="serif" style="color:#92400e;font-size:30px;margin-top:20px;font-weight:400;font-style:italic;">hosted by {{host}}</h2>
      <hr style="color:#92400e"/>
      <p class="cormorant" style="font-size:17px;color:#7c2d12;font-style:italic;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;color:#92400e;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="font-size:13px;color:#7c2d12;margin-top:10px;">{{venue}}</p>
      <p style="font-size:11px;color:#92400e;margin-top:20px;opacity:0.7;">RSVP avant {{rsvp}}</p>
    </div>`),
  },
  {
    id: "d-formal-noir",
    category: "dinner",
    name_fr: "Dîner Formel",
    name_en: "Black Tie Dinner",
    thumbnail: "https://images.unsplash.com/photo-1530062845289-9109b2c9c868?w=600&q=70",
    is_premium: true,
    fields: DINNER_FIELDS,
    html: tmpl(`<div class="card" style="background:#1a1a1a;padding:60px 40px;text-align:center;color:#fff;">
      <div style="border:1px solid #b8860b;padding:50px 30px;">
        <p class="cinzel" style="color:#b8860b;font-size:11px;letter-spacing:6px;">— BLACK TIE —</p>
        <h1 class="serif" style="color:#b8860b;font-size:48px;margin-top:30px;font-weight:400;font-style:italic;">An Evening</h1>
        <p class="serif" style="color:#fff;font-size:24px;font-style:italic;">with</p>
        <h2 class="serif" style="color:#b8860b;font-size:38px;margin-top:10px;font-weight:400;">{{host}}</h2>
        <hr style="color:#b8860b"/>
        <p class="cormorant" style="font-size:17px;color:#ddd;font-style:italic;">{{message}}</p>
        <p class="cinzel" style="font-size:13px;color:#b8860b;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
        <p style="font-size:12px;color:#aaa;margin-top:8px;">{{venue}}</p>
        <p style="font-size:11px;color:#b8860b;margin-top:18px;letter-spacing:2px;">R.S.V.P. {{rsvp}}</p>
      </div>
    </div>`),
  },
  {
    id: "d-spring",
    category: "dinner",
    name_fr: "Dîner Printanier",
    name_en: "Spring Dinner",
    thumbnail: "https://images.unsplash.com/photo-1493612276216-ee3925520721?w=600&q=70",
    is_premium: true,
    fields: DINNER_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(180deg,#ecfccb,#fef9c3);padding:60px 40px;text-align:center;">
      <p class="dancing" style="color:#365314;font-size:42px;">Garden Dinner</p>
      <h2 class="serif" style="color:#365314;font-size:30px;margin-top:20px;font-weight:400;">at {{host}}</h2>
      <hr style="color:#65a30d"/>
      <p class="cormorant" style="font-size:17px;color:#3f6212;font-style:italic;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;color:#365314;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="font-size:12px;color:#4d7c0f;margin-top:8px;">{{venue}}</p>
      <p style="font-size:11px;color:#365314;margin-top:20px;opacity:0.7;">RSVP: {{rsvp}}</p>
    </div>`),
  },

  // ────────── ENGAGEMENT (4) ──────────
  {
    id: "e-diamond",
    category: "engagement",
    name_fr: "Diamant Brillant",
    name_en: "Diamond Sparkle",
    thumbnail: "https://images.unsplash.com/photo-1518882570152-4be9d6f02a23?w=600&q=70",
    is_premium: false,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(135deg,#dbeafe,#f3e8ff);padding:70px 40px;text-align:center;">
      <p style="font-size:60px;">💎</p>
      <p class="dancing" style="color:#7c3aed;font-size:36px;margin-top:20px;">She said yes!</p>
      <h1 class="script" style="color:#5b21b6;font-size:56px;margin-top:20px;">{{bride}} &amp; {{groom}}</h1>
      <hr style="color:#7c3aed"/>
      <p class="cormorant" style="font-size:17px;color:#5b21b6;font-style:italic;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;color:#5b21b6;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="font-size:12px;color:#7c3aed;margin-top:6px;">{{venue}}</p>
    </div>`),
  },
  {
    id: "e-romance",
    category: "engagement",
    name_fr: "Romance Rose",
    name_en: "Pink Romance",
    thumbnail: "https://images.unsplash.com/photo-1494774157365-9e04c6720e47?w=600&q=70",
    is_premium: false,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:#fce7f3;padding:60px 40px;text-align:center;border:6px double #be185d;">
      <p style="font-size:48px;">💍</p>
      <p class="dancing" style="color:#be185d;font-size:38px;margin-top:10px;">Engagement</p>
      <h1 class="script" style="color:#831843;font-size:60px;margin-top:20px;">{{bride}}</h1>
      <p class="cormorant" style="color:#be185d;font-size:22px;font-style:italic;">&amp;</p>
      <h1 class="script" style="color:#831843;font-size:60px;">{{groom}}</h1>
      <hr style="color:#be185d"/>
      <p class="cormorant" style="font-size:17px;color:#831843;font-style:italic;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;color:#be185d;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="font-size:12px;color:#9d174d;margin-top:6px;">{{venue}}</p>
    </div>`),
  },
  {
    id: "e-sunset",
    category: "engagement",
    name_fr: "Coucher de Soleil",
    name_en: "Sunset Glow",
    thumbnail: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(180deg,#f59e0b,#dc2626,#7c2d12);padding:80px 40px;text-align:center;color:#fff;">
      <p class="cinzel" style="font-size:11px;letter-spacing:5px;opacity:0.9;">~ ENGAGEMENT ~</p>
      <h1 class="script" style="font-size:64px;margin-top:30px;">{{bride}}</h1>
      <p class="cormorant" style="font-size:24px;font-style:italic;">&amp;</p>
      <h1 class="script" style="font-size:64px;">{{groom}}</h1>
      <hr style="border-color:#fff;opacity:0.6"/>
      <p class="cormorant" style="font-size:17px;font-style:italic;">{{message}}</p>
      <p class="cinzel" style="font-size:14px;letter-spacing:4px;margin-top:30px;">{{date}}</p>
      <p style="font-size:12px;opacity:0.9;margin-top:6px;">{{time}} · {{venue}}</p>
    </div>`),
  },
  {
    id: "e-modern-minimal",
    category: "engagement",
    name_fr: "Moderne Minimaliste",
    name_en: "Modern Minimal",
    thumbnail: "https://images.unsplash.com/photo-1543364192-d9b6f4a96f6e?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:#fff;padding:80px 50px;text-align:center;">
      <div style="display:inline-block;padding:8px 24px;background:#1F1A1B;color:#fff;letter-spacing:5px;font-family:'Cinzel';font-size:11px;">ENGAGED</div>
      <h1 class="serif" style="font-size:54px;margin-top:50px;font-weight:400;color:#1F1A1B;line-height:1.1;">{{bride}}</h1>
      <p class="serif" style="font-size:24px;color:#a8a29e;font-style:italic;margin:10px 0;">+</p>
      <h1 class="serif" style="font-size:54px;font-weight:400;color:#1F1A1B;line-height:1.1;">{{groom}}</h1>
      <div style="height:2px;background:#1F1A1B;width:60px;margin:40px auto;"></div>
      <p class="cormorant" style="font-size:17px;color:#555;font-style:italic;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;color:#1F1A1B;letter-spacing:3px;margin-top:30px;">{{date}}</p>
      <p style="font-size:12px;color:#777;margin-top:6px;">{{time}} · {{venue}}</p>
    </div>`),
  },

  // ────────── BABY SHOWER (4) ──────────
  {
    id: "bs-cloud",
    category: "baby_shower",
    name_fr: "Petit Nuage",
    name_en: "Little Cloud",
    thumbnail: "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600&q=70",
    is_premium: false,
    fields: BABY_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(180deg,#dbeafe,#fce7f3);padding:60px 40px;text-align:center;">
      <p style="font-size:48px;">☁️ 👶</p>
      <p class="dancing" style="color:#0c4a6e;font-size:42px;margin-top:10px;">Baby Shower</p>
      <h2 class="serif" style="color:#831843;font-size:38px;margin-top:20px;font-weight:400;font-style:italic;">pour {{mother}}</h2>
      <hr style="color:#0c4a6e"/>
      <p class="cormorant" style="font-size:17px;color:#0c4a6e;font-style:italic;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;color:#0c4a6e;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="font-size:12px;color:#831843;margin-top:6px;">{{venue}}</p>
    </div>`),
  },
  {
    id: "bs-mint",
    category: "baby_shower",
    name_fr: "Vert Menthe",
    name_en: "Mint Green",
    thumbnail: "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600&q=70",
    is_premium: false,
    fields: BABY_FIELDS,
    html: tmpl(`<div class="card" style="background:#d1fae5;padding:60px 40px;text-align:center;border:3px dashed #059669;">
      <p style="font-size:50px;">🍼</p>
      <p class="dancing" style="color:#065f46;font-size:42px;">Welcome Baby</p>
      <h2 class="serif" style="color:#065f46;font-size:30px;font-weight:400;font-style:italic;margin-top:20px;">de {{mother}}</h2>
      <hr style="color:#059669"/>
      <p class="cormorant" style="font-size:17px;color:#064e3b;font-style:italic;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;color:#065f46;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="font-size:12px;color:#047857;margin-top:6px;">{{venue}}</p>
    </div>`),
  },
  {
    id: "bs-bear",
    category: "baby_shower",
    name_fr: "Petit Ours",
    name_en: "Little Bear",
    thumbnail: "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=600&q=70",
    is_premium: true,
    fields: BABY_FIELDS,
    html: tmpl(`<div class="card" style="background:#fef3c7;padding:60px 40px;text-align:center;">
      <p style="font-size:54px;">🧸</p>
      <p class="dancing" style="color:#92400e;font-size:42px;">Little Bear</p>
      <p class="cormorant" style="font-size:20px;color:#7c2d12;font-style:italic;margin-top:6px;">is on the way!</p>
      <h2 class="serif" style="color:#92400e;font-size:30px;margin-top:20px;font-weight:400;">{{mother}}'s Baby Shower</h2>
      <hr style="color:#92400e"/>
      <p class="cormorant" style="font-size:17px;color:#7c2d12;font-style:italic;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;color:#92400e;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="font-size:12px;color:#7c2d12;margin-top:6px;">{{venue}}</p>
    </div>`),
  },
  {
    id: "bs-star",
    category: "baby_shower",
    name_fr: "Petite Étoile",
    name_en: "Little Star",
    thumbnail: "https://images.unsplash.com/photo-1530983244159-d99e3e1bb29c?w=600&q=70",
    is_premium: true,
    fields: BABY_FIELDS,
    html: tmpl(`<div class="card" style="background:#1e3a8a;padding:60px 40px;text-align:center;color:#fff;">
      <p style="font-size:50px;">⭐</p>
      <p class="dancing" style="color:#fbbf24;font-size:42px;">Twinkle Twinkle</p>
      <p class="cormorant" style="font-size:20px;font-style:italic;margin-top:6px;">a little star is coming</p>
      <h2 class="serif" style="font-size:30px;margin-top:20px;font-weight:400;color:#fbbf24;">{{mother}}</h2>
      <hr style="border-color:#fbbf24"/>
      <p class="cormorant" style="font-size:17px;font-style:italic;color:#ddd;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;color:#fbbf24;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="font-size:12px;opacity:0.9;margin-top:6px;">{{venue}}</p>
    </div>`),
  },

  // ────────── WELCOME SIGN (3) ──────────
  {
    id: "ws-classic",
    category: "welcome_sign",
    name_fr: "Bienvenue Classique",
    name_en: "Classic Welcome",
    thumbnail: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=600&q=70",
    is_premium: false,
    fields: WELCOME_FIELDS,
    html: tmpl(`<div class="card" style="background:#fffaf0;padding:80px 40px;text-align:center;border:4px solid #D6577A;min-height:900px;display:flex;flex-direction:column;justify-content:center;">
      <p class="dancing" style="color:#D6577A;font-size:60px;">Welcome</p>
      <p class="cormorant" style="color:#7c2d12;font-size:20px;font-style:italic;margin-top:10px;">to the wedding of</p>
      <h1 class="serif" style="color:#D6577A;font-size:60px;margin-top:30px;font-weight:400;">{{bride}}</h1>
      <p class="serif" style="color:#7c2d12;font-size:30px;font-style:italic;margin:6px 0;">&amp;</p>
      <h1 class="serif" style="color:#D6577A;font-size:60px;font-weight:400;">{{groom}}</h1>
      <hr style="color:#D6577A;width:30%;margin:30px auto;"/>
      <p class="cinzel" style="color:#7c2d12;font-size:14px;letter-spacing:4px;">{{date}}</p>
    </div>`),
  },
  {
    id: "ws-greenery",
    category: "welcome_sign",
    name_fr: "Verdure Élégante",
    name_en: "Elegant Greenery",
    thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=600&q=70",
    is_premium: false,
    fields: WELCOME_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(180deg,#f0fdf4,#dcfce7);padding:80px 40px;text-align:center;min-height:900px;display:flex;flex-direction:column;justify-content:center;">
      <p style="font-size:42px;">🌿</p>
      <p class="dancing" style="color:#166534;font-size:64px;margin-top:10px;">Welcome</p>
      <p class="cormorant" style="color:#15803d;font-size:22px;font-style:italic;margin-top:10px;">to celebrate</p>
      <h1 class="serif" style="color:#14532d;font-size:50px;margin-top:30px;font-weight:400;">{{bride}} &amp; {{groom}}</h1>
      <hr style="color:#166534;width:40%;margin:30px auto;"/>
      <p class="cinzel" style="color:#166534;font-size:14px;letter-spacing:4px;">{{date}}</p>
    </div>`),
  },
  {
    id: "ws-luxe-noir",
    category: "welcome_sign",
    name_fr: "Luxe Noir & Or",
    name_en: "Luxe Black & Gold",
    thumbnail: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=600&q=70",
    is_premium: true,
    fields: WELCOME_FIELDS,
    html: tmpl(`<div class="card" style="background:#000;padding:80px 40px;text-align:center;color:#fff;min-height:900px;display:flex;flex-direction:column;justify-content:center;">
      <div style="border:2px solid #d4af37;padding:60px 30px;">
        <p class="cinzel" style="font-size:11px;letter-spacing:8px;color:#d4af37;">WELCOME TO THE WEDDING OF</p>
        <h1 class="script" style="color:#d4af37;font-size:64px;margin-top:50px;">{{bride}}</h1>
        <p class="cormorant" style="color:#fff;font-size:24px;font-style:italic;margin:6px 0;">&amp;</p>
        <h1 class="script" style="color:#d4af37;font-size:64px;">{{groom}}</h1>
        <div style="height:2px;background:#d4af37;width:60px;margin:30px auto;"></div>
        <p class="cinzel" style="color:#d4af37;font-size:14px;letter-spacing:4px;">{{date}}</p>
      </div>
    </div>`),
  },

  // ────────── EXTRA 10 DESIGNS ──────────
  // Wedding (+2)
  {
    id: "w-monogram-blush",
    category: "wedding",
    name_fr: "Monogramme Blush",
    name_en: "Blush Monogram",
    thumbnail: "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(180deg,#fdf2f8,#fff);padding:70px 50px;text-align:center;">
      <div style="display:inline-block;width:100px;height:100px;border-radius:50%;background:#fce7f3;line-height:96px;font-size:42px;color:#be185d;font-family:'Playfair Display',serif;border:2px solid #f9a8d4;">A&amp;K</div>
      <p class="cinzel" style="color:#9d174d;font-size:11px;letter-spacing:6px;margin-top:30px;">— ARE GETTING MARRIED —</p>
      <h1 class="script" style="color:#831843;font-size:62px;margin-top:30px;">{{bride}} <span style="color:#be185d;">&amp;</span> {{groom}}</h1>
      <hr style="color:#be185d;width:30%;margin:30px auto;"/>
      <p class="cormorant" style="color:#831843;font-style:italic;font-size:17px;">{{message}}</p>
      <p class="cinzel" style="color:#be185d;font-size:13px;letter-spacing:3px;margin-top:30px;">{{date}}</p>
      <p style="color:#9d174d;font-size:12px;margin-top:6px;">{{time}} · {{venue}}</p>
    </div>`),
  },
  {
    id: "w-art-deco",
    category: "wedding",
    name_fr: "Art Déco Doré",
    name_en: "Gold Art Deco",
    thumbnail: "https://images.unsplash.com/photo-1502635385003-ee1e6a1a742d?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:#1a1a2e;padding:50px 40px;color:#d4af37;text-align:center;">
      <div style="border:3px double #d4af37;padding:40px 25px;">
        <p style="font-size:42px;">✦</p>
        <p class="cinzel" style="font-size:11px;letter-spacing:6px;">— THE WEDDING OF —</p>
        <h1 class="serif" style="font-size:50px;margin-top:35px;font-weight:400;font-style:italic;">{{bride}}</h1>
        <p class="cinzel" style="font-size:24px;letter-spacing:8px;margin:6px 0;">AND</p>
        <h1 class="serif" style="font-size:50px;font-weight:400;font-style:italic;">{{groom}}</h1>
        <div style="height:2px;background:#d4af37;width:60px;margin:30px auto;"></div>
        <p class="cormorant" style="font-size:17px;font-style:italic;color:#fff;">{{message}}</p>
        <p class="cinzel" style="font-size:13px;letter-spacing:3px;margin-top:30px;">{{date}}</p>
        <p style="font-size:12px;color:#fff;opacity:0.85;margin-top:6px;">{{time}} · {{venue}}</p>
      </div>
    </div>`),
  },
  // Save the Date (+1)
  {
    id: "std-typography",
    category: "save_the_date",
    name_fr: "Typographie Bold",
    name_en: "Bold Typography",
    thumbnail: "https://images.unsplash.com/photo-1521986329282-0436c1f1e212?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:#fbbf24;padding:80px 40px;text-align:center;color:#000;">
      <p class="cinzel" style="font-size:14px;letter-spacing:8px;font-weight:700;">SAVE THE DATE</p>
      <h1 class="serif" style="font-size:120px;font-weight:700;line-height:0.9;margin-top:40px;letter-spacing:-4px;">{{date}}</h1>
      <div style="height:4px;background:#000;width:120px;margin:30px auto;"></div>
      <p class="serif" style="font-size:32px;font-style:italic;margin-top:20px;">{{bride}} &amp; {{groom}}</p>
      <p style="font-size:13px;letter-spacing:3px;margin-top:30px;">{{venue}}</p>
    </div>`),
  },
  // Birthday (+1)
  {
    id: "b-gold-confetti",
    category: "birthday",
    name_fr: "Confetti Or",
    name_en: "Gold Confetti",
    thumbnail: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=600&q=70",
    is_premium: true,
    fields: BIRTHDAY_FIELDS,
    html: tmpl(`<div class="card" style="background:radial-gradient(circle at 20% 20%,#fde68a 0%,#fbbf24 30%,#d97706 80%);padding:70px 40px;text-align:center;color:#7c2d12;">
      <p style="font-size:52px;">🎉</p>
      <p class="dancing" style="font-size:48px;margin-top:10px;">Cheers to</p>
      <h1 class="serif" style="font-size:110px;font-weight:700;line-height:1;margin:10px 0;">{{age}}</h1>
      <p class="script" style="color:#92400e;font-size:60px;margin-top:10px;">{{name}}</p>
      <hr style="color:#7c2d12"/>
      <p class="cormorant" style="font-size:17px;font-style:italic;">{{message}}</p>
      <p style="font-size:14px;letter-spacing:3px;margin-top:30px;font-weight:700;">{{date}} · {{time}}</p>
      <p style="font-size:12px;margin-top:6px;">{{venue}}</p>
    </div>`),
  },
  // Dinner (+2)
  {
    id: "d-gala",
    category: "dinner",
    name_fr: "Gala Charity",
    name_en: "Charity Gala",
    thumbnail: "https://images.unsplash.com/photo-1531058020387-3be344556be6?w=600&q=70",
    is_premium: true,
    fields: DINNER_FIELDS,
    html: tmpl(`<div class="card" style="background:#1e1b4b;padding:60px 40px;text-align:center;color:#fff;">
      <div style="border:2px solid #d4af37;padding:50px 30px;">
        <p class="cinzel" style="color:#d4af37;font-size:11px;letter-spacing:6px;">— CHARITY GALA DINNER —</p>
        <h1 class="serif" style="color:#d4af37;font-size:42px;margin-top:30px;font-style:italic;font-weight:400;">An Evening</h1>
        <p class="serif" style="font-size:24px;font-style:italic;">presented by</p>
        <h2 class="serif" style="font-size:30px;margin-top:10px;color:#d4af37;font-weight:400;">{{host}}</h2>
        <hr style="color:#d4af37"/>
        <p class="cormorant" style="font-size:17px;font-style:italic;">{{message}}</p>
        <p class="cinzel" style="color:#d4af37;font-size:13px;letter-spacing:3px;margin-top:25px;">{{date}} · {{time}}</p>
        <p style="font-size:12px;opacity:0.85;margin-top:6px;">{{venue}}</p>
        <p class="cinzel" style="color:#d4af37;font-size:11px;letter-spacing:2px;margin-top:18px;">R.S.V.P. by {{rsvp}}</p>
      </div>
    </div>`),
  },
  {
    id: "d-bbq",
    category: "dinner",
    name_fr: "BBQ d'Été",
    name_en: "Summer BBQ",
    thumbnail: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&q=70",
    is_premium: false,
    fields: DINNER_FIELDS,
    html: tmpl(`<div class="card" style="background:#fef3c7;padding:60px 40px;text-align:center;border:6px dashed #dc2626;">
      <p style="font-size:54px;">🍔🌭🍻</p>
      <p class="dancing" style="color:#dc2626;font-size:48px;margin-top:10px;">Summer BBQ</p>
      <p class="cormorant" style="color:#7c2d12;font-size:22px;font-style:italic;margin-top:6px;">at {{host}}</p>
      <hr style="color:#dc2626"/>
      <p class="cormorant" style="font-size:17px;color:#7c2d12;font-style:italic;">{{message}}</p>
      <p style="color:#dc2626;font-size:14px;font-weight:700;margin-top:25px;letter-spacing:2px;">{{date}} · {{time}}</p>
      <p style="font-size:12px;color:#7c2d12;margin-top:6px;">{{venue}}</p>
      <p style="font-size:11px;color:#dc2626;margin-top:18px;">RSVP: {{rsvp}}</p>
    </div>`),
  },
  // Engagement (+1)
  {
    id: "e-vineyard",
    category: "engagement",
    name_fr: "Vignoble Romantique",
    name_en: "Romantic Vineyard",
    thumbnail: "https://images.unsplash.com/photo-1474649107449-ea4f014b7e9f?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(180deg,#fef3c7,#fde68a,#fbbf24);padding:70px 40px;text-align:center;color:#5b3a1a;">
      <p style="font-size:42px;">🍇</p>
      <p class="dancing" style="font-size:42px;color:#7c2d12;margin-top:10px;">Engagement Celebration</p>
      <h1 class="script" style="color:#92400e;font-size:60px;margin-top:30px;">{{bride}} &amp; {{groom}}</h1>
      <hr style="color:#7c2d12"/>
      <p class="cormorant" style="font-size:17px;font-style:italic;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="font-size:12px;margin-top:6px;">{{venue}}</p>
    </div>`),
  },
  // Baby Shower (+1)
  {
    id: "bs-pink-girl",
    category: "baby_shower",
    name_fr: "Petite Princesse",
    name_en: "Little Princess",
    thumbnail: "https://images.unsplash.com/photo-1607923432848-c4b7e3a0e21d?w=600&q=70",
    is_premium: true,
    fields: BABY_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(180deg,#fce7f3,#fbcfe8);padding:60px 40px;text-align:center;">
      <p style="font-size:50px;">👑</p>
      <p class="dancing" style="color:#be185d;font-size:44px;margin-top:10px;">It's a Girl!</p>
      <h2 class="serif" style="color:#831843;font-size:30px;margin-top:20px;font-weight:400;font-style:italic;">Baby Shower de {{mother}}</h2>
      <hr style="color:#be185d"/>
      <p class="cormorant" style="font-size:17px;color:#831843;font-style:italic;">{{message}}</p>
      <p class="cinzel" style="font-size:13px;color:#be185d;letter-spacing:3px;margin-top:25px;">{{date}} · {{time}}</p>
      <p style="font-size:12px;color:#9d174d;margin-top:6px;">{{venue}}</p>
    </div>`),
  },
  // Welcome Sign (+1)
  {
    id: "ws-rose-arch",
    category: "welcome_sign",
    name_fr: "Arche de Roses",
    name_en: "Rose Arch",
    thumbnail: "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=600&q=70",
    is_premium: true,
    fields: WELCOME_FIELDS,
    html: tmpl(`<div class="card" style="background:url('https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=1000&q=80') center/cover;min-height:900px;position:relative;">
      <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,245,247,0.7),rgba(255,245,247,0.95));"></div>
      <div style="position:relative;padding:90px 40px;text-align:center;min-height:900px;display:flex;flex-direction:column;justify-content:center;">
        <p style="font-size:42px;">🌹</p>
        <p class="dancing" style="color:#9d174d;font-size:70px;">Welcome</p>
        <p class="cormorant" style="color:#7c2d12;font-size:22px;font-style:italic;margin-top:10px;">to the wedding of</p>
        <h1 class="script" style="color:#831843;font-size:62px;margin-top:30px;">{{bride}}</h1>
        <p class="serif" style="color:#be185d;font-size:30px;font-style:italic;margin:6px 0;">&amp;</p>
        <h1 class="script" style="color:#831843;font-size:62px;">{{groom}}</h1>
        <hr style="color:#be185d;width:30%;margin:30px auto;"/>
        <p class="cinzel" style="color:#9d174d;font-size:14px;letter-spacing:4px;">{{date}}</p>
      </div>
    </div>`),
  },
  // Bonus Wedding card #10
  {
    id: "w-coastal-blue",
    category: "wedding",
    name_fr: "Bleu Côtier",
    name_en: "Coastal Blue",
    thumbnail: "https://images.unsplash.com/photo-1519741497674-611481863552?w=600&q=70",
    is_premium: true,
    fields: COUPLE_FIELDS,
    html: tmpl(`<div class="card" style="background:linear-gradient(180deg,#dbeafe,#bfdbfe);padding:60px 40px;text-align:center;">
      <p style="font-size:42px;">🌊</p>
      <p class="cinzel" style="color:#1e3a8a;font-size:11px;letter-spacing:5px;margin-top:10px;">— VOUS ÊTES INVITÉ —</p>
      <h1 class="script" style="color:#1e3a8a;font-size:60px;margin-top:30px;">{{bride}}</h1>
      <p class="cormorant" style="color:#3b82f6;font-size:22px;font-style:italic;">&amp;</p>
      <h1 class="script" style="color:#1e3a8a;font-size:60px;">{{groom}}</h1>
      <hr style="color:#3b82f6"/>
      <p class="cormorant" style="color:#1e3a8a;font-style:italic;font-size:17px;">{{message}}</p>
      <p class="cinzel" style="color:#3b82f6;font-size:13px;letter-spacing:3px;margin-top:30px;">{{date}} · {{time}}</p>
      <p style="color:#1e40af;font-size:12px;margin-top:6px;">{{venue}}</p>
    </div>`),
  },
];

export function getTemplate(id: string): InvitationTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function renderTemplateHtml(t: InvitationTemplate, values: Record<string, string>): string {
  let html = t.html;
  for (const f of t.fields) {
    const v = values[f.key] ?? f.default;
    if (f.type === "image") {
      // Don't escape image URIs/base64
      html = html.replaceAll(`{{${f.key}}}`, v || "");
      // Auto-generated conditional image block — renders an <img> if a photo
      // is set, otherwise renders nothing. Templates opt in by placing
      // `{{photo_block}}` (or `{{<key>_block}}`) wherever they want the photo.
      const block = v
        ? `<img src="${v}" alt="" style="display:block;max-width:78%;max-height:280px;margin:22px auto;border-radius:14px;box-shadow:0 8px 26px rgba(0,0,0,0.18);object-fit:cover;border:4px solid #fff;"/>`
        : "";
      html = html.replaceAll(`{{${f.key}_block}}`, block);
    } else {
      html = html.replaceAll(`{{${f.key}}}`, escapeHtml(v));
    }
  }
  // Apply pattern overlay (if any)
  const patternKey = values["__pattern"] || "none";
  const preset = PATTERN_PRESETS.find((p) => p.key === patternKey) || PATTERN_PRESETS[0];
  html = html.replaceAll("{{pattern_css}}", preset.css);
  // Clean up any unresolved *_block placeholders (fields not in template)
  html = html.replace(/\{\{[a-z_]+_block\}\}/g, "");
  return html;
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
