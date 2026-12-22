// serve-handler ships no types; the harness passes it a request, a response and two options
declare module "serve-handler" {
  import type { IncomingMessage, ServerResponse } from "node:http"
  export default function handler(
    req: IncomingMessage,
    res: ServerResponse,
    options: { public: string; cleanUrls: boolean },
  ): Promise<void>
}
