import { connectionConfig } from "@/config/connection";
import { DataAdapter } from "@/lib/storage/adapter";
import { LocalJsonAdapter } from "@/lib/storage/local-json-adapter";
import { RemoteApiAdapter } from "@/lib/storage/remote-api-adapter";
import { GitHubAdapter } from "@/lib/storage/github-adapter";

let cachedAdapter: DataAdapter | null = null;

export function getDataAdapter(): DataAdapter {
  if (cachedAdapter) return cachedAdapter;

  switch (connectionConfig.driver) {
    case "remote-api":
      cachedAdapter = new RemoteApiAdapter();
      break;
    case "github":
      cachedAdapter = new GitHubAdapter();
      break;
    case "local-json":
    default:
      cachedAdapter = new LocalJsonAdapter();
      break;
  }
  return cachedAdapter;
}
