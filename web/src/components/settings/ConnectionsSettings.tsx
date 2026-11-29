import TwitchCard from "./TwitchCard.js";
import { PublicPageSwitchCard, SweevLinkCard } from "./LinkCards.js";
import { useIntegration } from "./useIntegration.js";

/** Settings > Connections: Twitch, the SweevElements link and the public quotes page switch. */
export default function ConnectionsSettings() {
  const integration = useIntegration();
  return (
    <>
      <TwitchCard />
      <SweevLinkCard integration={integration} />
      <PublicPageSwitchCard integration={integration} />
    </>
  );
}
