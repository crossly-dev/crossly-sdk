/**
 * The SDK's store-settings exports, re-exported by index.ts (split out at the 650-line cap): the store integrations,
 * the per-store SKU presets, the mailbox connections, a marketplace account's settings panels and health, and the
 * store's custom channels and fields.
 */
// Settings bundle (2026-11-27): the store integrations, the per-store SKU presets and the mailbox connections.
export type {
  AiChainStep,
  AiCustomConfig,
  AiFeatureResolution,
  AiKey,
  AiKeyEdit,
  AiKeyInput,
  AiKeyList,
  AiKeyResolution,
  AiKeySource,
  AiKeyTest,
  AiRouting,
  AiRoutingInput,
  AiScopeGrant,
  AiScopeRouting,
  IntegrationRow,
  IntegrationsOverview,
} from './resources/ai-integrations.js';
export { AiIntegrationsResource } from './resources/ai-integrations.js';
export type {
  EmailConnectionPatch,
  EmailInboxQuery,
  EmailWatchPlatform,
  ImapCredentialsInput,
  ImapMailboxInput,
} from './resources/email-connections.js';
export { EmailConnectionsResource } from './resources/email-connections.js';
export type { SkuPreset, SkuPresetFields, SkuPresetInput, SkuPresetList, SkuPreview } from './resources/sku-presets.js';
export { SkuPresetsResource } from './resources/sku-presets.js';
// A marketplace account's settings panels (per-platform-panels-wave): /v1/connections/:accountId/settings/:panelId.
export { ConnectionPanelsResource } from './resources/connection-panels.js';
// eBay Business Policies per eBay account: /v1/connections/:accountId/ebay-business-policies (+ /turn-on).
export type {
  ConnectionForecast,
  ConnectionHealthAccount,
  ConnectionsHealthResponse,
} from './resources/connection-health.js';
export { ConnectionHealthResource } from './resources/connection-health.js';
export type {
  ConnectionPanel,
  ConnectionPanelActionId,
  ConnectionPanelActionResult,
  ConnectionPanelId,
  ConnectionPanelPatch,
} from './resources/connection-panels.js';
export type {
  CustomChannel,
  CustomChannelInput,
  CustomChannelStatus,
  CustomField,
  CustomFieldInput,
  CustomFieldPatch,
  CustomFieldType,
  ListingCustomChannel,
  ListingCustomChannelResult,
  ListingCustomData,
} from './resources/custom-data.js';
export { CustomChannelsResource, CustomFieldsResource } from './resources/custom-data.js';
export type { DiscordAlertKey, DiscordAlertSettings, DiscordFeed, DiscordLink } from './resources/discord.js';
export { DiscordResource } from './resources/discord.js';
export type { EbayBusinessPolicies, EbayBusinessPoliciesStatus } from './resources/ebay-business-policies.js';
export { EbayBusinessPoliciesResource } from './resources/ebay-business-policies.js';
