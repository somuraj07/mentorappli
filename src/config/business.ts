/**
 * Who runs Shaakyia. Shown in the site footer, every legal page and emails.
 *
 * Replace every "TODO:" value before launch. Legal pages show a visible
 * warning while any placeholder is left (see hasPlaceholders), so this can't
 * ship half-filled by accident. Indian law (IT Rules 2021, Consumer Protection
 * (E-Commerce) Rules 2020, DPDP Act 2023) expects the legal name, address,
 * contact details and a named grievance officer to be published.
 */
export const BUSINESS = {
  brand: "Shaakyia",
  legalName: "TODO: Registered business name (e.g. Shaakyia Advisory Pvt Ltd or your name as sole proprietor)",
  address: "TODO: Registered address, City, State, PIN",
  supportEmail: "TODO: support@your-domain.in",
  phone: "TODO: +91 XXXXX XXXXX",
  /** GSTIN if registered; leave empty if not registered. */
  gstin: "",
  grievanceOfficer: {
    name: "TODO: Grievance officer's full name",
    email: "TODO: grievance@your-domain.in",
  },
  /** Courts with jurisdiction over disputes. */
  jurisdiction: "TODO: City, State",
  /** Bump when a policy changes materially; users accept this version at sign-up. */
  policyVersion: "2026-11-26",
  policyUpdated: "26 November 2026",
} as const;

export const hasPlaceholders = (): boolean => JSON.stringify(BUSINESS).includes("TODO:");
