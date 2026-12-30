# SafarGo Privacy Policy

| Policy detail | Value |
| --- | --- |
| Status | Draft for the SafarGo competition prototype |
| Last updated | 30 December 2026 |
| Controller/operator | `[Insert the responsible person or organisation]` |
| Privacy contact | `[Insert a monitored email address and postal address]` |
| Applicable region | `[Confirm before public launch]` |

This draft describes the SafarGo software in this repository. It is not a final notice for a live marketplace. Before any public deployment, the project owner must identify the data controller, choose the applicable jurisdiction, confirm lawful bases, set retention periods, and publish working contact details. Privacy notice requirements differ by location. This policy does not replace legal advice.

## 1. SafarGo in this prototype

SafarGo is a vehicle marketplace competition prototype. The current frontend normally uses an in-browser sample API. A separate Docker backend can store account and sale-verification data in PostgreSQL, but the frontend is not connected to that backend. The checkout is simulated locally, has no payment provider, and does not create a real sale.

Sample cars, dealerships, users, contact details, prices, and reviews are fictional. Do not treat them as real offers or enter real payment credentials into the checkout form.

## 2. Information the prototype may handle

Depending on which mode is running, SafarGo may handle:

- **Account and profile details:** name, email address, phone number, postal address, optional avatar URL, account role, and a password hash in the backend. The backend does not return the password hash in public user responses.
- **Business profile details:** business or brand name, address, area, contact phone, WhatsApp number, description, logo URL, and approval status.
- **Marketplace activity:** saved cars and businesses, recently viewed vehicles and brands, searches, rental dates, enquiries, and notifications in the frontend sample mode.
- **Sale verification and reviews:** an enquiry, dealership sale attestation, customer confirmation or dispute, admin resolution, review text, rating, and related vehicle/dealership identifiers.
- **Security and operation data:** backend session records (the database stores a hash of the opaque session token), account creation/update times, and limited operational request logs.

The browser sample implementation stores its sample database under the `safargo-sample` key in that browser's local storage. It can include sample accounts, the current sample user, sample order records, and saved activity. Anyone with access to that browser profile may be able to inspect or change local sample data. This is not appropriate storage for real or sensitive information.

The checkout fields are held in page memory for local validation. The current checkout then calls the browser sample API with the selected offer ID only; it does not send cardholder name, card number, expiry, or security code to the API and does not save those fields. Use only the fake values shown by the demo. Do not enter a real card.

## 3. Why information is used

In the prototype, information is used to demonstrate account sign-in, profile display, marketplace interactions, business approval, enquiries, sale confirmation, verified-buyer review eligibility, notifications, and local UI state. The backend uses account and sale-confirmation records to enforce role and ownership checks for its API routes.

No advertising, analytics, or profiling service is configured in this repository. This statement only describes the present code and must be checked again before deployment or adding third-party tools.

## 4. Cookies and browser storage

The backend issues an `HttpOnly` session cookie when a user signs in. It is configured as `SameSite=Lax`, with `Secure` enabled in production mode. The frontend sample mode uses local storage instead of that backend session. Clearing site data removes the browser sample state and may sign the user out of the frontend sample.

This prototype does not set an analytics cookie. Browser, hosting, database, and network providers may keep their own technical logs if the project is deployed; those providers and their retention settings have not yet been selected.

## 5. Sharing and external services

The frontend and backend are separate in the current project. Browser sample data stays in the browser profile unless the user exports or shares it. Data submitted to a running backend is stored in the configured PostgreSQL database.

When a person chooses to open WhatsApp, the browser leaves SafarGo and opens a third-party service. WhatsApp and its provider apply their own terms and privacy practices. SafarGo does not process a car payment through WhatsApp. The user should review that provider's current notices before sending personal information.

Public vehicle and dealership reviews may show the reviewer's display name and review content to other users. A public deployment must decide and disclose exactly which profile fields appear publicly.

The repository does not identify a production hosting provider, database operator, email provider, controller, or international transfer arrangement. Those details must be added before launch.

## 6. Retention and deletion

There is no production retention schedule in this prototype. Browser sample data remains until it is cleared or replaced. Backend records remain in PostgreSQL until an operator deletes them or resets the local database volume. The API does not currently provide a self-service account deletion endpoint.

For local development, clear the site's browser storage to remove the frontend sample database. To remove local PostgreSQL data, run `docker compose down -v` from the repository root. This also deletes all local database records and is not a command for a hosted environment.

For a deployed instance, contact `[Insert privacy contact]` to ask about access, correction, export, or deletion. The operator must verify the request and respond according to applicable law. The request-handling method and any exceptions must be confirmed before public launch.

## 7. Security

The backend prototype uses Argon2id password hashes, opaque session tokens, HttpOnly cookies, request validation, rate limits, origin checks, and role/ownership checks. These measures reduce some risks but do not make the prototype production-ready. Local default credentials, local-only secrets, sample data, missing account deletion tooling, and the lack of a completed security review make public use inappropriate without further work.

Never send passwords, card details, identity documents, or other sensitive data in a review or WhatsApp message. If you believe real personal data was exposed, contact `[Insert security/privacy contact]`.

## 8. Children

SafarGo is not designed for children, and the prototype has no age-checking or parental-consent workflow. A public operator must set and disclose an age policy that meets the laws where the service is offered.

## 9. Changes and contact

This draft may change as the project is developed. The published policy should show its effective date and explain material changes before they take effect.

Questions or requests: **`[Insert monitored privacy email and postal address]`**.

## 10. Launch checklist for the project owner

- Replace every bracketed controller, contact, region, and security-contact placeholder.
- Identify the controller and any processors, hosting providers, database providers, and international transfers.
- Confirm the lawful basis and retention period for each category of personal information.
- Decide how access, correction, export, deletion, and complaints will be handled in the actual product.
- Verify public review/profile visibility and add an account deletion path or documented process.
- Recheck this policy whenever frontend/backend data collection or third-party integrations change.

## Reference material

This draft uses the information categories commonly called out in privacy notices, including controller details, data categories, purposes, sharing, retention, and rights. See the [UK Information Commissioner's Office guidance on privacy notices](https://ico.org.uk/for-organisations/advice-for-small-organisations/privacy-notices-and-cookies/how-to-write-a-privacy-notice-and-what-goes-in-it/) and [GDPR Article 13 on information provided when personal data is collected](https://eur-lex.europa.eu/eli/reg/2016/679/2016-05-04/eng). These references do not determine which laws apply to SafarGo.
