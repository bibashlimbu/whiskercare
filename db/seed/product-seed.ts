import "dotenv/config"
import { eq } from "drizzle-orm"
import { db } from "@/db"
import { brand, product, productVariant, productImage, productCategory, category } from "@/db/schema"

type BrandDef = { name: string; slug: string; description: string; website?: string }
type VariantDef = {
  name: string
  shortDescription: string | null
  sku: string
  price: string
  salePrice: string | null
  weight: string | null
  stockQuantity: number
  sortOrder: number
  attributes?: Record<string, string>
}
type ImageDef = { url: string; alt: string; sortOrder: number; isPrimary: boolean }
type ProductDef = {
  name: string
  slug: string
  brandSlug: string
  categorySlugs: string[]
  isFeatured: boolean
  tags: string[]
  description: string | null
  features: string | null
  moreInformation: string | null
  placeholder: string
  variants: VariantDef[]
  images: ImageDef[]
}

const brandsData: BrandDef[] = [
  { name: "Pedigree", slug: "pedigree", description: "Trusted nutrition for dogs since 1957", website: "https://www.pedigree.com" },
  { name: "Royal Canin", slug: "royal-canin", description: "Precise nutrition for breed size and age", website: "https://www.royalcanin.com" },
  { name: "Whiskas", slug: "whiskas", description: "Irresistible taste cats love", website: "https://www.whiskas.com" },
  { name: "Hill's Science Diet", slug: "hills-science-diet", description: "Veterinary-recommended nutrition" },
  { name: "Blue Buffalo", slug: "blue-buffalo", description: "Natural ingredients for a healthy life" },
  { name: "KONG", slug: "kong", description: "The world's leading brand of dog toys, known for the iconic Classic chew toy" },
  { name: "Acme Pets", slug: "acme-pets", description: "Quality toys and accessories for happy pets" },
]

const productsData: ProductDef[] = [
  // ── Dogs → Food → Dry Food ──
  {
    name: "Pedigree Adult Dry Dog Food",
    slug: "pedigree-adult-dry-dog-food",
    brandSlug: "pedigree",
    categorySlugs: ["dogs-food-dry"],
    isFeatured: true,
    tags: ["dry-food", "adult", "chicken"],
    placeholder: "/placeholder/dog-food.svg",
    description: "<h2>Complete Nutrition for Adult Dogs</h2><p>Pedigree Adult Dry Dog Food is a complete and balanced meal for adult dogs of all breeds. Made with real chicken and vegetables, this nutrient-rich formula supports healthy digestion, strong muscles, and a shiny coat.</p><ul><li>Made with real chicken — high-quality protein for strong muscles</li><li>Wholesome grains and vegetables for energy and fibre</li><li>Contains omega-6 fatty acids for healthy skin and coat</li><li>Crunchy kibble texture promotes dental health</li><li>No artificial flavours or preservatives</li></ul>",
    features: "<h3>Key Features</h3><ul><li><strong>Real Chicken First:</strong> Protein-rich chicken helps maintain lean muscle mass</li><li><strong>Digestive Health:</strong> Natural fibre from grains and vegetables supports regularity</li><li><strong>Skin & Coat:</strong> Omega-6 fatty acids and zinc nourish skin and promote shine</li><li><strong>Dental Care:</strong> Crunchy texture helps reduce tartar build-up</li><li><strong>Complete & Balanced:</strong> 100% complete nutrition for adult dogs</li></ul>",
    moreInformation: "<h3>Storage & Usage</h3><p>Store in a cool, dry place. Reseal bag after opening. Always ensure fresh drinking water is available. Transition gradually over 7 days when switching from another food.</p><h3>Available Sizes</h3><p>1kg, 3kg, and 8kg resealable bags to suit dogs of all sizes.</p>",
    variants: [
      { name: "1kg Pack", shortDescription: "Ideal for small breeds or trial", sku: "PED-ADULT-1KG", price: "350", salePrice: null, weight: "1.0", stockQuantity: 50, sortOrder: 0 },
      { name: "3kg Pack", shortDescription: "Best value for small to medium dogs", sku: "PED-ADULT-3KG", price: "899", salePrice: null, weight: "3.0", stockQuantity: 40, sortOrder: 1 },
      { name: "8kg Pack", shortDescription: "Economy size for large breeds", sku: "PED-ADULT-8KG", price: "1999", salePrice: "1799", weight: "8.0", stockQuantity: 25, sortOrder: 2 },
    ],
    images: [
      { url: "/placeholder/dog-food.svg", alt: "Pedigree Adult Dry Dog Food", sortOrder: 0, isPrimary: true },
    ],
  },

  {
    name: "Royal Canin Medium Adult Dry Dog Food",
    slug: "royal-canin-medium-adult",
    brandSlug: "royal-canin",
    categorySlugs: ["dogs-food-dry"],
    isFeatured: true,
    tags: ["dry-food", "adult", "medium-breed", "premium"],
    placeholder: "/placeholder/dog-food.svg",
    description: "<h2>Breed-Specific Nutrition</h2><p>Royal Canin Medium Adult is precisely formulated for medium breed dogs (11–25kg) aged 12 months and older. The unique kibble design and tailored nutrient profile support digestive health, maintain ideal weight, and promote healthy bones and joints.</p><ul><li>Adapted protein and fibre content for digestive security</li><li>Exclusive complex of antioxidants and prebiotics</li><li>Highly digestible proteins for optimal stool quality</li><li>Unique kibble shape and texture encourages chewing</li></ul>",
    features: "<h3>Key Features</h3><ul><li><strong>Digestive Health:</strong> Highly digestible proteins and prebiotics support a balanced gut microbiome</li><li><strong>Weight Maintenance:</strong> Adapted calorie content helps maintain ideal body condition</li><li><strong>Dental Health:</strong> Kibble size and texture designed to reduce dental plaque</li><li><strong>Bone & Joint Support:</strong> Calcium, phosphorus, and vitamin D for strong bones</li></ul>",
    moreInformation: "<h3>Breed Size Guide</h3><p>Medium breeds are dogs weighing 11–25kg at maturity. Examples include Beagles, Cocker Spaniels, Bulldogs, and Border Collies. Feed according to the feeding guide on the packaging based on your dog's weight.</p>",
    variants: [
      { name: "2.5kg Bag", shortDescription: "Starter size", sku: "RC-MED-2.5KG", price: "1299", salePrice: null, weight: "2.5", stockQuantity: 30, sortOrder: 0 },
      { name: "7.5kg Bag", shortDescription: "Popular choice", sku: "RC-MED-7.5KG", price: "2999", salePrice: "2699", weight: "7.5", stockQuantity: 20, sortOrder: 1 },
      { name: "13kg Bag", shortDescription: "Most economical", sku: "RC-MED-13KG", price: "4499", salePrice: null, weight: "13.0", stockQuantity: 15, sortOrder: 2 },
    ],
    images: [
      { url: "/placeholder/dog-food.svg", alt: "Royal Canin Medium Adult Dry Dog Food", sortOrder: 0, isPrimary: true },
    ],
  },

  {
    name: "Hill's Science Diet Adult Dry Dog Food",
    slug: "hills-adult-dry-dog-food",
    brandSlug: "hills-science-diet",
    categorySlugs: ["dogs-food-dry"],
    isFeatured: false,
    tags: ["dry-food", "adult", "premium", "veterinary"],
    placeholder: "/placeholder/dog-food.svg",
    description: "<h2>Veterinarian Recommended</h2><p>Hill's Science Diet Adult Dry Dog Food is formulated with natural ingredients and balanced nutrition to support lifelong health. Made with real chicken as the number one ingredient, this recipe promotes healthy digestion, a shiny coat, and strong immune system.</p>",
    features: "<h3>Key Features</h3><ul><li><strong>Real Chicken #1:</strong> High-quality protein source</li><li><strong>Natural Fibre:</strong> Promotes healthy digestion and nutrient absorption</li><li><strong>Vitamin E & Omega-6:</strong> Supports skin and coat health</li><li><strong>No Artificial Ingredients:</strong> No artificial colours, flavours, or preservatives</li></ul>",
    moreInformation: null,
    variants: [
      { name: "1.5kg Bag", shortDescription: "Small bag for trial", sku: "HILLS-AD-1.5KG", price: "999", salePrice: null, weight: "1.5", stockQuantity: 25, sortOrder: 0 },
      { name: "4.5kg Bag", shortDescription: "Best value", sku: "HILLS-AD-4.5KG", price: "2499", salePrice: null, weight: "4.5", stockQuantity: 18, sortOrder: 1 },
    ],
    images: [
      { url: "/placeholder/dog-food.svg", alt: "Hill's Science Diet Adult Dry Dog Food", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Dogs → Food → Wet Food ──
  {
    name: "Pedigree Wet Dog Food Pouches",
    slug: "pedigree-wet-dog-food-pouches",
    brandSlug: "pedigree",
    categorySlugs: ["dogs-food-wet"],
    isFeatured: false,
    tags: ["wet-food", "adult", "pouches"],
    placeholder: "/placeholder/dog-food.svg",
    description: "<h2>Delicious Wet Meals</h2><p>Pedigree Wet Dog Food Pouches offer a delicious, tender meal your dog will love. Each pouch provides complete and balanced nutrition with no artificial flavours or preservatives. Serve alone or mix with dry kibble.</p>",
    features: "<h3>Key Features</h3><ul><li>Tender chunks in rich gravy — irresistible taste</li><li>100% complete and balanced nutrition</li><li>Convenient single-serve pouches</li><li>No artificial colours, flavours, or preservatives</li></ul>",
    moreInformation: "<h3>Serving Suggestion</h3><p>Wet food can be served as a complete meal or mixed with dry food for added variety. Refrigerate unused portions and use within 24 hours.</p>",
    variants: [
      { name: "Chicken 12-Pack", shortDescription: "Tender chicken in gravy", sku: "PED-WET-CHK-12", price: "499", salePrice: null, weight: "1.44", stockQuantity: 60, sortOrder: 0 },
      { name: "Beef 12-Pack", shortDescription: "Rich beef in gravy", sku: "PED-WET-BEEF-12", price: "499", salePrice: null, weight: "1.44", stockQuantity: 55, sortOrder: 1 },
      { name: "Lamb 12-Pack", shortDescription: "Succulent lamb in gravy", sku: "PED-WET-LAMB-12", price: "529", salePrice: null, weight: "1.44", stockQuantity: 45, sortOrder: 2 },
    ],
    images: [
      { url: "/placeholder/dog-food.svg", alt: "Pedigree Wet Dog Food Pouches", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Dogs → Food → Puppy Food ──
  {
    name: "Royal Canin Puppy Dry Dog Food",
    slug: "royal-canin-puppy-dry",
    brandSlug: "royal-canin",
    categorySlugs: ["dogs-food-puppy"],
    isFeatured: true,
    tags: ["dry-food", "puppy", "premium"],
    placeholder: "/placeholder/dog-food.svg",
    description: "<h2>Optimal Start for Growing Puppies</h2><p>Royal Canin Puppy Dry Dog Food is specially formulated for puppies up to 12 months old. The nutrient profile supports healthy growth, brain development, and a strong immune system during this crucial life stage.</p>",
    features: "<h3>Key Features</h3><ul><li><strong>Brain Development:</strong> Omega-3 DHA supports cognitive function</li><li><strong>Immune Support:</strong> Powerful antioxidants including vitamin E help build natural defences</li><li><strong>Digestive Health:</strong> Highly digestible proteins and prebiotics for sensitive puppy stomachs</li><li><strong>Healthy Growth:</strong> Optimal calcium and phosphorus levels for controlled bone growth</li></ul>",
    moreInformation: null,
    variants: [
      { name: "1.5kg Bag", shortDescription: "Starter bag", sku: "RC-PUP-1.5KG", price: "899", salePrice: null, weight: "1.5", stockQuantity: 35, sortOrder: 0 },
      { name: "4kg Bag", shortDescription: "Popular choice", sku: "RC-PUP-4KG", price: "1999", salePrice: null, weight: "4.0", stockQuantity: 20, sortOrder: 1 },
      { name: "10kg Bag", shortDescription: "Most economical", sku: "RC-PUP-10KG", price: "3999", salePrice: null, weight: "10.0", stockQuantity: 12, sortOrder: 2 },
    ],
    images: [
      { url: "/placeholder/dog-food.svg", alt: "Royal Canin Puppy Dry Dog Food", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Dogs → Treats → Biscuits ──
  {
    name: "Pedigree Biscrok Treats",
    slug: "pedigree-biscrok-treats",
    brandSlug: "pedigree",
    categorySlugs: ["dogs-treats-biscuits"],
    isFeatured: false,
    tags: ["treats", "biscuits", "training"],
    placeholder: "/placeholder/dog-treat.svg",
    description: "<h2>Crunchy Baked Biscuits</h2><p>Pedigree Biscrok Treats are crunchy, oven-baked biscuits that dogs love. Perfect for training rewards or a daily treat. Enriched with calcium and minerals for healthy teeth and bones.</p>",
    features: "<h3>Key Features</h3><ul><li>Oven-baked crunchy texture helps clean teeth</li><li>Enriched with calcium for strong bones</li><li>No artificial colours or flavours</li><li>Ideal size for training rewards</li></ul>",
    moreInformation: null,
    variants: [
      { name: "250g Pack", shortDescription: "Pocket-sized training pack", sku: "PED-BIS-250G", price: "199", salePrice: null, weight: "0.25", stockQuantity: 80, sortOrder: 0 },
      { name: "500g Pack", shortDescription: "Standard size", sku: "PED-BIS-500G", price: "349", salePrice: null, weight: "0.5", stockQuantity: 65, sortOrder: 1 },
      { name: "1kg Pack", shortDescription: "Family size", sku: "PED-BIS-1KG", price: "599", salePrice: "549", weight: "1.0", stockQuantity: 40, sortOrder: 2 },
    ],
    images: [
      { url: "/placeholder/dog-treat.svg", alt: "Pedigree Biscrok Treats", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Dogs → Treats → Dental ──
  {
    name: "Royal Canin Dental Chews",
    slug: "royal-canin-dental-chews",
    brandSlug: "royal-canin",
    categorySlugs: ["dogs-treats-dental"],
    isFeatured: false,
    tags: ["treats", "dental", "chews"],
    placeholder: "/placeholder/dog-treat.svg",
    description: "<h2>Daily Dental Care in a Treat</h2><p>Royal Canin Dental Chews are specially designed to help reduce tartar build-up and maintain fresh breath. The unique texture and shape encourage chewing, which mechanically cleans teeth and gums.</p>",
    features: "<h3>Key Features</h3><ul><li>Unique porous texture helps reduce tartar by up to 40%</li><li>Specially formulated with sodium tripolyphosphate (STPP) to bind salivary calcium</li><li>Low-calorie recipe — suitable for daily feeding</li><li>Tailored size for different breed sizes</li></ul>",
    moreInformation: "<h3>Feeding Guide</h3><p>Feed one chew per day as part of a complete dental care routine. Always ensure fresh water is available. Not suitable for puppies under 6 months.</p>",
    variants: [
      { name: "Small Breed 12-Pack", shortDescription: "For dogs up to 10kg", sku: "RC-DENT-S-12", price: "399", salePrice: null, weight: "0.18", stockQuantity: 50, sortOrder: 0, attributes: { "Breed Size": "Small" } },
      { name: "Medium Breed 12-Pack", shortDescription: "For dogs 10-25kg", sku: "RC-DENT-M-12", price: "449", salePrice: null, weight: "0.24", stockQuantity: 45, sortOrder: 1, attributes: { "Breed Size": "Medium" } },
      { name: "Large Breed 12-Pack", shortDescription: "For dogs over 25kg", sku: "RC-DENT-L-12", price: "549", salePrice: null, weight: "0.36", stockQuantity: 30, sortOrder: 2, attributes: { "Breed Size": "Large" } },
    ],
    images: [
      { url: "/placeholder/dog-treat.svg", alt: "Royal Canin Dental Chews", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Dogs → Treats → Meaty ──
  {
    name: "Pedigree Meaty Treats",
    slug: "pedigree-meaty-treats",
    brandSlug: "pedigree",
    categorySlugs: ["dogs-treats-meaty"],
    isFeatured: false,
    tags: ["treats", "meaty", "jerky"],
    placeholder: "/placeholder/dog-treat.svg",
    description: "<h2>Irresistible Meaty Rewards</h2><p>Pedigree Meaty Treats are soft, meaty strips made with real meat for an irresistible taste. Perfect for training or anytime rewards. Rich in protein and free from artificial flavours.</p>",
    features: "<h3>Key Features</h3><ul><li>Made with real meat — high protein content</li><li>Soft texture — ideal for senior dogs and training</li><li>No artificial colours or flavours</li><li>Resealable pack for freshness</li></ul>",
    moreInformation: null,
    variants: [
      { name: "150g Pack", shortDescription: "Travel pack", sku: "PED-MEAT-150G", price: "249", salePrice: null, weight: "0.15", stockQuantity: 70, sortOrder: 0 },
      { name: "300g Pack", shortDescription: "Value pack", sku: "PED-MEAT-300G", price: "429", salePrice: null, weight: "0.3", stockQuantity: 55, sortOrder: 1 },
    ],
    images: [
      { url: "/placeholder/dog-treat.svg", alt: "Pedigree Meaty Treats", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Dogs → Toys → Chew Toys ──
  {
    name: "Acme Tough Chew Bone",
    slug: "acme-tough-chew-bone",
    brandSlug: "acme-pets",
    categorySlugs: ["dogs-toys-chew"],
    isFeatured: false,
    tags: ["toys", "chew", "durable"],
    placeholder: "/placeholder/dog-chew-toy.svg",
    description: "<h2>Built for Power Chewers</h2><p>The Acme Tough Chew Bone is made from durable, non-toxic nylon that withstands even the most aggressive chewers. The textured surface helps clean teeth and massage gums while satisfying the natural urge to chew.</p>",
    features: "<h3>Key Features</h3><ul><li>Extremely durable — lasts longer than standard chew toys</li><li>Non-toxic, BPA-free nylon material</li><li>Textured surface massages gums and cleans teeth</li><li>Flavour-infused for lasting appeal</li></ul>",
    moreInformation: null,
    variants: [
      { name: "Small", shortDescription: "For dogs under 10kg", sku: "ACME-BONE-S", price: "349", salePrice: null, weight: "0.12", stockQuantity: 40, sortOrder: 0 },
      { name: "Large", shortDescription: "For dogs over 10kg", sku: "ACME-BONE-L", price: "549", salePrice: null, weight: "0.25", stockQuantity: 30, sortOrder: 1 },
    ],
    images: [
      { url: "/placeholder/dog-chew-toy.svg", alt: "Acme Tough Chew Bone", sortOrder: 0, isPrimary: true },
    ],
  },

  {
    name: "Kong Classic Chew Toy",
    slug: "kong-classic-chew-toy",
    brandSlug: "kong",
    categorySlugs: ["dogs-toys-chew"],
    isFeatured: true,
    tags: ["toys", "chew", "interactive", "durable"],
    placeholder: "/placeholder/dog-chew-toy.svg",
    description: "<h2>The Original Kong</h2><p>The Kong Classic is the world-famous chew toy made from natural rubber. Stuff it with treats, peanut butter, or kibble for hours of mental stimulation. The unpredictable bounce makes playtime even more fun.</p>",
    features: "<h3>Key Features</h3><ul><li>Natural rubber formula — durable and bouncy</li><li>Hollow centre — stuff with treats and food</li><li>Erratic bounce keeps dogs engaged</li><li>Dishwasher safe for easy cleaning</li></ul>",
    moreInformation: "<h3>Stuffing Ideas</h3><p>Fill with kibble and seal with peanut butter or cream cheese. Freeze for a longer-lasting challenge. Available in multiple sizes — choose based on your dog's weight and chewing style.</p>",
    variants: [
      { name: "Small", shortDescription: "For dogs under 7kg", sku: "KONG-C-S", price: "599", salePrice: null, weight: "0.1", stockQuantity: 35, sortOrder: 0 },
      { name: "Medium", shortDescription: "For dogs 7-15kg", sku: "KONG-C-M", price: "799", salePrice: null, weight: "0.18", stockQuantity: 28, sortOrder: 1 },
      { name: "Large", shortDescription: "For dogs 15kg+", sku: "KONG-C-L", price: "999", salePrice: "899", weight: "0.3", stockQuantity: 15, sortOrder: 2 },
    ],
    images: [
      { url: "/placeholder/dog-chew-toy.svg", alt: "Kong Classic Chew Toy", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Dogs → Toys → Plush ──
  {
    name: "Acme Plush Squeaky Toy",
    slug: "acme-plush-squeaky-toy",
    brandSlug: "acme-pets",
    categorySlugs: ["dogs-toys-plush"],
    isFeatured: false,
    tags: ["toys", "plush", "squeaky"],
    placeholder: "/placeholder/dog-plush.svg",
    description: "<h2>Soft, Cuddly, and Fun</h2><p>Acme Plush Squeaky Toys are soft, huggable companions with a built-in squeaker for extra fun. The double-stitched seams make them more durable than standard plush toys.</p>",
    features: "<h3>Key Features</h3><ul><li>Ultra-soft plush material — gentle on gums</li><li>Internal squeaker — engages play instinct</li><li>Double-stitched seams — extra durability</li><li>Machine washable — easy to keep clean</li></ul>",
    moreInformation: null,
    variants: [
      { name: "Small", shortDescription: "Squeaky 20cm toy", sku: "ACME-SQ-S", price: "349", salePrice: null, weight: "0.08", stockQuantity: 45, sortOrder: 0 },
      { name: "Large", shortDescription: "Squeaky 35cm toy", sku: "ACME-SQ-L", price: "499", salePrice: null, weight: "0.15", stockQuantity: 35, sortOrder: 1 },
    ],
    images: [
      { url: "/placeholder/dog-plush.svg", alt: "Acme Plush Squeaky Toy", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Dogs → Toys → Interactive ──
  {
    name: "Acme Puzzle Feeder",
    slug: "acme-puzzle-feeder",
    brandSlug: "acme-pets",
    categorySlugs: ["dogs-toys-interactive"],
    isFeatured: false,
    tags: ["toys", "interactive", "puzzle", "mental-stimulation"],
    placeholder: "/placeholder/dog-chew-toy.svg",
    description: "<h2>Mental Stimulation at Mealtime</h2><p>The Acme Puzzle Feeder turns mealtime into a brain game. Hide kibble or treats under sliding compartments and flaps — your dog must figure out how to uncover each reward. Provides mental enrichment and slows down fast eaters.</p>",
    features: "<h3>Key Features</h3><ul><li>Multiple compartments with sliding lids and flaps</li><li>Dishwasher safe food-grade plastic</li><li>Slows fast eating — aids digestion</li><li>Non-slip rubber base — stays in place</li></ul>",
    moreInformation: "<h3>Difficulty Levels</h3><p>Start with all compartments open and gradually increase difficulty by adding more covers. The Advanced version features additional locking mechanisms for experienced puzzle solvers.</p>",
    variants: [
      { name: "Standard", shortDescription: "Level 1-2 difficulty", sku: "ACME-PZ-STD", price: "899", salePrice: null, weight: "0.35", stockQuantity: 25, sortOrder: 0 },
      { name: "Advanced", shortDescription: "Level 3-4 difficulty", sku: "ACME-PZ-ADV", price: "1299", salePrice: null, weight: "0.45", stockQuantity: 18, sortOrder: 1 },
    ],
    images: [
      { url: "/placeholder/dog-chew-toy.svg", alt: "Acme Puzzle Feeder", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Dogs → Toys → Fetch ──
  {
    name: "Acme Tennis Balls",
    slug: "acme-tennis-balls",
    brandSlug: "acme-pets",
    categorySlugs: ["dogs-toys-fetch"],
    isFeatured: false,
    tags: ["toys", "fetch", "balls"],
    placeholder: "/placeholder/dog-ball.svg",
    description: "<h2>Premium Fetch Balls</h2><p>Acme Tennis Balls are designed specifically for dogs with a durable, non-abrasive felt covering that's gentle on teeth. High-visibility colours make them easy to spot in grass or water.</p>",
    features: "<h3>Key Features</h3><ul><li>Durable felt covering — withstands repeated fetching</li><li>High-bounce natural rubber core</li><li>Non-toxic, pet-safe materials</li><li>Bright colours for easy visibility</li></ul>",
    moreInformation: null,
    variants: [
      { name: "3-Pack", shortDescription: "Three bright balls", sku: "ACME-BALL-3", price: "249", salePrice: null, weight: "0.15", stockQuantity: 100, sortOrder: 0 },
      { name: "6-Pack", shortDescription: "Best value", sku: "ACME-BALL-6", price: "399", salePrice: "359", weight: "0.3", stockQuantity: 80, sortOrder: 1 },
    ],
    images: [
      { url: "/placeholder/dog-ball.svg", alt: "Acme Tennis Balls", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Cats → Food → Dry ──
  {
    name: "Whiskas Adult Dry Cat Food",
    slug: "whiskas-adult-dry-cat-food",
    brandSlug: "whiskas",
    categorySlugs: ["cats-food-dry"],
    isFeatured: true,
    tags: ["dry-food", "adult", "cat"],
    placeholder: "/placeholder/cat-food.svg",
    description: "<h2>Complete Nutrition for Adult Cats</h2><p>Whiskas Adult Dry Cat Food is packed with essential nutrients to keep your cat healthy and active. The crunchy kibble helps reduce tartar build-up while providing 100% complete nutrition for adult cats.</p>",
    features: "<h3>Key Features</h3><ul><li>Complete and balanced nutrition for adult cats (1-7 years)</li><li>Crunchy kibble texture promotes dental health</li><li>Contains essential taurine for heart and vision health</li><li>With chicken protein for strong muscles</li></ul>",
    moreInformation: null,
    variants: [
      { name: "1kg Pack", shortDescription: "Trial size", sku: "WHISK-DRY-1KG", price: "349", salePrice: null, weight: "1.0", stockQuantity: 55, sortOrder: 0 },
      { name: "3kg Pack", shortDescription: "Value size", sku: "WHISK-DRY-3KG", price: "849", salePrice: null, weight: "3.0", stockQuantity: 40, sortOrder: 1 },
    ],
    images: [
      { url: "/placeholder/cat-food.svg", alt: "Whiskas Adult Dry Cat Food", sortOrder: 0, isPrimary: true },
    ],
  },

  {
    name: "Royal Canin Indoor Adult Cat Food",
    slug: "royal-canin-indoor-cat",
    brandSlug: "royal-canin",
    categorySlugs: ["cats-food-dry"],
    isFeatured: true,
    tags: ["dry-food", "adult", "indoor", "premium"],
    placeholder: "/placeholder/cat-food.svg",
    description: "<h2>Tailored for Indoor Living</h2><p>Royal Canin Indoor Adult is specially formulated for indoor cats aged 1-7 years. Addresses the specific needs of indoor living with optimized hairball control, weight management, and dental health.</p>",
    features: "<h3>Key Features</h3><ul><li><strong>Hairball Control:</strong> A specific blend of dietary fibres helps eliminate ingested hair</li><li><strong>Weight Management:</strong> Adapted calorie content for less active indoor lifestyle</li><li><strong>Urinary Health:</strong> Balanced minerals support a healthy urinary system</li><li><strong>Dental Health:</strong> Kibble texture helps reduce dental plaque</li></ul>",
    moreInformation: "<h3>Why Indoor Formula?</h3><p>Indoor cats have lower energy expenditure and are prone to weight gain and hairballs. Royal Canin Indoor formula addresses both concerns while providing complete nutrition.</p>",
    variants: [
      { name: "1.5kg Bag", shortDescription: "Starter bag", sku: "RC-IN-1.5KG", price: "999", salePrice: null, weight: "1.5", stockQuantity: 30, sortOrder: 0 },
      { name: "3.5kg Bag", shortDescription: "Popular choice", sku: "RC-IN-3.5KG", price: "1999", salePrice: null, weight: "3.5", stockQuantity: 22, sortOrder: 1 },
      { name: "7kg Bag", shortDescription: "Most economical", sku: "RC-IN-7KG", price: "3499", salePrice: "3199", weight: "7.0", stockQuantity: 15, sortOrder: 2 },
    ],
    images: [
      { url: "/placeholder/cat-food.svg", alt: "Royal Canin Indoor Adult Cat Food", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Cats → Food → Wet ──
  {
    name: "Whiskas Wet Cat Food Pouches",
    slug: "whiskas-wet-cat-food-pouches",
    brandSlug: "whiskas",
    categorySlugs: ["cats-food-wet"],
    isFeatured: false,
    tags: ["wet-food", "adult", "pouches", "cat"],
    placeholder: "/placeholder/cat-food.svg",
    description: "<h2>Irresistibly Tasty Wet Meals</h2><p>Whiskas Wet Cat Food Pouches offer a delicious, tender meal in gravy. Each pouch is packed with essential vitamins and minerals for 100% complete nutrition. The convenient single-serve pouch means no leftovers.</p>",
    features: "<h3>Key Features</h3><ul><li>Tender pieces in rich gravy — cats love it</li><li>Complete nutrition with vitamins and minerals</li><li>Single-serve pouches — no waste</li><li>Variety pack gives your cat choice at every meal</li></ul>",
    moreInformation: null,
    variants: [
      { name: "Fish 12-Pack", shortDescription: "Tuna and whitefish", sku: "WHISK-WET-FISH-12", price: "449", salePrice: null, weight: "1.44", stockQuantity: 60, sortOrder: 0 },
      { name: "Chicken 12-Pack", shortDescription: "Tender chicken", sku: "WHISK-WET-CHK-12", price: "449", salePrice: null, weight: "1.44", stockQuantity: 55, sortOrder: 1 },
      { name: "Beef 12-Pack", shortDescription: "Rich beef", sku: "WHISK-WET-BEEF-12", price: "469", salePrice: null, weight: "1.44", stockQuantity: 50, sortOrder: 2 },
    ],
    images: [
      { url: "/placeholder/cat-food.svg", alt: "Whiskas Wet Cat Food Pouches", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Cats → Food → Kitten ──
  {
    name: "Whiskas Kitten Dry Cat Food",
    slug: "whiskas-kitten-dry-cat-food",
    brandSlug: "whiskas",
    categorySlugs: ["cats-food-kitten"],
    isFeatured: false,
    tags: ["dry-food", "kitten", "cat"],
    placeholder: "/placeholder/cat-food.svg",
    description: "<h2>Made for Growing Kittens</h2><p>Whiskas Kitten Dry Cat Food is specially formulated for kittens up to 12 months. The calcium-rich formula supports healthy bone development while DHA supports brain and vision development.</p>",
    features: "<h3>Key Features</h3><ul><li>Calcium for strong bones and teeth</li><li>DHA for healthy brain and eye development</li><li>Small kibble size — easy for kittens to eat</li><li>Complete nutrition for the first year of life</li></ul>",
    moreInformation: null,
    variants: [
      { name: "1kg Pack", shortDescription: "Starter size", sku: "WHISK-KIT-1KG", price: "399", salePrice: null, weight: "1.0", stockQuantity: 40, sortOrder: 0 },
      { name: "3kg Pack", shortDescription: "Value size", sku: "WHISK-KIT-3KG", price: "949", salePrice: null, weight: "3.0", stockQuantity: 30, sortOrder: 1 },
    ],
    images: [
      { url: "/placeholder/cat-food.svg", alt: "Whiskas Kitten Dry Cat Food", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Cats → Treats ──
  {
    name: "Whiskas Temptations Cat Treats",
    slug: "whiskas-temptations-cat-treats",
    brandSlug: "whiskas",
    categorySlugs: ["cats-treats"],
    isFeatured: false,
    tags: ["treats", "cat", "crunchy"],
    placeholder: "/placeholder/cat-treat.svg",
    description: "<h2>Crunchy Outside, Soft Inside</h2><p>Whiskas Temptations are the ultimate cat treat with a crunchy outer shell and a soft, tasty centre. Made with real chicken, these treats are a delicious way to reward your cat. Low in calories so you can treat every day.</p>",
    features: "<h3>Key Features</h3><ul><li>Dual texture — crunchy outside, soft inside</li><li>Made with real chicken</li><li>Low calorie — perfect for daily treating</li><li>Resealable pouch keeps treats fresh</li></ul>",
    moreInformation: null,
    variants: [
      { name: "60g Pouch", shortDescription: "Treat-size pack", sku: "WHISK-TEMP-60G", price: "149", salePrice: null, weight: "0.06", stockQuantity: 120, sortOrder: 0 },
      { name: "120g Pouch", shortDescription: "Value size", sku: "WHISK-TEMP-120G", price: "249", salePrice: "219", weight: "0.12", stockQuantity: 90, sortOrder: 1 },
    ],
    images: [
      { url: "/placeholder/cat-treat.svg", alt: "Whiskas Temptations Cat Treats", sortOrder: 0, isPrimary: true },
    ],
  },

  // ── Cats → Toys ──
  {
    name: "Acme Catnip Mouse Toy",
    slug: "acme-catnip-mouse-toy",
    brandSlug: "acme-pets",
    categorySlugs: ["cats-toys"],
    isFeatured: false,
    tags: ["toys", "cat", "catnip", "plush"],
    placeholder: "/placeholder/cat-toy.svg",
    description: "<h2>Hours of Playful Fun</h2><p>Acme Catnip Mouse Toys are soft, plush mice filled with premium organic catnip. The realistic shape and texture trigger your cat's natural hunting instincts for hours of interactive play.</p>",
    features: "<h3>Key Features</h3><ul><li>Filled with premium organic catnip</li><li>Soft plush material — safe for batting and carrying</li><li>Realistic mouse shape and texture</li><li>Reinforced stitching for durability</li></ul>",
    moreInformation: null,
    variants: [
      { name: "Single Mouse", shortDescription: "One catnip mouse", sku: "ACME-CM-S", price: "199", salePrice: null, weight: "0.04", stockQuantity: 80, sortOrder: 0 },
      { name: "3-Pack Mice", shortDescription: "Three mice, more fun", sku: "ACME-CM-3", price: "449", salePrice: null, weight: "0.12", stockQuantity: 60, sortOrder: 1 },
    ],
    images: [
      { url: "/placeholder/cat-toy.svg", alt: "Acme Catnip Mouse Toy", sortOrder: 0, isPrimary: true },
    ],
  },

  {
    name: "Acme Interactive Feather Wand",
    slug: "acme-feather-wand",
    brandSlug: "acme-pets",
    categorySlugs: ["cats-toys"],
    isFeatured: false,
    tags: ["toys", "cat", "interactive", "feather"],
    placeholder: "/placeholder/cat-toy.svg",
    description: "<h2>Bond Through Play</h2><p>The Acme Interactive Feather Wand is the perfect toy for interactive play sessions with your cat. The long wand keeps your hands at a safe distance while the colourful feathers and bell trigger your cat's prey drive.</p>",
    features: "<h3>Key Features</h3><ul><li>Extra-long wand — keeps hands at a safe distance</li><li>Colourful feathers with built-in bell</li><li>Replaceable feather attachments</li><li>Lightweight and easy to manoeuvre</li><li>Strengthens the bond between you and your cat</li></ul>",
    moreInformation: null,
    variants: [
      { name: "Standard", shortDescription: "90cm wand with one attachment", sku: "ACME-FW-STD", price: "349", salePrice: null, weight: "0.1", stockQuantity: 50, sortOrder: 0 },
      { name: "Deluxe", shortDescription: "90cm wand with 3 attachments", sku: "ACME-FW-DLX", price: "549", salePrice: null, weight: "0.15", stockQuantity: 35, sortOrder: 1 },
    ],
    images: [
      { url: "/placeholder/cat-toy.svg", alt: "Acme Interactive Feather Wand", sortOrder: 0, isPrimary: true },
    ],
  },
]

async function ensureBrand(def: BrandDef): Promise<string> {
  const existing = await db.select({ id: brand.id }).from(brand).where(eq(brand.slug, def.slug)).limit(1)
  if (existing.length > 0) {
    return existing[0].id
  }
  const id = crypto.randomUUID()
  await db.insert(brand).values({
    id,
    name: def.name,
    slug: def.slug,
    description: def.description,
    website: def.website ?? null,
    isActive: true,
    showOnHome: false,
  })
  console.log(`  ✓ Brand: ${def.name}`)
  return id
}

async function findCategoryId(slug: string): Promise<string> {
  const [row] = await db.select({ id: category.id }).from(category).where(eq(category.slug, slug)).limit(1)
  if (!row) throw new Error(`Category not found: ${slug}`)
  return row.id
}

async function ensureProduct(def: ProductDef, brandIds: Map<string, string>, categoryIds: Map<string, string>) {
  const existing = await db.select({ id: product.id }).from(product).where(eq(product.slug, def.slug)).limit(1)
  if (existing.length > 0) {
    console.log(`  ↳ ${def.name} already exists, skipping.`)
    return
  }

  const productId = crypto.randomUUID()
  const brandId = brandIds.get(def.brandSlug)
  if (!brandId) throw new Error(`Brand not found: ${def.brandSlug}`)

  await db.transaction(async (tx) => {
    await tx.insert(product).values({
      id: productId,
      name: def.name,
      slug: def.slug,
      currency: "INR",
      brandId,
      isActive: true,
      isFeatured: def.isFeatured,
      tags: def.tags,
      description: def.description,
      features: def.features,
      moreInformation: def.moreInformation,
    })

    for (const v of def.variants) {
      const variantId = crypto.randomUUID()
      await tx.insert(productVariant).values({
        id: variantId,
        productId,
        name: v.name,
        shortDescription: v.shortDescription,
        sku: v.sku,
        price: v.price,
        salePrice: v.salePrice,
        weight: v.weight,
        stockQuantity: v.stockQuantity,
        sortOrder: v.sortOrder,
        isActive: true,
        attributes: v.attributes ?? {},
      })
    }

    for (const [i, imgDef] of def.images.entries()) {
      const imageId = crypto.randomUUID()
      await tx.insert(productImage).values({
        id: imageId,
        productId,
        variantId: null,
        url: imgDef.url,
        alt: imgDef.alt,
        sortOrder: imgDef.sortOrder,
        isPrimary: i === 0,
      })
    }

    for (const catSlug of def.categorySlugs) {
      const categoryId = categoryIds.get(catSlug)
      if (!categoryId) throw new Error(`Category not found: ${catSlug}`)
      await tx.insert(productCategory).values({
        productId,
        categoryId,
      })
    }
  })

  console.log(`  ✓ ${def.name}`)
}

async function seedProducts() {
  console.log("Seeding brands...")
  const brandIds = new Map<string, string>()
  for (const b of brandsData) {
    const id = await ensureBrand(b)
    brandIds.set(b.slug, id)
  }

  console.log("\nResolving category IDs...")
  const categorySlugs = [...new Set(productsData.flatMap((p) => p.categorySlugs))]
  const categoryIds = new Map<string, string>()
  for (const slug of categorySlugs) {
    const id = await findCategoryId(slug)
    categoryIds.set(slug, id)
  }

  console.log("\nSeeding products with variants and images...")
  for (const p of productsData) {
    await ensureProduct(p, brandIds, categoryIds)
  }

  console.log("\nProduct seed complete.")
}

seedProducts()
  .then(() => {
    console.log("Done.")
    process.exit(0)
  })
  .catch((e) => {
    console.error("Product seed failed:", e)
    process.exit(1)
  })
