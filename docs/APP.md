# SafarGo

- Version: 0.1.0
- Maturity level: 1 (prototype)
- Last updated: 2026-12-29
- Platform: web, for desktop, tablet and mobile
- Stack: React, TypeScript, Vite, React Router, plain CSS, Vitest

## Purpose

Let people browse and compare cars, purchase a vehicle through SafarGo checkout,
and contact rental agencies with questions. SafarGo is not a ride-hailing service.
The current purchase flow is a payment simulation; a real payment provider is not connected.

## Roles

| Role | Can do |
| --- | --- |
| Guest | Browse, search, and view vehicles, brands and sellers |
| Customer | Also purchase cars in checkout, contact rental sellers, save favorites and see order history |
| Brand | Submit its own vehicles and brand details for approval |
| Dealership | Submit its own sale listings and details for approval |
| Rental agency | Submit its own rental listings and details for approval |
| Admin | Approve submissions; manage users, brands and cars; see enquiries and the action log |

Anyone can sign up as a customer, dealership, rental agency or brand. A business
stays hidden until an admin approves it. Admin accounts are only made by an admin.

The interface only shows or hides things. A backend must enforce every rule.

## Main workflows

1. **Buy a car:** choose a dealership offer, sign in or create a customer account, review the order, enter demo card details, and place a simulated order. The order appears in the customer's profile and grants verified-buyer review access.
2. **Ask about a rental:** choose a rental agency, select dates, and continue the enquiry on WhatsApp. No purchase or rental payment is processed in WhatsApp.
3. **Join as a business:** sign up with the business details, wait for an admin's approval, and correct and resend them if rejected.
4. **List a vehicle:** a business submits a new or changed record, an admin approves or rejects it, and only approved changes go public.
5. **Verify an offline sale:** if a dealership reports a purchase completed outside SafarGo, the customer can confirm or dispute it. This path is separate from completed SafarGo demo checkout orders.
6. **Run the platform:** an admin manages users, brands, cars and the featured brand. Each action is logged.

## Features

| Feature | Status |
| --- | --- |
| Homepage, search, filters, vehicle, brand and seller pages | Done on sample data |
| WhatsApp enquiries and "My enquiries" | Done on sample data |
| Profile, history, favorites, recommendations | Done on sample data |
| Business sign-up with admin approval | Done on sample data |
| Sellers' own photos, descriptions and cars missing from the list | Done on sample data |
| Business and admin dashboards | Done on sample data |
| Car reviews | Done on sample data |
| Business reviews and in-app notifications | Display done; dealership reviews require a confirmed verified purchase; rental-agency reviews are out of scope |
| Purchase checkout | Demo card flow, local sample order records; no real payment provider or charge |

## Data model

Defined in `frontend/src/api/types.ts`.

- **Brand** has many **Vehicles** (a model with its specifications and photos).
- **Seller** is a dealership or a rental agency. An **Offer** is one seller's price, condition, mileage, quantity, photos and description for one vehicle, to buy or to rent.
- **Enquiry** records that a customer opened a WhatsApp chat about an offer.
- **Purchase** records a completed demo checkout. The sample accepts test details in the page but never stores or sends card credentials. The backend has no real payment integration.
- **VerifiedPurchase** records a dealership's completed-sale attestation for a customer and buy offer, linked to a SafarGo enquiry, plus the customer's confirmation. It is not a payment record. “Verified” means both sides confirmed the offline sale in SafarGo; it is not independent proof of payment or vehicle ownership.
- **VehicleReview** is one verified buyer's rating and text for the vehicle tied to a confirmed purchase. One per customer and vehicle; it can be edited.
- **SellerReview** is limited to the dealership on that verified purchase. Rental enquiries do not grant review access, and rental-agency reviews are out of scope.
- **Submission** is a business's proposed change, awaiting an admin.
- A `registration` submission is a new business account. The **Seller** or **Brand** record is created only when it is approved.
- **User** has one role; business users are linked to one brand or seller.

## Architecture

`frontend/src`:

- `api/types.ts`: the data types and the `Api` interface, which is everything the interface needs from a backend
- `api/index.ts`: the one place that chooses the `Api` implementation
- `api/mock/`: sample data and an in-browser implementation of `Api`
- `components/`, `pages/`: interface
- `state/session.tsx`: signed-in user, sign-in popup, favorites, unread count
- `lib/`: dates, formatting, WhatsApp links, image reading, request state

## For the backend developer

The Docker backend is present, but the interface still calls the in-browser
implementation. The next integration step is an `Api` implementation for the
HTTP routes, including a real provider-backed purchase endpoint. Do not treat
`createDemoPurchase()` as a real charge: it records an order in local sample
data and intentionally ignores card fields.

- `api/mock/mockApi.ts` shows the expected behaviour of every call, and its tests describe the rules.
- Failures must be thrown as `ApiError`. The code decides what the user sees: `unauthenticated` asks them to sign in again and keeps what they typed; `network` offers a retry.
- The server must enforce roles, ownership, approval and who can review. The interface does not provide security.
- A WhatsApp enquiry is only a contact record. It never counts as a purchase, payment, booking, or review entitlement.
- A vehicle review requires either a completed SafarGo purchase or an off-platform sale attested by the owning dealership and confirmed by the customer. The server must grant and enforce this eligibility.
- Seller reviews are limited to dealerships and their verified buyers. Rental enquiries do not grant reviews; rental-agency reviews are out of scope.
- The sample API gates reviews on a confirmed sale claim. A real backend must implement the same server-side checks; client state is not an authority.
- The server must refuse `admin` at sign-up, hide businesses until approved, and refuse listings from them until then.
- An offer submission may carry `newVehicle`, a car (and possibly brand) missing from the catalogue. On approval, reuse a matching entry rather than adding a duplicate.
- Approving a brand sign-up whose brand already exists hands that page to the account, unless another account manages it.
- Sorting by price, favorites and popularity happens on the server.
- Prices, quantities, popularity, search order, distances, `datesPassed` and `canReview` come from the server.
- Images are plain URLs when read. When submitted they are currently data URLs, at most 1000 px on the longest side; agree an upload method.
- Lists are returned whole. Agree on paging before there are many vehicles.

## Decisions

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-12-28 | Initial direction: no SafarGo payment feature; Buy/Rent ends on WhatsApp | Superseded by the owner's in-app purchase checkout direction |
| 2026-12-30 | Buy listings use an in-app simulated checkout and create a customer order; rental enquiries can still continue on WhatsApp | Provide a complete competition demo without collecting real payment data |
| 2026-12-28 | The cart, transaction statuses and "Failed Rent" become "My enquiries". A rental whose start date has gone by stays visible, marked "Dates have passed" | SafarGo cannot know what was agreed in a private chat |
| 2026-12-28 | Sign-in is required before purchase checkout or contacting a seller about a rental | Keeps customer orders and enquiries in the customer's profile |
| 2026-12-28 | Subtitles use a dark yellow (`#946200`); orange buttons have black text | Bright yellow, or white on orange, is too faint to read |
| 2026-12-29 | Headings use `#F06000`; the logo and buttons keep `#FF6600` | `#FF6600` on white is just under the contrast minimum for large text |
| 2026-12-29 | The Dealerships search category also lists rental agencies, labelled as such | The specification asks for both to be findable but names three categories |
| 2026-12-29 | Ascending means price, low to high. It is on brand pages and in the search filters | Owner placed it with filtering; price is the assumed field |
| 2026-12-29 | Customers can save cars, brands, dealerships and rental agencies. The favorites sort puts the cars saved by most customers first | Owner's definition of favorites |
| 2026-12-29 | Sellers add their own photos and description to a listing, and can list a car that is not in the catalogue | Approved by the project owner |
| 2026-12-29 | Sign-up asks for the account type. Businesses need an admin's approval before they are public | Approved by the project owner; stops people posing as a business |
| 2026-12-30 | Verified reviews can follow a completed in-app demo order or a dealership-attested offline sale confirmed by the customer | An enquiry alone does not prove a purchase |
| 2026-12-30 | Seller reviews are available only to verified buyers of the dealership; rental enquiries do not grant reviews | Keep buyer verification consistent and defer renter reviews |
| 2026-12-29 | No side-by-side comparison page | Requested by the project owner |
| 2026-12-29 | Car illustrations stay for now | Owner does not need real photos yet |
| 2026-12-29 | The backend is built by someone else; this work covers the frontend only | Requested by the project owner |
| 2026-12-28 | Filters are a dropdown on the homepage and a side panel on wide results pages | Combines the specification with the reference design |

## Open questions

- Choose a payment provider and define its checkout, refund, dispute, fee and fulfillment rules before processing real payments. The current demo deliberately accepts no real card data.
- Business checks: what proof should an admin ask for before approving a brand or dealer?
- Review moderation, and the rating scale: 1 to 5 is assumed.
- Rental return date: currently start date plus number of days (`returnDate` in `lib/dates.ts`).
- Recommendations: exact logic. The sample lists matches for the customer's recent searches.
- Notifications: delivery beyond the in-app list.
- Currency, country and languages.

## Known limitations

- The frontend still uses local sample data and simulated sign-in. The Docker API is not connected to its adapter.
- Checkout creates local demo orders only; there is no gateway, charge, refund or settlement.
- Vehicle pictures are illustrations until real photos are supplied.
- `Logo/SafarGo_stacked.png` is cut off on the right, so it is not used.

## Backlog

- Decisions on the open questions above
- Seller details and a complete stacked logo
- Checks in Safari and Firefox, on real phones and with a screen reader
