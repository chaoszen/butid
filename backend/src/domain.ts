export interface Account { id: string; status: "active" | "disabled" }
export interface ApiKey { id: string; accountId: string; groupId: string; digest: string; expiresAt: number | null }
export interface Group { id: string; name: string; enabled: boolean }
export interface Model { id: string; name: string }
export interface Provider { id: string; name: string }
export interface Channel { id: string; providerId: string; baseUrl: string; credentialRef: string }
export interface Route { id: string; groupId: string; modelId: string; channelId: string; upstreamModel: string; priority: number }
export interface TokenUsage { input: number; output: number; cacheRead?: number; cacheWrite?: number }
export interface PriceSnapshot { id: string; inputMicroUsdPerMillion: number; outputMicroUsdPerMillion: number; cacheReadMicroUsdPerMillion?: number; cacheWriteMicroUsdPerMillion?: number }
export interface UpstreamAdapter {
  forward(request: Request, route: Route, channel: Channel, credential: string): Promise<Response>;
}
