import { github, linkedin, origin } from "./data";

// One public identity across the portfolio, About page and signed build notes.
export const person = {
  "@type": "Person",
  "@id": origin + "/#person",
  name: "Malay Raval",
  jobTitle: "Software developer",
  url: origin + "/",
  image: origin + "/malay-raval.webp",
  homeLocation: { "@type": "Place", name: "Jamnagar, India" },
  affiliation: { "@type": "Organization", name: "Ledgion", url: "https://ledgion.in/" },
  sameAs: [github, linkedin],
};

export function profilePage(path: "/" | "/about/") {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": origin + path + "#profile",
    url: origin + path,
    mainEntity: person,
  };
}

export function jsonLd(data: object) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
