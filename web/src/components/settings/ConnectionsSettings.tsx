import PublicPageAppearance from "../PublicPageAppearance.js";
import TwitchCard from "./TwitchCard.js";
import { PublicPageSwitchCard, SweevLinkCard } from "./LinkCards.js";
import { useIntegration } from "./useIntegration.js";

/** Settings > Connections: Twitch, the SweevElements link and the standalone public quotes page. */
export default function ConnectionsSettings() {
  const integration = useIntegration();
  return (
    <>
      <TwitchCard />
      <SweevLinkCard integration={integration} />
      <PublicPageSwitchCard integration={integration} />
      <PublicPageAppearance enabled={integration.state?.publicPageEnabled ?? null} publicPath={integration.state?.publicPath ?? "/public/quotes"} />
    </>
  );
}
