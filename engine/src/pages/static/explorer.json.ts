/** the explorer's tree, which its script fetches when a folder is opened */
import type { APIRoute } from "astro"
import { siteShell } from "../../siteShell"

export const GET: APIRoute = async () => Response.json((await siteShell()).tree)
