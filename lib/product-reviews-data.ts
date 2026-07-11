export type Review = {
  id: string
  author: string
  rating: number
  date: string
  title: string
  body: string
}

export const productReviews: Review[] = [
  {
    id: "r1",
    author: "Priya S.",
    rating: 5,
    date: "2 weeks ago",
    title: "Perfect for my Golden Retriever!",
    body: "The quality is excellent and my dog absolutely loves it. The sizing guide was accurate and the material feels durable. Will definitely buy again.",
  },
  {
    id: "r2",
    author: "Rahul K.",
    rating: 4,
    date: "1 month ago",
    title: "Great product, minor delivery delay",
    body: "The product itself is fantastic — well-made and exactly as described. The delivery took a couple of extra days but customer service kept me updated. Would recommend.",
  },
  {
    id: "r3",
    author: "Ananya M.",
    rating: 5,
    date: "3 months ago",
    title: "My pup won't stop playing with it",
    body: "Bought this for my 6-month-old Lab and it's been a lifesaver. Keeps her entertained for hours and seems very safe. The material is non-toxic which gives me peace of mind.",
  },
]

export const REVIEWS_SECTION_ID = "customer-reviews"

export function getRatingSummary(reviews: Review[]) {
  const count = reviews.length
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0)
  const average = count > 0 ? sum / count : 0
  return { count, average }
}
