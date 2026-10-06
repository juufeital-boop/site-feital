export type Project = {
  slug: string;
  /** Literal i18n key for the project title */
  titleKey: string;
  /** Literal i18n key for the category line */
  categoryKey: string;
  /** Displayed as-is (no translation needed) */
  year: string;
  /** Gradient utility class used as fallback/accent (defined in src/index.css) */
  gradientClass: string;
  /** Local cover image (public/projects) */
  image: string;
  /** Link to the project on Behance */
  behanceUrl: string;
  /** Literal i18n keys for the overview paragraphs (detail page) */
  overviewKeys: string[];
  /** Literal i18n key for the role / contribution line */
  roleKey: string;
  /** Literal i18n keys for the scope bullets (detail page) */
  scopeKeys: string[];
};

export const designProjects: Project[] = [
  {
    slug: "life-at-hurb",
    titleKey: "projects.lifeAtHurb.title",
    categoryKey: "projects.lifeAtHurb.category",
    year: "2025",
    gradientClass: "gradient-g1",
    image: "/projects/hurb.png",
    behanceUrl:
      "https://www.behance.net/gallery/224184673/Rebranding-Life-at-Hurb-direcao-de-arte-branding",
    overviewKeys: [
      "projects.lifeAtHurb.overviewIntro",
      "projects.lifeAtHurb.overviewDetail",
    ],
    roleKey: "projects.lifeAtHurb.role",
    scopeKeys: [
      "projects.lifeAtHurb.scopeFirst",
      "projects.lifeAtHurb.scopeSecond",
      "projects.lifeAtHurb.scopeThird",
    ],
  },
  {
    slug: "reframe",
    titleKey: "projects.reframe.title",
    categoryKey: "projects.reframe.category",
    year: "2023",
    gradientClass: "gradient-g2",
    image: "/projects/reframe.png",
    behanceUrl: "https://www.behance.net/gallery/135411303/Id-Visual-ReFrame",
    overviewKeys: [
      "projects.reframe.overviewP1",
      "projects.reframe.overviewP2",
      "projects.reframe.overviewP3",
    ],
    roleKey: "projects.reframe.role",
    scopeKeys: [
      "projects.reframe.scopeFirst",
      "projects.reframe.scopeSecond",
      "projects.reframe.scopeThird",
    ],
  },
  {
    slug: "porta-a-porta",
    titleKey: "projects.portaAPorta.title",
    categoryKey: "projects.portaAPorta.category",
    year: "2024",
    gradientClass: "gradient-g4",
    image: "/projects/porta-a-porta.png",
    behanceUrl:
      "https://www.behance.net/gallery/141133175/Id-Visual-Porta-a-Porta",
    overviewKeys: [
      "projects.portaAPorta.overviewP1",
      "projects.portaAPorta.overviewP2",
      "projects.portaAPorta.overviewP3",
      "projects.portaAPorta.overviewP4",
      "projects.portaAPorta.overviewP5",
      "projects.portaAPorta.overviewP6",
    ],
    roleKey: "projects.portaAPorta.role",
    scopeKeys: [
      "projects.portaAPorta.scopeFirst",
      "projects.portaAPorta.scopeSecond",
      "projects.portaAPorta.scopeThird",
    ],
  },
  {
    slug: "sicoob",
    titleKey: "projects.sicoob.title",
    categoryKey: "projects.sicoob.category",
    year: "2024",
    gradientClass: "gradient-g2",
    image: "/projects/sicoob.jpg",
    behanceUrl: "https://www.behance.net/gallery/201812899/Estande-Sicoob-SuperXP",
    overviewKeys: [
      "projects.sicoob.overviewP1",
      "projects.sicoob.overviewP2",
      "projects.sicoob.overviewP3",
    ],
    roleKey: "projects.sicoob.role",
    scopeKeys: [
      "projects.sicoob.scopeFirst",
      "projects.sicoob.scopeSecond",
      "projects.sicoob.scopeThird",
    ],
  },
  {
    slug: "mulherando",
    titleKey: "projects.mulherando.title",
    categoryKey: "projects.mulherando.category",
    year: "2021",
    gradientClass: "gradient-g4",
    image: "/projects/mulherando.png",
    behanceUrl: "https://www.behance.net/gallery/127656603/Id-Visual-Coletivo-Mulherando",
    overviewKeys: ["projects.mulherando.overviewP1"],
    roleKey: "projects.mulherando.role",
    scopeKeys: [
      "projects.mulherando.scopeFirst",
      "projects.mulherando.scopeSecond",
      "projects.mulherando.scopeThird",
    ],
  },
  {
    slug: "vovo-tata",
    titleKey: "projects.vovoTata.title",
    categoryKey: "projects.vovoTata.category",
    year: "2025",
    gradientClass: "gradient-g3",
    image: "/projects/vovo-tata.png",
    behanceUrl: "https://www.behance.net/gallery/217496003/Logo-Vovo-Tata",
    overviewKeys: [
      "projects.vovoTata.overviewP1",
      "projects.vovoTata.overviewP2",
      "projects.vovoTata.overviewP3",
    ],
    roleKey: "projects.vovoTata.role",
    scopeKeys: [
      "projects.vovoTata.scopeFirst",
      "projects.vovoTata.scopeSecond",
      "projects.vovoTata.scopeThird",
    ],
  },
  {
    slug: "mobile-escape-room",
    titleKey: "projects.mobileEscapeRoom.title",
    categoryKey: "projects.mobileEscapeRoom.category",
    year: "2021",
    gradientClass: "gradient-g1",
    image: "/projects/mobile-escape-room.png",
    behanceUrl: "https://www.behance.net/gallery/128810815/Mobile-Escape-Room",
    overviewKeys: [
      "projects.mobileEscapeRoom.overviewP1",
      "projects.mobileEscapeRoom.overviewP2",
    ],
    roleKey: "projects.mobileEscapeRoom.role",
    scopeKeys: [
      "projects.mobileEscapeRoom.scopeFirst",
      "projects.mobileEscapeRoom.scopeSecond",
      "projects.mobileEscapeRoom.scopeThird",
    ],
  },
];

export const illustrationProjects: Project[] = [
  {
    slug: "spotify-amplifika",
    titleKey: "projects.spotifyAmplifika.title",
    categoryKey: "projects.spotifyAmplifika.category",
    year: "2024",
    gradientClass: "gradient-g3",
    image: "/projects/spotify-amplifika.png",
    behanceUrl:
      "https://www.behance.net/gallery/194305277/Spotify-Amplifika-Labs",
    overviewKeys: [
      "projects.spotifyAmplifika.overviewP1",
      "projects.spotifyAmplifika.overviewP2",
    ],
    roleKey: "projects.spotifyAmplifika.role",
    scopeKeys: [
      "projects.spotifyAmplifika.scopeFirst",
      "projects.spotifyAmplifika.scopeSecond",
      "projects.spotifyAmplifika.scopeThird",
    ],
  },
  {
    slug: "maya-angelou",
    titleKey: "projects.mayaAngelou.title",
    categoryKey: "projects.mayaAngelou.category",
    year: "2024",
    gradientClass: "gradient-g5",
    image: "/projects/maya-angelou.png",
    behanceUrl: "https://www.behance.net/gallery/193438193/Colecao-Maya-Angelou",
    overviewKeys: [
      "projects.mayaAngelou.overviewP1",
      "projects.mayaAngelou.overviewP2",
    ],
    roleKey: "projects.mayaAngelou.role",
    scopeKeys: [
      "projects.mayaAngelou.scopeFirst",
      "projects.mayaAngelou.scopeSecond",
      "projects.mayaAngelou.scopeThird",
    ],
  },
  {
    slug: "orquestra-voadora",
    titleKey: "projects.orquestraVoadora.title",
    categoryKey: "projects.orquestraVoadora.category",
    year: "2025",
    gradientClass: "gradient-g4",
    image: "/projects/orquestra-voadora.png",
    behanceUrl:
      "https://www.behance.net/gallery/227721279/Orquestra-Voadora-Identidade-Visual-do-Carnaval-2025",
    overviewKeys: [
      "projects.orquestraVoadora.overviewP1",
      "projects.orquestraVoadora.overviewP2",
      "projects.orquestraVoadora.overviewP3",
    ],
    roleKey: "projects.orquestraVoadora.role",
    scopeKeys: [
      "projects.orquestraVoadora.scopeFirst",
      "projects.orquestraVoadora.scopeSecond",
      "projects.orquestraVoadora.scopeThird",
    ],
  },
  {
    slug: "esmeralda",
    titleKey: "projects.esmeralda.title",
    categoryKey: "projects.esmeralda.category",
    year: "2020",
    gradientClass: "gradient-g5",
    image: "/projects/esmeralda.png",
    behanceUrl: "https://www.behance.net/gallery/106465293/O-Roubo-da-Esmeralda",
    overviewKeys: [
      "projects.esmeralda.overviewIntro",
      "projects.esmeralda.overviewDetail",
    ],
    roleKey: "projects.esmeralda.role",
    scopeKeys: [
      "projects.esmeralda.scopeFirst",
      "projects.esmeralda.scopeSecond",
      "projects.esmeralda.scopeThird",
    ],
  },
  {
    slug: "vovo-tata",
    titleKey: "projects.vovoTata.title",
    categoryKey: "projects.vovoTata.category",
    year: "2025",
    gradientClass: "gradient-g3",
    image: "/projects/vovo-tata.png",
    behanceUrl: "https://www.behance.net/gallery/217496003/Logo-Vovo-Tata",
    overviewKeys: [
      "projects.vovoTata.overviewP1",
      "projects.vovoTata.overviewP2",
      "projects.vovoTata.overviewP3",
    ],
    roleKey: "projects.vovoTata.role",
    scopeKeys: [
      "projects.vovoTata.scopeFirst",
      "projects.vovoTata.scopeSecond",
      "projects.vovoTata.scopeThird",
    ],
  },
  {
    slug: "turma-da-cebola",
    titleKey: "projects.turmaDaCebola.title",
    categoryKey: "projects.turmaDaCebola.category",
    year: "2025",
    gradientClass: "gradient-g5",
    image: "/projects/turma-da-cebola.png",
    behanceUrl: "https://www.behance.net/gallery/220910699/Turma-da-Cebola",
    overviewKeys: ["projects.turmaDaCebola.overviewP1"],
    roleKey: "projects.turmaDaCebola.role",
    scopeKeys: [
      "projects.turmaDaCebola.scopeFirst",
      "projects.turmaDaCebola.scopeSecond",
      "projects.turmaDaCebola.scopeThird",
    ],
  },
];

export const projects = [...designProjects, ...illustrationProjects];

export const getProjectBySlug = (slug: string | undefined) =>
  projects.find((project) => project.slug === slug);

/** Returns the next project within the same section (design / illustration). */
export const getNextProject = (slug: string | undefined) => {
  const section = designProjects.some((p) => p.slug === slug)
    ? designProjects
    : illustrationProjects;
  const index = section.findIndex((project) => project.slug === slug);
  if (index === -1) return undefined;
  return section[(index + 1) % section.length];
};
