# SafarGo Terms of Use

| Policy detail | Value |
| --- | --- |
| Status | Draft for the SafarGo competition prototype |
| Last updated | 30 December 2026 |
| Operator | `[Insert the responsible person or organisation]` |
| Contact | `[Insert a monitored contact address]` |
| Applicable region | `[Confirm before public launch]` |

These draft terms describe the SafarGo software in this repository. They are not ready to govern a public marketplace. The project owner must identify the operator, choose the governing jurisdiction, and obtain appropriate review before launch. Nothing here is legal advice.

## 1. The service

SafarGo is a competition prototype for browsing vehicle listings, dealership and rental-agency offers, account/profile screens, enquiries, and purchase/review workflows. The current site uses fictional sample content and browser-local sample data. It is provided to demonstrate product behavior and is not currently an operational vehicle marketplace.

## 2. Sample listings and information

Cars, prices, quantities, sellers, people, locations, contact details, reviews, and other seed content may be invented or incomplete. A listing in the prototype is not a real offer to sell or rent a vehicle. Do not rely on sample prices, availability, descriptions, distances, condition, or specifications when making a real-world decision.

The current Docker backend and frontend sample UI use separate data stores. Actions in the frontend sample UI are not recorded in the Docker backend database.

## 3. Demo checkout and payments

The checkout is a local simulation for a competition demo. It validates the example values shown on the page and creates a browser-local sample order. It does not contact a payment processor, charge a card, transfer money, reserve a real vehicle, create a real purchase contract, or arrange delivery or handover.

Only use the fake sample payment values shown by the page. Do not enter genuine card details. SafarGo has no real payment provider connected. A future live payment flow would require separate terms describing the seller, payment provider, price, fees, refunds, cancellations, disputes, delivery/handover, and the point when a binding sale is formed.

## 4. WhatsApp and seller enquiries

WhatsApp is an optional contact channel for questions to sellers and rental agencies. Opening WhatsApp takes the user to a separate third-party service under that provider's terms and privacy policy. SafarGo does not make a WhatsApp conversation a payment, booking, completed sale, or proof of ownership.

If SafarGo is later used for real purchases or rentals, the operator must define each party's responsibilities and provide clear cancellation, refund, dispute, consumer-protection, and handover information.

## 5. Accounts and business roles

Users must provide accurate information when using an account. Account credentials are for the account holder and should not be shared. The prototype's seeded accounts and passwords are public development fixtures and must never be used for a real account or hosted production service.

Business roles and approvals in the sample project are demonstrations. A live service would need a documented process to verify businesses, moderate listings, handle impersonation, suspend misuse, and provide an appeal path.

## 6. Reviews and sale confirmation

The prototype intends to restrict vehicle and dealership reviews to verified buyers. A buyer may qualify through a local demo order in the frontend sample, or through an offline sale claim confirmed by the customer in the backend/sample workflow. An offline claim records that a dealership and customer confirmed a sale; it is not an independent check of payment, vehicle delivery, or legal ownership.

Reviews should reflect the reviewer's experience and must not include unlawful, deceptive, threatening, private, or irrelevant material. A live service needs a published moderation, reporting, and dispute process before relying on these draft rules.

## 7. Acceptable use

Do not use the prototype to:

- submit real card numbers, security codes, passwords used elsewhere, identity documents, or other sensitive data;
- impersonate a person, dealership, rental agency, or vehicle brand;
- upload content you do not have permission to use or publish;
- publish fraudulent sale claims, fake reviews, threats, private information, or unlawful content;
- attempt to bypass access controls, disrupt the service, or access another person's account or data.

The current frontend sample is not a security boundary. Local browser records can be changed by the person using that browser.

## 8. Intellectual property and third-party marks

SafarGo's original interface and project code are subject to the repository's [LICENSE](../../LICENSE). Vehicle and company names or marks belong to their respective owners and are used in sample content for identification. Their appearance does not imply endorsement, partnership, or authorization. Check asset and data rights before public use.

## 9. Availability and disclaimers

The prototype may change, reset, be unavailable, or contain errors. To the extent permitted by applicable law, it is provided for demonstration purposes without guarantees that sample data is accurate, complete, current, or fit for a real transaction. Mandatory rights under applicable law are not excluded by this draft.

## 10. Liability

Any limits or exclusions of liability must be reviewed for the laws where SafarGo is offered. Nothing in a final version should exclude liability that cannot legally be excluded. The project owner must replace this section with language suited to the actual operator, service, and jurisdiction before launch.

## 11. Privacy

Use of the prototype is also described in the [Privacy Policy draft](PRIVACY.md). It explains the separation between browser sample data and the Docker API. The actual operator and contact details still need to be identified.

## 12. Changes, suspension, and contact

The operator may update or suspend the prototype. For a public service, material changes and any notice period must follow applicable law and be explained to users.

Questions: **`[Insert a monitored contact address]`**.

## 13. Governing law

**To be completed before launch:** `[Name the governing jurisdiction and courts after confirming the operator's location and the markets where the service will be offered.]`
