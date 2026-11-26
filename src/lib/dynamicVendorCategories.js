/**
 * Dynamic Vendor Categories Configuration & Helper Utilities
 * ShubhVivah Wedding Marketplace
 *
 * Provides dedicated category-specific fields, defaults, validations,
 * and summary formatters for every wedding business type.
 */

export const VENDOR_CATEGORIES = [
  "Makeup Artist",
  "Bridal Makeup Artist",
  "Wedding Photographer",
  "Wedding Videographer",
  "Banquet Hall",
  "Wedding Resort",
  "Destination Wedding Venue",
  "Caterer",
  "Wedding Decorator",
  "Florist",
  "Wedding Planner",
  "Mehndi Artist",
  "Bridal Wear",
  "Groom Wear",
  "Jewellery",
  "Wedding Invitation Designer",
  "DJ and Music",
  "Wedding Choreographer",
  "Pandit / Wedding Officiant",
  "Wedding Transportation",
  "Other Wedding Services",
];

export const CATEGORY_DEFINITIONS = {
  makeup_artist: {
    id: "makeup_artist",
    matchedCategories: ["Makeup Artist", "Bridal Makeup Artist"],
    title: "Bridal & Wedding Makeup Artist",
    subtitle: "Beauty services, cosmetic brands, bridal look pricing & trial policies",
    badgeColor: "from-pink-500/20 to-rose-500/10 text-pink-300 border-pink-500/30",
    fields: [
      {
        name: "makeup_services",
        label: "Makeup Services Offered",
        type: "multiselect",
        required: true,
        placeholder: "Select services offered",
        options: [
          "Bridal HD Makeup",
          "Airbrush Bridal Makeup",
          "Engagement Makeup",
          "Sangeet & Cocktail Glam",
          "Mehendi & Haldi Looks",
          "Reception Makeup",
          "Party / Guest Makeup",
          "Hair Styling & Extensions",
          "Saree & Lehenga Draping",
          "Nail Art & Extensions",
        ],
        colSpan: 3,
        helpText: "Select all bridal and party makeup services you provide",
      },
      {
        name: "makeup_specializations",
        label: "Makeup Specializations",
        type: "multiselect",
        required: true,
        placeholder: "Select specializations",
        options: [
          "Royal Traditional Bridal",
          "South Indian Bridal (Kanjeevaram Look)",
          "Contemporary Dewy Minimalist",
          "High-Glam Bollywood Look",
          "International / Western Bridal",
          "Pastel / Day Wedding Glow",
          "Glass Skin Finish",
          "Mature Skin Specialist",
        ],
        colSpan: 3,
        helpText: "Your key bridal signature styles",
      },
      {
        name: "brands_used",
        label: "Cosmetic Brands Used",
        type: "text",
        required: true,
        placeholder: "e.g. MAC, Huda Beauty, Charlotte Tilbury, Bobbi Brown, NARS, Dior",
        colSpan: 2,
        helpText: "Luxury brands used for client skin safety and premium look",
      },
      {
        name: "experience_years",
        label: "Experience in Bridal Industry (Years)",
        type: "number",
        required: true,
        placeholder: "e.g. 6",
        min: 0,
        max: 50,
        colSpan: 1,
      },
      {
        name: "starting_price",
        label: "Starting Bridal Makeup Price (₹)",
        type: "text",
        required: true,
        placeholder: "e.g. ₹18,000 per bridal look",
        colSpan: 1,
        helpText: "Base rate for single bridal makeup session",
      },
      {
        name: "party_makeup_price",
        label: "Party / Guest Makeup Price (₹)",
        type: "text",
        required: false,
        placeholder: "e.g. ₹4,500 per person",
        colSpan: 1,
      },
      {
        name: "trials_offered",
        label: "Makeup Trial Policy",
        type: "select",
        required: true,
        options: [
          "Paid Trial Available (Adjusted in Final Booking)",
          "Paid Trial (Non-Adjustable)",
          "Free Trial on Confirmed Booking",
          "No Trials Offered",
        ],
        colSpan: 1,
      },
      {
        name: "travel_to_venue",
        label: "Travel to Venue / Destination Availability",
        type: "select",
        required: true,
        options: [
          "Yes - Travels to Venue & Pan-India Destinations",
          "Travels Within City Only",
          "Studio Visits Only (No Outstation)",
        ],
        colSpan: 2,
      },
      {
        name: "max_brides_per_day",
        label: "Max Brides Handled Per Day",
        type: "select",
        required: false,
        options: ["1 Bride (Dedicated Exclusive)", "2 Brides Maximum", "3+ Brides with Senior Team"],
        colSpan: 1,
      },
    ],
  },

  photographer: {
    id: "photographer",
    matchedCategories: ["Wedding Photographer", "Wedding Videographer"],
    title: "Wedding Photographer & Cinematographer",
    subtitle: "Shooting styles, camera gear, delivery timelines & package pricing",
    badgeColor: "from-amber-500/20 to-yellow-500/10 text-amber-300 border-amber-500/30",
    fields: [
      {
        name: "photography_services",
        label: "Photography & Video Services",
        type: "multiselect",
        required: true,
        placeholder: "Select photography services",
        options: [
          "Candid Wedding Photography",
          "Traditional Photography",
          "Cinematic Wedding Films & Teasers",
          "Drone / Aerial 4K Cinematography",
          "Pre-Wedding Couple Shoot",
          "Save The Date / Concept Videos",
          "Luxury Flush Mount Albums",
          "Live 4K Webcasting / Streaming",
          "360 Degree Photobooth",
          "Same-Day Teaser Reel",
        ],
        colSpan: 3,
        helpText: "Core coverage options you deliver to clients",
      },
      {
        name: "camera_equipment",
        label: "Camera & Drone Gear Details",
        type: "text",
        required: true,
        placeholder: "e.g. Sony A7IV, Canon R5, Sony FX3, DJI Mavic 3 Pro, Prime G-Master Lenses",
        colSpan: 2,
        helpText: "Primary professional camera bodies, lenses and aerial gear",
      },
      {
        name: "experience_years",
        label: "Years in Wedding Photography",
        type: "number",
        required: true,
        placeholder: "e.g. 8",
        min: 0,
        max: 50,
        colSpan: 1,
      },
      {
        name: "weddings_completed",
        label: "Total Weddings Covered",
        type: "text",
        required: false,
        placeholder: "e.g. 150+ Weddings",
        colSpan: 1,
      },
      {
        name: "delivery_timeline",
        label: "Edited Photos & Film Delivery Timeline",
        type: "select",
        required: true,
        options: [
          "2 - 4 Weeks (Express Delivery)",
          "4 - 6 Weeks (Standard)",
          "6 - 8 Weeks (Comprehensive Film & Album)",
          "8 - 12 Weeks (Peak Season)",
        ],
        colSpan: 1,
      },
      {
        name: "raw_footage_provided",
        label: "Raw Photos & Video Footage Policy",
        type: "select",
        required: true,
        options: [
          "Yes - All Raw Photos & 4K Footage on SSD / Drive",
          "Raw Photos Only (No Video Raw)",
          "Available at Extra Charge",
          "Edited Final Deliverables Only",
        ],
        colSpan: 1,
      },
      {
        name: "starting_price",
        label: "Starting Package Price (₹ / Day)",
        type: "text",
        required: true,
        placeholder: "e.g. ₹65,000 per day",
        colSpan: 1,
        helpText: "Base rate for 1 day photo + video team coverage",
      },
      {
        name: "album_pricing",
        label: "Luxury Printed Album Starting Price",
        type: "text",
        required: false,
        placeholder: "e.g. ₹15,000 (35 sheets leatherette)",
        colSpan: 1,
      },
      {
        name: "travel_availability",
        label: "Destination & Travel Availability",
        type: "select",
        required: true,
        options: [
          "Pan-India & Worldwide Destination Weddings",
          "Within State / Neighboring Cities Only",
          "Local City Shoots Only",
        ],
        colSpan: 1,
      },
      {
        name: "video_reel_url",
        label: "Showreel / Wedding Film Teaser URL",
        type: "text",
        required: false,
        placeholder: "e.g. https://vimeo.com/... or https://youtube.com/watch?v=...",
        colSpan: 3,
        helpText: "Direct link to your best cinematic highlight film",
      },
    ],
  },

  venue: {
    id: "venue",
    matchedCategories: ["Banquet Hall", "Wedding Resort", "Destination Wedding Venue"],
    title: "Wedding Venue & Hospitality",
    subtitle: "Guest capacity, room stay, catering/decor policies & plate pricing",
    badgeColor: "from-purple-500/20 to-indigo-500/10 text-purple-300 border-purple-500/30",
    fields: [
      {
        name: "venue_type",
        label: "Venue Property Type",
        type: "select",
        required: true,
        options: [
          "Heritage Palace / Royal Fort",
          "5-Star Luxury Resort & Lawns",
          "Indoor Air-Conditioned Banquet Hall",
          "Lawn & Open-Air Farmhouse",
          "Beachfront / Lakefront Property",
          "Boutique Heritage Haveli",
        ],
        colSpan: 1,
      },
      {
        name: "guest_capacity",
        label: "Guest Capacity (Min - Max Guests)",
        type: "text",
        required: true,
        placeholder: "e.g. 200 to 2,500 Guests",
        colSpan: 1,
        helpText: "Floating and seating capacity for main celebrations",
      },
      {
        name: "rooms_count",
        label: "Guest Accommodation Rooms Available",
        type: "text",
        required: true,
        placeholder: "e.g. 45 Luxury Deluxe Rooms",
        colSpan: 1,
        helpText: "Total number of stay rooms for wedding families",
      },
      {
        name: "catering_policy",
        label: "Catering Policy",
        type: "select",
        required: true,
        options: [
          "In-House Catering Only (Exquisite Chefs)",
          "Outside Catering Allowed (Kitchen Facility Provided)",
          "Both In-House & Outside Catering Allowed",
        ],
        colSpan: 1,
      },
      {
        name: "decor_policy",
        label: "Decoration Policy",
        type: "select",
        required: true,
        options: [
          "In-House Decor Team Only",
          "Outside Decorators Permitted (Royalty Applicable)",
          "Outside Decorators Permitted (No Royalty Fee)",
          "Empanelled Decorators Only",
        ],
        colSpan: 1,
      },
      {
        name: "starting_price",
        label: "Venue Rental / Starting Package (₹)",
        type: "text",
        required: true,
        placeholder: "e.g. ₹2,50,000 per day (lawn + banquet)",
        colSpan: 1,
      },
      {
        name: "veg_plate_price",
        label: "Per Plate Price - Pure Veg (₹)",
        type: "text",
        required: true,
        placeholder: "e.g. ₹1,800 + taxes",
        colSpan: 1,
      },
      {
        name: "non_veg_plate_price",
        label: "Per Plate Price - Non-Veg (₹)",
        type: "text",
        required: false,
        placeholder: "e.g. ₹2,200 + taxes (or Pure Veg Only)",
        colSpan: 1,
      },
      {
        name: "parking_capacity",
        label: "Parking Capacity & Valet",
        type: "text",
        required: true,
        placeholder: "e.g. 350+ Cars with Valet Service",
        colSpan: 1,
      },
      {
        name: "venue_amenities",
        label: "Venue Amenities & Licenses",
        type: "multiselect",
        required: true,
        placeholder: "Select available amenities",
        options: [
          "Bridal Green Rooms with AC & Mirrors",
          "Valet Parking Service",
          "Alcohol License Permitted",
          "Late-Night Music / DJ Permitted",
          "Swimming Pool for Mehendi / Cocktail",
          "Power Backup (100% DG Set)",
          "Helipad Facility Available",
          "Wheelchair Accessible Ramp & Lifts",
          "Dedicated Mandap Ritual Area",
        ],
        colSpan: 3,
        helpText: "Select all key facilities provided to couples & guests",
      },
    ],
  },

  caterer: {
    id: "caterer",
    matchedCategories: ["Caterer"],
    title: "Wedding Catering & Culinary Pro",
    subtitle: "Cuisine variety, food tasting, plate prices, dietary options & service style",
    badgeColor: "from-emerald-500/20 to-teal-500/10 text-emerald-300 border-emerald-500/30",
    fields: [
      {
        name: "cuisines_offered",
        label: "Cuisines & Dining Specialties",
        type: "multiselect",
        required: true,
        placeholder: "Select cuisines provided",
        options: [
          "Royal North Indian & Mughlai",
          "Traditional Rajasthani & Marwari Thali",
          "Gujarati & Kathiyawadi Feasts",
          "Authentic South Indian & Chettinad",
          "Live Chaat, Street Food & Golgappa Counters",
          "Continental, Italian & Wood-Fired Pizza",
          "Pan-Asian & Dim Sum Live Stations",
          "Lebanese, Mediterranean & Mezze",
          "Artisanal Mithai & Live Jalebi / Rabri",
          "Bakery, Soufflé & Western Dessert Bar",
        ],
        colSpan: 3,
        helpText: "Select all cuisines your kitchen team excels in",
      },
      {
        name: "dietary_speciality",
        label: "Dietary Philosophy / Speciality",
        type: "select",
        required: true,
        options: [
          "Pure Vegetarian & Strict Jain Food Specialists",
          "Multi-Cuisine Veg & Non-Veg (Halal Certified)",
          "Pure Vegetarian (No Onion / No Garlic on Demand)",
          "Organic Farm-to-Table Gourmet Catering",
        ],
        colSpan: 1,
      },
      {
        name: "guest_serving_capacity",
        label: "Guest Serving Capacity (Min - Max)",
        type: "text",
        required: true,
        placeholder: "e.g. 100 to 5,000+ Guests",
        colSpan: 1,
      },
      {
        name: "starting_price",
        label: "Starting Veg Plate Price (₹)",
        type: "text",
        required: true,
        placeholder: "e.g. ₹1,200 per plate",
        colSpan: 1,
        helpText: "Base buffet price per guest",
      },
      {
        name: "non_veg_plate_price",
        label: "Starting Non-Veg Plate Price (₹)",
        type: "text",
        required: false,
        placeholder: "e.g. ₹1,650 per plate (or N/A)",
        colSpan: 1,
      },
      {
        name: "service_styles",
        label: "Service Styles Provided",
        type: "multiselect",
        required: true,
        placeholder: "Select service styles",
        options: [
          "Grand Royal Buffet",
          "Silver Thali Sit-Down Dinner (Pangat)",
          "Live Interactive Chef Food Counters",
          "Plated Fine Dining Course Meal",
          "Cocktail Passed Appetizers / Flying Buffet",
        ],
        colSpan: 2,
      },
      {
        name: "food_tasting",
        label: "Pre-Booking Food Tasting Availability",
        type: "select",
        required: true,
        options: [
          "Complimentary Tasting Prior to Booking",
          "Tasting Available After Token Deposit",
          "Paid Tasting Session Available",
          "No Food Tasting Available",
        ],
        colSpan: 1,
      },
      {
        name: "crockery_included",
        label: "Crockery & Cutlery Included",
        type: "select",
        required: true,
        options: [
          "Premium Bone China & Silver Cutlery Included",
          "Traditional Kansa / Brass Thali Sets Available",
          "Eco-Friendly Bio Areca Nutware Included",
          "Crockery Provided on Extra Rental Basis",
        ],
        colSpan: 1,
      },
      {
        name: "fssai_license",
        label: "FSSAI License / Food Safety Registration No.",
        type: "text",
        required: false,
        placeholder: "e.g. 10020011000123 (14-digit FSSAI number)",
        colSpan: 1,
      },
    ],
  },

  decorator: {
    id: "decorator",
    matchedCategories: ["Wedding Decorator", "Florist"],
    title: "Wedding Decorator & Floral Stylist",
    subtitle: "Mandap designs, lighting fabrication, floral themes & package pricing",
    badgeColor: "from-amber-600/20 to-orange-500/10 text-amber-200 border-amber-600/30",
    fields: [
      {
        name: "decor_specialties",
        label: "Decor Specialties & Themes",
        type: "multiselect",
        required: true,
        placeholder: "Select decor themes",
        options: [
          "Royal Palace Traditional Mandap",
          "Imported Exotic Floral Installations",
          "Grand Sangeet & Reception Stage Architecture",
          "Boho-Chic Haldi & Vibrant Mehendi Setups",
          "Illuminated Fairy-Light & Crystal Tunnels",
          "Vintage Rustic & Pastel Garden Themes",
          "Mirror-Aisle & Water Stage Concepts",
          "Eco-Friendly & Sustainable Wedding Decor",
        ],
        colSpan: 3,
        helpText: "Select your main design and styling strengths",
      },
      {
        name: "decor_types",
        label: "Event Spaces Covered",
        type: "multiselect",
        required: true,
        placeholder: "Select spaces",
        options: [
          "Open Lawns & Expansive Grounds",
          "Indoor AC Banquet Halls",
          "Heritage Forts & Palaces",
          "Poolside & Beachfront Areas",
          "Intimate Home / Courtyard Functions",
        ],
        colSpan: 2,
      },
      {
        name: "inhouse_production",
        label: "In-House Fabrication & Workshop",
        type: "select",
        required: true,
        options: [
          "Yes - Full In-House Metal/Wood Fabrication & Prop Workshop",
          "Partial In-House & Partial Vendor Sourced",
          "Design & Styling Studio (Third-Party Fabrication)",
        ],
        colSpan: 1,
      },
      {
        name: "starting_price",
        label: "Starting Decor Budget (₹)",
        type: "text",
        required: true,
        placeholder: "e.g. ₹1,50,000 onwards",
        colSpan: 1,
        helpText: "Base cost for intimate function decor setup",
      },
      {
        name: "grand_wedding_starting_price",
        label: "Complete 2-Day Wedding Decor Starting Rate (₹)",
        type: "text",
        required: false,
        placeholder: "e.g. ₹5,00,000 for Haldi, Sangeet & Wedding",
        colSpan: 1,
      },
      {
        name: "service_areas",
        label: "Cities / Regions Serviced",
        type: "text",
        required: true,
        placeholder: "e.g. Jaipur, Udaipur, Delhi NCR, Goa, Destination India",
        colSpan: 1,
      },
    ],
  },

  planner: {
    id: "planner",
    matchedCategories: ["Wedding Planner"],
    title: "Wedding Planner & Destination Management",
    subtitle: "Complete wedding management, vendor curation, hospitality & fee structure",
    badgeColor: "from-blue-500/20 to-sky-500/10 text-blue-300 border-blue-500/30",
    fields: [
      {
        name: "planning_services",
        label: "Planning & Coordination Services",
        type: "multiselect",
        required: true,
        placeholder: "Select services provided",
        options: [
          "End-to-End Full Wedding Planning",
          "Destination Wedding Logistics & Hospitality",
          "Day-of Wedding Coordination",
          "Vendor Sourcing, Negotiation & Contracting",
          "Budget Planning & Financial Tracking",
          "RSVP, Guest Welcome & Room Allocation",
          "Airport Transfers & Local Fleet Logistics",
          "Creative Production, Artists & Show Direction",
          "Legal Permissions, Police & Music Licensing",
        ],
        colSpan: 3,
      },
      {
        name: "destination_expertise",
        label: "Top Destination Wedding Hubs Managed",
        type: "text",
        required: true,
        placeholder: "e.g. Udaipur, Jaipur, Jodhpur, Goa, Jim Corbett, Kerala, Dubai, Thailand",
        colSpan: 2,
      },
      {
        name: "weddings_completed",
        label: "Total Weddings Successfully Planned",
        type: "text",
        required: true,
        placeholder: "e.g. 80+ Weddings",
        colSpan: 1,
      },
      {
        name: "planning_fee_model",
        label: "Planning Fee Model",
        type: "select",
        required: true,
        options: [
          "Fixed Management Fee Package",
          "Percentage of Total Wedding Budget (8% - 15%)",
          "Hybrid (Fixed Base Fee + Performance Commission)",
        ],
        colSpan: 1,
      },
      {
        name: "starting_price",
        label: "Starting Management Fee (₹)",
        type: "text",
        required: true,
        placeholder: "e.g. ₹2,50,000 for 2-day coordination",
        colSpan: 1,
      },
      {
        name: "team_size",
        label: "On-Ground Management Team Size",
        type: "select",
        required: true,
        options: [
          "4 - 8 Experienced Event Coordinators",
          "10 - 20 Full Logistics & Hospitality Crew",
          "20+ Mega Wedding Management Team",
        ],
        colSpan: 1,
      },
    ],
  },

  mehndi: {
    id: "mehndi",
    matchedCategories: ["Mehndi Artist"],
    title: "Bridal Mehndi & Henna Artist",
    subtitle: "Traditional Marwari, Arabic & Portrait Henna, Stain Guarantees & Guest Pricing",
    badgeColor: "from-green-600/20 to-emerald-500/10 text-green-300 border-green-600/30",
    fields: [
      {
        name: "mehndi_styles",
        label: "Mehndi Design Styles",
        type: "multiselect",
        required: true,
        placeholder: "Select styles offered",
        options: [
          "Royal Traditional Marwari & Rajasthani",
          "Intricate Bridal Portrait / Storybook Mehndi",
          "Modern Indo-Western Mandala",
          "Arabic & Floral Gulf Style",
          "Zardozi & Lace Mehndi Patterns",
          "Minimalist / Contemporary Bel Art",
          "Moroccan Geometric Henna",
        ],
        colSpan: 3,
      },
      {
        name: "henna_type",
        label: "Henna Quality & Stain Guarantee",
        type: "select",
        required: true,
        options: [
          "100% Home-Made Organic Henna (Nilgiri & Tea Decoc)",
          "Chemical-Free Pure Herbal Leaves (Guaranteed Deep Dark Stain)",
          "Ready-to-Use Premium Cones",
        ],
        colSpan: 2,
      },
      {
        name: "team_size",
        label: "Guest Mehndi Team Strength",
        type: "select",
        required: true,
        options: [
          "Solo Artist (Exclusive Bridal)",
          "Lead Artist + 2-4 Team Members for Family & Guests",
          "Large Team (6-12 Artists for 100+ Guests)",
        ],
        colSpan: 1,
      },
      {
        name: "starting_price",
        label: "Starting Bridal Mehndi Price (₹)",
        type: "text",
        required: true,
        placeholder: "e.g. ₹7,500 (Both hands till elbow + feet)",
        colSpan: 1,
      },
      {
        name: "guest_mehndi_price",
        label: "Guest Mehndi Rate (₹ / Hand or Hour)",
        type: "text",
        required: false,
        placeholder: "e.g. ₹200 per hand or ₹1,500 per hour/artist",
        colSpan: 1,
      },
      {
        name: "travel_to_venue",
        label: "Travel Availability",
        type: "select",
        required: true,
        options: [
          "Travels to Client Venue & Destination Weddings",
          "Travels Within City Only",
          "Studio Visits Only",
        ],
        colSpan: 1,
      },
    ],
  },

  wear_jewellery: {
    id: "wear_jewellery",
    matchedCategories: ["Bridal Wear", "Groom Wear", "Jewellery"],
    title: "Bridal Wear, Groom Couture & Jewellery",
    subtitle: "Custom designer wear, purchase/rental options, delivery lead times & fittings",
    badgeColor: "from-amber-500/20 to-rose-500/10 text-amber-200 border-amber-500/30",
    fields: [
      {
        name: "apparel_types",
        label: "Product Categories & Collections",
        type: "multiselect",
        required: true,
        placeholder: "Select collections",
        options: [
          "Bespoke Bridal Lehengas",
          "Heritage Handloom & Kanjeevaram Sarees",
          "Cocktail & Sangeet Designer Gowns",
          "Groom Sherwanis & Achkans",
          "Royal Bandhgalas & Jodhpuris",
          "Kurta-Pajama & Nehru Jackets",
          "Polki & Kundan Bridal Jewellery Sets",
          "Diamond & Precious Gemstone Sets",
          "Turban (Safa), Stoles & Brooches",
        ],
        colSpan: 3,
      },
      {
        name: "purchase_options",
        label: "Purchase / Rental Availability",
        type: "select",
        required: true,
        options: [
          "Made-to-Order & Retail Purchase Only",
          "Both Purchase & High-End Bridal Rental Available",
          "Bridal Jewellery / Outfit Rental Specialist",
        ],
        colSpan: 1,
      },
      {
        name: "customization_available",
        label: "Custom Fit & Bespoke Design Service",
        type: "select",
        required: true,
        options: [
          "Custom Made from Scratch (Client's Vision & Measurements)",
          "Ready-to-Wear with In-House Alterations Included",
          "Standard Sizes Only",
        ],
        colSpan: 1,
      },
      {
        name: "lead_time",
        label: "Lead Time for Bespoke Outfits",
        type: "select",
        required: true,
        options: [
          "2 - 4 Weeks",
          "4 - 8 Weeks (Recommended for Bridal)",
          "Ready in Store for Immediate Pick-up",
        ],
        colSpan: 1,
      },
      {
        name: "starting_price",
        label: "Starting Price / Range (₹)",
        type: "text",
        required: true,
        placeholder: "e.g. ₹35,000 onwards",
        colSpan: 1,
      },
      {
        name: "shipping_options",
        label: "Shipping & Delivery Scope",
        type: "select",
        required: true,
        options: [
          "Worldwide Express Insured Shipping",
          "Pan-India Doorstep Delivery",
          "Store Pick-up with Final Trial Only",
        ],
        colSpan: 2,
      },
    ],
  },

  entertainment: {
    id: "entertainment",
    matchedCategories: ["DJ and Music", "Wedding Choreographer"],
    title: "Wedding DJ, Live Music & Choreography",
    subtitle: "Sound setups, music genres, sangeet song tracks & artist rates",
    badgeColor: "from-cyan-500/20 to-blue-500/10 text-cyan-300 border-cyan-500/30",
    fields: [
      {
        name: "entertainment_services",
        label: "Entertainment & Performance Types",
        type: "multiselect",
        required: true,
        placeholder: "Select performance types",
        options: [
          "Wedding DJ & EDM Sets",
          "Sangeet Couple & Family Choreography",
          "Live Acoustic Band / Fusion Duo",
          "Punjabi Dhol Players & Tasha Troupe",
          "Royal Rajasthani Folk Singers & Dancers",
          "Sufi & Bollywood Live Performers",
          "Wedding Emcee / Anchor / Host",
          "Celebrity Artist Coordination",
        ],
        colSpan: 3,
      },
      {
        name: "music_genres",
        label: "Specialized Music Genres",
        type: "text",
        required: true,
        placeholder: "e.g. Bollywood, Punjabi Bhangra, Commercial EDM, Sufi, Retro, 90s Hits",
        colSpan: 2,
      },
      {
        name: "sound_equipment_included",
        label: "Sound & Lighting Console Included?",
        type: "select",
        required: true,
        options: [
          "Complete Sound, Console, Bass & Intelligent Lights Included",
          "Artist Performance Only (Sound Provided by Venue/Decorator)",
          "Both Options Available based on Client Budget",
        ],
        colSpan: 1,
      },
      {
        name: "starting_price",
        label: "Starting Price per Event / Session (₹)",
        type: "text",
        required: true,
        placeholder: "e.g. ₹35,000 per night / ₹25,000 for 5 choreography sessions",
        colSpan: 1,
      },
      {
        name: "experience_years",
        label: "Years in Live Wedding Entertainment",
        type: "number",
        required: true,
        placeholder: "e.g. 7",
        min: 0,
        max: 50,
        colSpan: 1,
      },
      {
        name: "travel_availability",
        label: "Destination Event Travel",
        type: "select",
        required: true,
        options: [
          "Available for Destination Weddings across India & Overseas",
          "Local Metro City Events Only",
        ],
        colSpan: 1,
      },
    ],
  },

  invitations: {
    id: "invitations",
    matchedCategories: ["Wedding Invitation Designer"],
    title: "Wedding Invitations & Digital E-Invites",
    subtitle: "Custom boxed invites, digital animated video templates & stationery",
    badgeColor: "from-rose-500/20 to-pink-500/10 text-rose-300 border-rose-500/30",
    fields: [
      {
        name: "invitation_formats",
        label: "Invitation Formats Provided",
        type: "multiselect",
        required: true,
        placeholder: "Select invitation formats",
        options: [
          "Luxury Boxed Invitations with Sweets / Dry Fruits",
          "Traditional Screen Printed Cards with Wax Seals",
          "Animated 4K Video E-Invites (WhatsApp Compatible)",
          "Interactive Wedding Website & RSVP Portals",
          "Digital PDF / Caricature Save-the-Date Cards",
          "Wedding Stationery (Itinerary, Luggage Tags, Welcome Letters)",
        ],
        colSpan: 3,
      },
      {
        name: "lead_time",
        label: "Design & Printing Turnaround Time",
        type: "select",
        required: true,
        options: [
          "Digital Video E-Invites: 2 - 4 Days",
          "Printed Cards: 7 - 14 Days",
          "Custom Boxed Luxury Invites: 3 - 5 Weeks",
        ],
        colSpan: 1,
      },
      {
        name: "starting_price",
        label: "Starting Price (₹)",
        type: "text",
        required: true,
        placeholder: "e.g. ₹2,500 for Digital Video / ₹150 per Printed Card",
        colSpan: 1,
      },
      {
        name: "min_order_quantity",
        label: "Minimum Order Quantity for Print",
        type: "text",
        required: false,
        placeholder: "e.g. 100 Cards (No minimum for digital)",
        colSpan: 1,
      },
    ],
  },

  other: {
    id: "other",
    matchedCategories: [
      "Pandit / Wedding Officiant",
      "Wedding Transportation",
      "Other Wedding Services",
    ],
    title: "Wedding Professional Services",
    subtitle: "Specific rituals, vintage car fleet, or bespoke ceremonial expertise",
    badgeColor: "from-amber-500/20 to-zinc-500/10 text-amber-300 border-amber-500/30",
    fields: [
      {
        name: "services_offered",
        label: "Detailed Wedding Services Offered",
        type: "text",
        required: true,
        placeholder: "e.g. Traditional Vedic Rituals, Vintage Rolls Royce & Convertible Baraat Fleet",
        colSpan: 2,
        helpText: "Describe your specialized wedding offerings clearly",
      },
      {
        name: "experience_years",
        label: "Experience in Wedding Industry (Years)",
        type: "number",
        required: true,
        placeholder: "e.g. 10",
        min: 0,
        max: 50,
        colSpan: 1,
      },
      {
        name: "starting_price",
        label: "Starting Price / Fee (₹)",
        type: "text",
        required: true,
        placeholder: "e.g. ₹21,000 for wedding ceremony rites",
        colSpan: 1,
      },
      {
        name: "service_areas",
        label: "Service Areas & Cities",
        type: "text",
        required: true,
        placeholder: "e.g. Jaipur, Udaipur, Delhi NCR, Pan India",
        colSpan: 2,
      },
    ],
  },
};

/**
 * Returns the matching category configuration based on category string
 */
export function getCategoryConfig(categoryName) {
  if (!categoryName) return null;
  const trimmed = categoryName.trim();
  for (const key of Object.keys(CATEGORY_DEFINITIONS)) {
    const def = CATEGORY_DEFINITIONS[key];
    if (def.matchedCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      return def;
    }
  }
  // Default fallback for any unmatched wedding service
  return CATEGORY_DEFINITIONS.other;
}

/**
 * Returns an empty state object for a given category's specific fields
 */
export function getCategorySpecificDefaults(categoryName) {
  const config = getCategoryConfig(categoryName);
  if (!config) return {};
  const defaults = {};
  config.fields.forEach((field) => {
    defaults[field.name] = field.type === "multiselect" ? [] : "";
  });
  return defaults;
}

/**
 * Validates only the visible required fields for the selected category
 */
export function validateCategorySpecificFields(categoryName, categoryData = {}) {
  const config = getCategoryConfig(categoryName);
  if (!config) return {};
  const errors = {};

  config.fields.forEach((field) => {
    if (field.required) {
      const val = categoryData[field.name];
      if (field.type === "multiselect") {
        if (!Array.isArray(val) || val.length === 0) {
          errors[field.name] = `Please select at least one ${field.label.toLowerCase()}.`;
        }
      } else if (field.type === "number") {
        if (val === undefined || val === null || val === "" || isNaN(Number(val))) {
          errors[field.name] = `${field.label} is required.`;
        }
      } else {
        if (!val || !String(val).trim()) {
          errors[field.name] = `${field.label} is required.`;
        }
      }
    }
  });

  return errors;
}

/**
 * Formats category-specific data into key-value labels for display in Admin & Profile views
 */
export function formatCategoryDetailsForDisplay(categoryName, categoryData = {}) {
  const config = getCategoryConfig(categoryName);
  if (!config || !categoryData) return [];

  const items = [];
  config.fields.forEach((field) => {
    const rawVal = categoryData[field.name];
    if (rawVal !== undefined && rawVal !== null && rawVal !== "") {
      const displayVal = Array.isArray(rawVal) ? rawVal.join(", ") : String(rawVal);
      items.push({
        name: field.name,
        label: field.label,
        value: displayVal,
      });
    }
  });

  return items;
}
