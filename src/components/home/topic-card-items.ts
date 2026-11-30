/** One topic and where its card links to (worked out on the server: sign-up first for visitors). */
export interface TopicCardItem {
  topic: string;
  href: string;
  chatHref: string;
  callHref: string;
}

/** Builds the card links for each topic. `wrap` turns a booking path into the href to use. */
export function topicCardItems(topics: readonly string[], wrap: (path: string) => string): TopicCardItem[] {
  return topics.map((topic) => {
    const base = `/book?topic=${encodeURIComponent(topic)}`;
    return { topic, href: wrap(base), chatHref: wrap(`${base}&mode=CHAT`), callHref: wrap(`${base}&mode=CALL`) };
  });
}
