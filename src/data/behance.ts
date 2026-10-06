/**
 * Full Behance gallery content for each project detail page.
 * Images are served from the Behance CDN; videos are embedded on Behance
 * (Adobe/Vimeo player) so we surface a poster + link to the original.
 */

export type BehanceModule =
  | { type: "image"; src: string; captionKey?: string; featured?: boolean; narrow?: boolean; full?: boolean }
  | { type: "video"; poster: string; href: string; captionKey?: string; featured?: boolean; src?: string }
  | { type: "text"; textKey: string }
  | {
      type: "grid";
      columns: 1 | 2 | 3 | 4 | 6;
      items: BehanceModule[];
      /** 1-column grids: center + cap width instead of full-bleed */
      narrow?: boolean;
      /** Draw a decorative highlighted band behind the block */
      highlight?: boolean;
    };

const CDN = "https://mir-s3-cdn-cf.behance.net/project_modules";

export const behanceContent: Record<
  string,
  { hero?: string; frameless?: boolean; tight?: boolean; modules: BehanceModule[] }
> = {
  "life-at-hurb": {
    modules: [
      {
        type: "image",
        src: "https://cdn.enter.pro/visual_resources/100547415/9b29b520af8845deb8d89e06c2c48286/9c643ecb.png",
        featured: true,
      },
      {
        type: "grid",
        columns: 2,
        items: [
          { type: "image", src: `${CDN}/max_3840_webp/b134ff224184673.68083b2c51297.png` },
          { type: "image", src: `${CDN}/max_3840_webp/6cf748224184673.68083b2c50b0b.png` },
        ],
      },
      { type: "image", src: `${CDN}/fs_webp/4fbc4b224184673.6806f84acd4a8.png`, featured: true },
      { type: "image", src: `${CDN}/max_3840_webp/815531224184673.68083b2c51bb7.png` },
      { type: "image", src: `${CDN}/1400/ef38bc224184673.6806f0eb91f2b.gif` },
      { type: "image", src: `${CDN}/1400_webp/50eef0224184673.6806f84accf23.png` },
      { type: "image", src: `${CDN}/1400/e7a257224184673.68070195b05a1.gif` },
      { type: "image", src: `${CDN}/1400_webp/087837224184673.68084a6eb0964.png` },
    ],
  },

  reframe: {
    modules: [
      { type: "image", src: `${CDN}/disp/812f50135411303.61e76642940f4.png` },
      { type: "image", src: `${CDN}/disp/76e955135411303.61e766429377f.png` },
      { type: "image", src: `${CDN}/disp/5a6c74135411303.61e7664294b78.png` },
      { type: "image", src: `${CDN}/1400_webp/aa1956135411303.61e767204c0ed.png` },
      { type: "image", src: `${CDN}/1400_webp/a7837a135411303.61e7664551634.png` },
      { type: "image", src: `${CDN}/disp/721b5c135411303.61e778391d09e.gif` },
      { type: "image", src: `${CDN}/disp/7a8787135411303.61e778391c6e3.gif` },
      { type: "image", src: `${CDN}/disp/47f0ff135411303.62327e23efcd4.png` },
      { type: "image", src: `${CDN}/disp/74b0b0135411303.62327e23f03c8.png` },
      { type: "image", src: `${CDN}/max_1200/1caf33135411303.61e76644e4420.png` },
      { type: "image", src: `${CDN}/max_1200/210eb0135411303.61e76644e4a82.png` },
      { type: "image", src: `${CDN}/source/1d7f05135411303.61e77927d92db.gif` },
      { type: "image", src: `${CDN}/disp/844528135411303.62327e26844e3.png` },
      { type: "image", src: `${CDN}/disp/986124135411303.61f800a5dda5d.png` },
      { type: "image", src: `${CDN}/max_1200_webp/a9429e135411303.61e778396eec4.png` },
    ],
  },

  "porta-a-porta": {
    modules: [
      { type: "image", src: `${CDN}/max_1200/11f11b141133175.624dfd7173407.gif`, featured: true },
      { type: "image", src: `${CDN}/max_1200/e6390c141133175.624dfd7174944.gif`, featured: true },
      { type: "image", src: `${CDN}/max_1200/95670e141133175.624dfd717564c.gif`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/8320f5141133175.624dfd7176c5a.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200/af4b6e141133175.624dfd7176395.gif`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/928747141133175.624dfd71741ca.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200/5f1b9e141133175.624dfd7173c0f.gif`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/2218e8141133175.624dfd7177296.png` },
      { type: "image", src: `${CDN}/1400_webp/33ffbd141133175.624dfd71750b9.png` },
      { type: "image", src: `${CDN}/1400_webp/970e02141133175.624dfd71789c6.png` },
      { type: "image", src: `${CDN}/1400_webp/de5837141133175.624dfd7177856.png` },
      { type: "image", src: `${CDN}/max_1200/2571a8141133175.624dfd7175c30.gif` },
      { type: "image", src: `${CDN}/1400_webp/33a928141133175.624dfd717822c.png` },
      { type: "image", src: `${CDN}/disp/c9d622141133175.624dfd7107375.png` },
      { type: "image", src: `${CDN}/disp/3ca433141133175.624dfd7107cac.png` },
      { type: "image", src: `${CDN}/disp/7c1c82141133175.624dfd7106c39.png` },
      { type: "image", src: `${CDN}/disp/e8346a141133175.624dfd70954ae.png` },
      { type: "image", src: `${CDN}/disp/0f6fe8141133175.624dfd7094cae.png` },
      { type: "image", src: `${CDN}/disp/8136db141133175.624dfd7095c6e.png` },
    ],
  },

  sicoob: {
    modules: [
      {
        type: "image",
        src: "https://cdn.enter.pro/visual_resources/100547415/9b29b520af8845deb8d89e06c2c48286/4c0ba10b.png",
        featured: true,
      },
      {
        type: "image",
        src: "https://cdn.enter.pro/visual_resources/100547415/9b29b520af8845deb8d89e06c2c48286/d7b77ac9.png",
        narrow: true,
      },
      { type: "image", src: `${CDN}/1400_webp/73d5bb201812899.69f21398d52ac.png` },
      { type: "image", src: `${CDN}/max_1200_webp/888100201812899.69f21398d6058.png` },
      { type: "image", src: `${CDN}/max_3840_webp/2acfff201812899.667b3064acd9e.jpg` },
      {
        type: "video",
        poster: `${CDN}/max_3840_webp/845030201812899.667b3064ac481.jpg`,
        href: "https://www.behance.net/gallery/201812899/Estande-Sicoob-SuperXP",
        captionKey: "detail.videoOnBehance",
      },
      { type: "image", src: `${CDN}/1400_webp/b61b87201812899.69f21398d43c5.png` },
      { type: "image", src: `${CDN}/max_3840_webp/f31fc1201812899.667b30669b4aa.jpg` },
      { type: "image", src: `${CDN}/max_1200_webp/ebbe13201812899.667b30669b96e.jpg` },
      { type: "image", src: `${CDN}/hd_webp/c3ea6f201812899.69f21398d177b.jpeg` },
      { type: "image", src: `${CDN}/disp/71a7ed201812899.667c250e8e271.gif` },
      { type: "image", src: `${CDN}/disp/2792ee201812899.667c250e8db94.gif` },
      { type: "image", src: `${CDN}/disp/61d6a7201812899.667c250e8e8f5.gif` },
      { type: "image", src: `${CDN}/max_632_webp/80a608201812899.69f21398d23a3.png` },
    ],
  },

  mulherando: {
    modules: [
      { type: "image", src: `${CDN}/disp/f8a8f8127656603.61463f92e9ae0.png`, featured: true, full: true },
      {
        type: "grid",
        columns: 2,
        items: [
          { type: "image", src: `${CDN}/disp/e8a5d8127656603.61463f947598c.png` },
          { type: "image", src: `${CDN}/disp/82372b127656603.61463f9475fe2.png` },
        ],
      },
      {
        type: "grid",
        columns: 3,
        items: [
          { type: "image", src: `${CDN}/1400/10d285127656603.61463f92a6bf1.png` },
          { type: "image", src: `${CDN}/1400/7636f3127656603.61463f92a64bf.png` },
          { type: "image", src: `${CDN}/1400/574e60127656603.61463f92a7234.png` },
        ],
      },
      { type: "image", src: `${CDN}/max_1200_webp/e9604b127656603.61463f956e601.png`, featured: true },
      {
        type: "image",
        src: `${CDN}/1400_webp/63b751127656603.61463f956dd5c.png`,
        captionKey: "projects.mulherando.behanceCaption",
      },
      { type: "image", src: `${CDN}/disp/4025a7127656603.61463f93d2367.png` },
      { type: "image", src: `${CDN}/disp/69208f127656603.61463f94e6a5e.png` },
      { type: "image", src: `${CDN}/fs/65c76b127656603.61463f94e4777.png` },
      { type: "image", src: `${CDN}/disp/ef0639127656603.61463f94e4dd3.png` },
      { type: "image", src: `${CDN}/disp/73dee3127656603.61463f94e3376.png` },
      { type: "image", src: `${CDN}/disp/e6ccbe127656603.61463f94e5ee5.png` },
      { type: "image", src: `${CDN}/disp/42e733127656603.61463f94e5438.png` },
      { type: "image", src: `${CDN}/disp/5f267d127656603.61463f94e58db.png` },
      { type: "image", src: `${CDN}/fs/bb101c127656603.61463f94e3815.png` },
      { type: "image", src: `${CDN}/disp/5abc0c127656603.61463f94e3f75.png` },
      { type: "image", src: `${CDN}/disp/a0e1bf127656603.61463f94e6508.png` },
      { type: "image", src: `${CDN}/disp/11323b127656603.61463f94e6e7e.png` },
    ],
  },

  "vovo-tata": {
    hero: "https://cdn.enter.pro/visual_resources/100547415/9b29b520af8845deb8d89e06c2c48286/75d93956.png",
    frameless: true,
    modules: [
      {
        type: "image",
        src: "https://cdn.enter.pro/visual_resources/100547415/9b29b520af8845deb8d89e06c2c48286/5da9bd7d.png",
        featured: true,
      },
      {
        type: "grid",
        columns: 4,
        items: [
          {
            type: "image",
            src: "https://cdn.enter.pro/visual_resources/100547415/9b29b520af8845deb8d89e06c2c48286/14eb539f.png",
          },
          {
            type: "image",
            src: "https://cdn.enter.pro/visual_resources/100547415/9b29b520af8845deb8d89e06c2c48286/7c2b96ac.png",
          },
          {
            type: "image",
            src: "https://cdn.enter.pro/visual_resources/100547415/9b29b520af8845deb8d89e06c2c48286/5a57c2d3.png",
          },
          {
            type: "image",
            src: "https://cdn.enter.pro/visual_resources/100547415/9b29b520af8845deb8d89e06c2c48286/7a131255.png",
          },
        ],
      },
      {
        type: "grid",
        columns: 4,
        items: [
          { type: "image", src: `${CDN}/1400_webp/489ccd217496003.67915b6b1cd73.png` },
          { type: "image", src: `${CDN}/1400_webp/486e36217496003.67915b6b1d23c.png` },
          { type: "image", src: `${CDN}/1400_webp/827a0f217496003.67915b6b1d6f6.png` },
          { type: "image", src: `${CDN}/1400_webp/b72b5d217496003.67915b6b1bf14.png` },
        ],
      },
      {
        type: "grid",
        columns: 1,
        highlight: true,
        items: [
          {
            type: "image",
            src: "https://cdn.enter.pro/visual_resources/100547415/9b29b520af8845deb8d89e06c2c48286/f9fa5858.png",
          },
          {
            type: "image",
            src: "https://cdn.enter.pro/visual_resources/100547415/9b29b520af8845deb8d89e06c2c48286/39fd6b37.png",
          },
          { type: "image", src: `${CDN}/max_1200_webp/9bf1b7217496003.67915b6b1e350.png` },
        ],
      },
      { type: "image", src: `${CDN}/max_1200_webp/5792b6217496003.6a727cadaa162.png` },
    ],
  },

  "mobile-escape-room": {
    modules: [
      { type: "image", src: `${CDN}/1400_webp/3d6bf7128810815.615dcc5fb195c.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/9e94ce128810815.615dccb67fff6.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/7193c3128810815.615dcc5fb2731.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/d6a787128810815.615dcc5fb2d65.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/359a04128810815.615dcc5fb20b3.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200/b57a46128810815.615dcc5f01676.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200/7e1f45128810815.615dcc5f01e95.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200/cc3b2d128810815.615dcc5f02688.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/37a5f5128810815.615dcc5fb1321.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200/82751f128810815.615dcc5f556e2.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200/885727128810815.615dcc5f55fe2.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/60ccbc128810815.615dcc5fb075b.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/6135f4128810815.615dcc5fb0d2e.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/fd6fbf128810815.6258961bceb35.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/9d6a64128810815.62327847c9750.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/fb0359128810815.62327847c9113.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/e75279128810815.615dcc5fafd39.png`, featured: true },
    ],
  },

  "spotify-amplifika": {
    modules: [
      { type: "image", src: `${CDN}/1400_webp/e90235194305277.65f9f72f7c249.png`, featured: true, full: true },
      {
        type: "grid",
        columns: 4,
        items: [
          { type: "image", src: `${CDN}/max_1200_webp/5f76ef194305277.65f9eec71b48c.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/e5ebf3194305277.65f9eec717970.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/ef1f9e194305277.65f9eec718ce0.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/0fa2bc194305277.65f9eec71a012.png` } ,
        ],
      },
      {
        type: "grid",
        columns: 3,
        items: [
          { type: "image", src: `${CDN}/disp/dea0dc194305277.65fa19eb1f359.gif` } ,
          { type: "image", src: `${CDN}/disp/ae921a194305277.65fa19eb1e811.gif` } ,
          { type: "image", src: `${CDN}/disp/55f33b194305277.65fa19eb1dc6c.gif` } ,
        ],
      },
      {
        type: "grid",
        columns: 2,
        items: [
          { type: "image", src: `${CDN}/max_1200_webp/0e2adf194305277.65fb1b2810a56.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/3565d2194305277.65fb1b281005a.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/7fb55a194305277.65fb1b280f584.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/93d04f194305277.65fb1b281143c.png` } ,
        ],
      },
      {
        type: "grid",
        columns: 4,
        items: [
          { type: "image", src: `${CDN}/disp/7a3ead194305277.65fa19ec8e62f.gif` } ,
          { type: "image", src: `${CDN}/disp/5e1e11194305277.65fa19ec90c21.gif` } ,
          { type: "image", src: `${CDN}/disp/761172194305277.65fa19ec8ef25.gif` } ,
          { type: "image", src: `${CDN}/disp/a4c83c194305277.65fa19ec8fb94.gif` } ,
        ],
      },
      {
        type: "video",
        featured: true,
        poster: `${CDN}/max_1200_webp/f5cd5f194305277.65f9eec8caf8f.png`,
        href: "https://www.behance.net/gallery/194305277/Spotify-Amplifika-Labs",
        captionKey: "detail.videoOnBehance",
      },
      {
        type: "grid",
        columns: 6,
        items: [
          { type: "image", src: `${CDN}/max_1200_webp/c29f18194305277.65f9eecbbd292.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/f0856c194305277.65f9eecbbdb51.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/7ebc18194305277.65f9eecbbc981.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/4eea19194305277.65f9eecbbbdd5.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/cc0aa2194305277.65f9eecc497a0.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/17ba65194305277.65f9eecc4ade9.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/0c4b3e194305277.65f9eecc4a1a1.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/336ed4194305277.65f9eecc48a53.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/a3bbe3194305277.65f9eecce84dc.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/f9701d194305277.65f9eeccea3d8.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/762f85194305277.65f9eecce9430.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/59bf15194305277.65f9eecceb710.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/0dd573194305277.65f9eec8c1273.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/c0e344194305277.65f9eec8c1df7.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/e20d83194305277.65f9eec8bc5ae.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/b05807194305277.65f9eec8c400a.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/4fd254194305277.65f9eec8ca62a.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/6ad571194305277.65f9eec8c53ce.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/aaff99194305277.65f9eec8bf4e7.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/f98d7f194305277.65f9eec8bd2c6.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/8b6392194305277.65f9eec8c8dc0.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/88d19f194305277.65f9eec8c99ee.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/94a96e194305277.65f9eec8c289e.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/af065f194305277.65f9eec8be796.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/31f5ab194305277.65f9eec8bbb5e.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/1c0f61194305277.65f9eec8bb0d7.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/da9777194305277.65f9eec8c6a27.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/73eadd194305277.65f9eec8bdd2d.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/29ab77194305277.65f9eec8c044f.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/7d33c9194305277.65f9eec8c4a3b.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/9eb79b194305277.65f9eec8c7754.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/55dc0d194305277.65f9eec8c5dad.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/851351194305277.65f9eec8cbb89.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/2a4065194305277.65f9eec8c3317.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/01c063194305277.65f9eec8c815b.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/f20a53194305277.65f9eec8e8ace.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/3725ef194305277.65f9eec8cda62.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/e8325d194305277.65f9eec8d1232.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/1bec3e194305277.65f9eec8cf310.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/4cc48a194305277.65f9eec8d4019.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/f66047194305277.65f9eec8ce6d1.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/939b11194305277.65f9eec8cccca.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/5c6ed0194305277.65f9eec8d8e0e.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/0e8a86194305277.65f9eec8d4987.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/91f8c7194305277.65f9eec8da6a1.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/008735194305277.65f9eec8d33e8.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/699723194305277.65f9eec8cfc86.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/f51ee2194305277.65f9eec8d6b37.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/6f89ec194305277.65f9eec8d087a.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/c20104194305277.65f9eec8dd395.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/e3800e194305277.65f9eec8db153.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/5aa640194305277.65f9eec8d1e2c.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/a317bb194305277.65f9eec8d2a34.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/19ab5c194305277.65f9eec8de688.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/4e751b194305277.65f9eec8d9a1a.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/27e325194305277.65f9eec8d587b.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/fb84a4194305277.65f9eec8dbb1d.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/49b234194305277.65f9eec8ddd06.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/0867cd194305277.65f9eec8df2d0.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/4ce482194305277.65f9eec8d7b2a.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/145122194305277.65f9eec8e127b.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/fef31e194305277.65f9eec8e0914.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/d4dad4194305277.65f9eec8e319b.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/aa110b194305277.65f9eec8dc772.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/86c276194305277.65f9eec8e5f5f.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/5a3508194305277.65f9eec8dfc53.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/371c23194305277.65f9eec8e1c48.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/6475ba194305277.65f9eec8e7505.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/cabfa4194305277.65f9eec8e6b77.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/d1a561194305277.65f9eec8e2593.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/ff2262194305277.65f9eec8e5339.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/9e821a194305277.65f9eec8e8139.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/1ba098194305277.65f9eec8e3d9c.png` } ,
          { type: "image", src: `${CDN}/max_1200_webp/d05f71194305277.65f9eec8e49d5.png` } ,
        ],
      },
    ],
  },

  "maya-angelou": {
    hero: "https://mir-s3-cdn-cf.behance.net/project_modules/1400_webp/32d3ea193438193.65ef1f7c9726d.png",
    modules: [
      { type: "image", src: `${CDN}/max_3840_webp/681185193438193.65ef2e4650c62.png`, featured: true, full: true },
      {
        type: "grid",
        columns: 3,
        items: [
          { type: "image", src: `${CDN}/max_3840_webp/5642c3193438193.65ef1f7b34b4b.png` } ,
          { type: "image", src: `${CDN}/max_3840_webp/9778c9193438193.65ef1f7b33adf.png` } ,
          { type: "image", src: `${CDN}/max_3840_webp/48c2dc193438193.65ef1f7b32ba0.png` } ,
        ],
      },
      {
        type: "grid",
        columns: 3,
        items: [
          { type: "image", src: `${CDN}/max_3840_webp/138a1e193438193.65ef2e47565ac.png` } ,
          { type: "image", src: `${CDN}/max_3840_webp/d5c3de193438193.65ef2e4754bfc.png` } ,
          { type: "image", src: `${CDN}/max_3840_webp/fcb406193438193.65ef2e47558c2.png` } ,
        ],
      },
      { type: "image", src: `${CDN}/1400_webp/e5d5c8193438193.65ef3c2331226.png`, featured: true, full: true },
      {
        type: "grid",
        columns: 2,
        items: [
          { type: "image", src: `${CDN}/max_3840_webp/b8abf9193438193.65ef1f7be75d1.png` } ,
          { type: "image", src: `${CDN}/1400_webp/4d77a5193438193.65ef2e481a2be.png` } ,
        ],
      },
      { type: "text", textKey: "projects.mayaAngelou.galleryText" },
      {
        type: "grid",
        columns: 4,
        items: [
          { type: "image", src: `${CDN}/max_1200_webp/bebd20193438193.65eb7a1b953a1.png` } ,
          { type: "image", src: `${CDN}/max_3840_webp/1e7333193438193.65eb7a1b97bca.png` } ,
          { type: "image", src: `${CDN}/max_3840_webp/a05801193438193.65eb7a1b962c6.png` } ,
          { type: "image", src: `${CDN}/max_3840_webp/93a4ca193438193.65eb7a1b96fb6.png` } ,
        ],
      },
      { type: "image", src: `${CDN}/1400_webp/7991c3193438193.65ef2e481b158.png`, featured: true, full: true },
      { type: "image", src: `${CDN}/1400_webp/364831193438193.65ef1f7c963b6.png`, featured: true, full: true },
    ],
  },

  "orquestra-voadora": {
    modules: [
      { type: "image", src: `${CDN}/1400_webp/50f011227721279.68461b9055f59.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/881332227721279.68461b90574bd.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200_webp/2c9462227721279.6845fa7033154.png`, featured: true, full: true },
      { type: "image", src: `${CDN}/1400_webp/59d80b227721279.68461b905792c.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/c6b147227721279.68461b9058047.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/1c9412227721279.68471a0449b2a.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/6ebc4e227721279.68471a044a5c2.png`, featured: true },
      { type: "image", src: `${CDN}/1400_webp/2a9073227721279.68471a044aef3.png`, featured: true },
    ],
  },

  esmeralda: {
    tight: true,
    modules: [
      { type: "image", src: `${CDN}/fs_webp/63f57c106465293.5fb4283064bdb.png`, featured: true, full: true },
      { type: "image", src: `${CDN}/source/338f20106465293.5fad74770c9d0.gif`, featured: true, full: true },
    ],
  },

  "turma-da-cebola": {
    modules: [
      { type: "image", src: `${CDN}/1400_webp/49a8fa220910699.67cb13a781d7d.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200_webp/a34fe1220910699.67ce6597eb5bb.png`, featured: true },
      { type: "image", src: `${CDN}/disp/60cd4c220910699.67cb13a490dd4.gif`, featured: true },
      { type: "image", src: `${CDN}/max_1200_webp/6d3a84220910699.67cb13a490520.png`, featured: true },
      { type: "image", src: `${CDN}/max_3840_webp/97fefa220910699.67cb13a522880.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200_webp/a22cf2220910699.67cb13a522fae.png`, featured: true },
      { type: "image", src: `${CDN}/max_3840_webp/270aeb220910699.67cb13a5aefa9.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200_webp/99738f220910699.67cb13a5af6a8.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200_webp/76adf4220910699.67cb13a6382bc.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200_webp/fdb592220910699.67cb13a6377ed.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200_webp/df5cd4220910699.67cb13a637c16.png`, featured: true },
      { type: "image", src: `${CDN}/max_1200_webp/1c62a1220910699.67d9c78c6d813.png`, featured: true },
      { type: "image", src: `${CDN}/max_3840_webp/c35e17220910699.67cb13a6e3715.jpg`, featured: true },
      { type: "image", src: `${CDN}/max_3840_webp/a51be0220910699.67cb13a6e4107.jpg`, featured: true },
      { type: "image", src: `${CDN}/max_1200_webp/8e71d7220910699.67cb13a6e3bfb.png`, featured: true },
    ],
  },
};
