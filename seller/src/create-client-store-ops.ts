/**
 * The store-operations resources of CrosslyClient (inventory locations and counts, listing revisions, issues and
 * defaults, automation guardrails and activity, the store calendar, offer rules, the Publishing queue), split out of
 * create-client.ts at the 650-line cap. CrosslyClient extends StoreOpsClient; createClient spreads storeOpsResources.
 */
import type { HttpClient } from './client.js';
import {
  AppointmentsResource, AutomationActivityResource, AutomationGuardrailsResource, CalendarResource, DelistOutcomesResource,
  DiscountPromosResource, InventoryLocationsResource, ListingAutomationResource, ListingDefaultsResource,
  ListingIssuesResource, ListingProposalsResource, ListingScheduleResource, ListingRevisionsResource, ListingWordRulesResource,
  OfferRulesResource, PublishTasksResource, RestockOrdersResource, SharingSchedulesResource, StockAdjustmentsResource,
  StockCountsResource,
} from './resources.js';
import { InventoryKitsResource } from './resources/inventory-kits.js';
import { InventoryLabelsResource } from './resources/inventory-labels.js';
import { ReorderPointsResource } from './resources/reorder-points.js';

export interface StoreOpsClient {
  /** Inventory locations: warehouses, zones, shelves and bins; what is in one; move items into one. */
  inventoryLocations: InventoryLocationsResource;
  /** Stock counts (cycle count / stock-take): list, read lines and variance, apply as a recount. */
  stockCounts: StockCountsResource;
  /** Restock purchase orders: create, send, receive into stock with landed cost (posted to Books), pay with Funding. */
  restockOrders: RestockOrdersResource;
  /** Stock adjustments with reasons (received, damaged, lost, recount…) and the adjustments ledger. */
  stockAdjustments: StockAdjustmentsResource;
  /** The To restock list: items at or below their reorder point, with suggested order, velocity and supplier. */
  reorderPoints: ReorderPointsResource;
  /** Inventory kits (composite SKUs): an item made of other items, its stock derived from them; get and set contents. */
  inventoryKits: InventoryKitsResource;
  /** Inventory labels: print SKU / QR item labels and bin labels (PDF or print station); default template. */
  inventoryLabels: InventoryLabelsResource;
  /** Listing revision history: a listing's edits, the store's change sets, undo one, restore an earlier version. */
  listingRevisions: ListingRevisionsResource;
  /** Proposed listing changes: bulk AI improve and staged edits, approved or rejected item by item. */
  listingProposals: ListingProposalsResource;
  /** Delist outcomes: per sale, what happened on every other marketplace, with retry on the failed ones. */
  delistOutcomes: DelistOutcomesResource;
  /** Listing issues: what needs attention across the inventory, each with a one-click fix; dismiss for a while. */
  listingIssues: ListingIssuesResource;
  /** The scheduled queue: publishes, delists and relists booked for later. */
  listingSchedule: ListingScheduleResource;
  /** Listing defaults: the AI's tone, length, instructions and templates, description footers, default marketplaces. */
  listingDefaults: ListingDefaultsResource;
  /** Word alerts: the store's prohibited and risky words per marketplace, and the word check. */ listingWordRules: ListingWordRulesResource;
  /** Automation guardrails: pause / resume, quiet hours, daily limits per marketplace, price safety, today's usage. */ automationGuardrails: AutomationGuardrailsResource;
  /** Sharing schedules: closet / party shares and bumps per marketplace, on a schedule, with Share now. */ sharingSchedules: SharingSchedulesResource;
  /** Sharing & bots activity: what shares, relists, bumps, offers and follows went out, what runs next, what it earned. */
  automationActivity: AutomationActivityResource;
  /** The store calendar: scheduled listings, drops, live shows, sales, rentals, workflow runs, vacation, deadlines, clashes. */ calendar: CalendarResource;
  /** One-click bulk automations on a selection: send offers to likers/watchers, share now, smart relist, price drop. */
  listingAutomation: ListingAutomationResource; discountPromos: DiscountPromosResource;
  /** Appointments buyers book with the store (viewings, consignment intake, authentication, calls): types, hours, bookings. */
  appointments: AppointmentsResource;
  /** Offer rules: per marketplace, price-band discounts to likers / watchers, exclusions, delay and follow-ups. */
  offerRules: OfferRulesResource;
  /** The Publishing queue: crosspost / update / delist / relist tasks by state; retry or discard the failed ones. */
  publishTasks: PublishTasksResource;
}

export function storeOpsResources(http: HttpClient): StoreOpsClient {
  return {
    inventoryLocations: new InventoryLocationsResource(http),
    stockCounts: new StockCountsResource(http),
    restockOrders: new RestockOrdersResource(http),
    stockAdjustments: new StockAdjustmentsResource(http),
    reorderPoints: new ReorderPointsResource(http),
    inventoryKits: new InventoryKitsResource(http),
    inventoryLabels: new InventoryLabelsResource(http),
    listingRevisions: new ListingRevisionsResource(http),
    listingProposals: new ListingProposalsResource(http),
    delistOutcomes: new DelistOutcomesResource(http),
    listingIssues: new ListingIssuesResource(http),
    listingSchedule: new ListingScheduleResource(http),
    listingDefaults: new ListingDefaultsResource(http),
    listingWordRules: new ListingWordRulesResource(http),
    automationGuardrails: new AutomationGuardrailsResource(http),
    sharingSchedules: new SharingSchedulesResource(http), automationActivity: new AutomationActivityResource(http), calendar: new CalendarResource(http), listingAutomation: new ListingAutomationResource(http), discountPromos: new DiscountPromosResource(http),
    appointments: new AppointmentsResource(http),
    offerRules: new OfferRulesResource(http),
    publishTasks: new PublishTasksResource(http),
  };
}
