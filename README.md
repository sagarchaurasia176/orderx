<div align="center">

# OrderX

**Turn customer messages into orders.**

Paste a WhatsApp or Instagram message, review a catalogue-priced draft, confirm once, and see exactly what is due.

![Next.js](https://img.shields.io/badge/Next.js-000000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB_Atlas-47A248?logo=mongodb&logoColor=white)

</div>

---

## Preview

![OrderX landing page](https://res.cloudinary.com/dc3mdr2ol/image/upload/v1797331425/Screenshot_2026-12-15_161159_ekghnt.png)

![OrderX interactive demo](https://res.cloudinary.com/dc3mdr2ol/image/upload/v1797331386/Screenshot_2026-12-15_161215_tnzrg4.png)

---

## Why I built this

I built OrderX for my mom. She runs a clothing business, and her customers send orders as chat messages. She used to write every order, price and payment on a piece of paper, which made it hard to keep track of who ordered what, who had paid, and who still owed money.

OrderX lets her paste a customer's message and get the order ready to check, with the right prices, sizes and balance. The customer stays on WhatsApp or Instagram, and only the owner signs in.

## The problem

- Orders arrive as messy chat messages and are copied by hand onto paper.
- Prices are remembered instead of looked up, so mistakes creep in.
- Sizes and variants get missed, which means extra "which size?" messages.
- Advance payments are tracked mentally, so nobody is sure who owes what.
- There is no order history, so repeat customers and best sellers are invisible.

## What OrderX does

- **Catalogue:** products with variants (such as sizes) and availability. Prices come only from here.
- **Message to order:** paste a message in English, Hindi or Hinglish and get an itemised, editable draft.
- **Confirm once:** duplicate submissions are blocked.
- **Order tracking:** Confirmed, Preparing, Ready, Completed, or Cancelled.
- **Payments:** owner-verified payments, with the unpaid balance always calculated.
- **Customer records:** history and open balance per customer.
- **Dashboard and questions:** sales, open orders, outstanding balances and best sellers, plus questions like "How much is Rahul yet to pay?" answered from the same numbers.
- **Copyable confirmation:** a message the owner can send to the customer. Nothing is sent automatically.

OrderX never moves money and never messages customers on its own.

## How it works

1. The owner signs in with Google and sets up their business once.
2. They add products and prices to the catalogue.
3. They paste a customer message. The AI only looks up products and prepares a draft. It cannot save anything.
4. The owner reviews and edits the draft, then confirms.
5. Payments are recorded as the customer pays, and the balance updates.

Example: *"Rahul here. Two 1 kg chocolate cakes and one 500 g vanilla cake for pickup tomorrow at 5 pm. Paid ₹500."* gives a total of ₹2,000. Once the ₹500 is verified, ₹1,500 is due.

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js (App Router) with Route Handlers |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database | MongoDB Atlas with Mongoose |
| Authentication | Auth.js (Google sign-in) |
| Validation | Zod |
| AI | One LLM provider (OpenAI or Gemini) behind a small interface |

## Design decisions

- Prices are stored as integer paise to avoid rounding errors.
- Orders snapshot product names, variants and prices, so old orders never change when the catalogue does.
- The business is always taken from the server session, never from the browser.
- The AI has no write access. Only the owner's confirmation creates an order.
- AI usage is limited to 20 requests per business per day.

## Getting started

**Requirements:** Node.js 20+, a MongoDB Atlas cluster, Google OAuth credentials (callback URL `http://localhost:3000/api/auth/callback/google`), and an LLM API key for the AI features.

```bash
git clone https://github.com/<your-username>/orderx.git
cd orderx
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

```env
MONGODB_URI=
AUTH_SECRET=
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
LLM_API_KEY=
```

Then run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scope

Not included in this version: stock counts, payment processing, WhatsApp or Instagram integration, billing, and customer accounts. Item corrections on a confirmed order are done by cancelling and recreating it.

## Author

**Sagar Chaurasia**, Full-Stack (MERN) Developer

[Portfolio](https://sagar-sde.dev-saga.in/) · [GitHub](https://github.com/sagarchaurasia176)
