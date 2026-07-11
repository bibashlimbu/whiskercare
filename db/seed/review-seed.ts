import "dotenv/config"
import { db } from "@/db"
import { product, review } from "@/db/schema"
import { sql } from "drizzle-orm"

const authors = [
  "Priya S.", "Rahul K.", "Ananya M.", "Arjun T.", "Sneha P.",
  "Vikram R.", "Neha G.", "Rohan B.", "Deepa N.", "Karan M.",
  "Meera J.", "Amit S.", "Pooja W.", "Sanjay D.", "Kavita L.",
]

const reviewTemplates = [
  { rating: 5, title: "Excellent quality!", body: "My pet absolutely loves this. The quality is top-notch and delivery was fast. Highly recommend to all pet owners." },
  { rating: 5, title: "Perfect for my furry friend", body: "I've been using this for a month now and I can see a noticeable difference in my pet's health and energy levels. Will definitely buy again." },
  { rating: 4, title: "Great product, minor issue", body: "Very good quality and my pet enjoys it. The only reason for 4 stars is that the packaging could be better. Otherwise excellent." },
  { rating: 4, title: "Happy with the purchase", body: "Good value for money. My dog loves the taste and I love the ingredient list. Would recommend to other pet parents." },
  { rating: 4, title: "Solid choice", body: "Reliable product that does what it says. My cat took to it immediately which is rare picky as she is!" },
  { rating: 3, title: "Decent but not great", body: "It's okay. My pet eats it but doesn't seem particularly excited about it. Might try something else next time." },
  { rating: 3, title: "Average product", body: "Nothing special but nothing wrong either. Does the job at a reasonable price point." },
  { rating: 2, title: "Not what I expected", body: "My pet didn't take to this well. Had some digestive issues after starting it. Might work for other pets though." },
  { rating: 1, title: "Disappointed", body: "Expected better based on the description. My dog refused to eat it and I ended up returning it." },
  { rating: 5, title: "Game changer!", body: "This has made such a difference! My puppy is thriving and I've recommended it to all my friends with pets." },
  { rating: 4, title: "Good quality, fair price", body: "Hard to find products this good at this price. My vet approved it too which gives me peace of mind." },
  { rating: 5, title: "Will buy again", body: "Ordered this for the second time now. Consistent quality and my pet loves it. Fast shipping too!" },
  { rating: 3, title: "It's fine", body: "Not bad, not great. My pet eats it when hungry but doesn't get excited for it like other treats." },
  { rating: 4, title: "Works as advertised", body: "Does exactly what it says on the label. My cat seems healthier and more active since we switched." },
  { rating: 5, title: "Best in the market", body: "Tried several brands before this and nothing compares. The quality is consistently excellent and my dog's coat has never looked better." },
]

async function seedReviews() {
  console.log("Seeding product reviews...")

  const products = await db.select({ id: product.id, name: product.name }).from(product)

  if (products.length === 0) {
    console.log("No products found. Run product seed first.")
    return
  }

  const existingCount = await db.select({ count: sql<number>`count(*)` }).from(review)
  if (existingCount.length > 0 && existingCount[0].count > 0) {
    console.log("Reviews already exist, skipping.")
    return
  }

  let total = 0

  for (const p of products) {
    const numReviews = Math.floor(Math.random() * 6) + 3

    const usedTemplates = new Set<number>()

    for (let i = 0; i < numReviews; i++) {
      let tplIdx: number
      do {
        tplIdx = Math.floor(Math.random() * reviewTemplates.length)
      } while (usedTemplates.has(tplIdx))
      usedTemplates.add(tplIdx)

      const tpl = reviewTemplates[tplIdx]
      const author = authors[Math.floor(Math.random() * authors.length)]

      await db.insert(review).values({
        id: crypto.randomUUID(),
        productId: p.id,
        authorName: author,
        rating: tpl.rating,
        title: tpl.title,
        body: tpl.body,
      })

      total++
    }
  }

  console.log(`  ✓ Seeded ${total} reviews across ${products.length} products`)
}

seedReviews()
  .then(() => {
    console.log("Done.")
    process.exit(0)
  })
  .catch((e) => {
    console.error("Review seed failed:", e)
    process.exit(1)
  })
