import type { FolderSheet } from '@/components/ui/frosted-folder-lookbook';

// Define type for a media item
interface MediaItem {
  name: string;
  keyword?: string;
  image?: string;
  video?: string;
}

// Define type for the media object
const media: Record<string, MediaItem> = {
  externalDefense: {
    name: 'external defense',
    keyword: 'GRADUATED',
    image: undefined,
    video:
      'https://res.cloudinary.com/dnw9fplsw/video/upload/v1731525023/birthday.joshuaedo.com/year/twenty-one/external-defense_i3rcp7.mp4',
  },
  internalDefense: {
    name: 'internal defense',
    image:
      'https://res.cloudinary.com/dnw9fplsw/image/upload/v1731525051/birthday.joshuaedo.com/year/twenty-one/internal-defense_lsc7cj.webp',
    video: undefined,
  },
  signOut: {
    name: 'bajohn and i',
    image:
      'https://res.cloudinary.com/dnw9fplsw/image/upload/v1731525048/birthday.joshuaedo.com/year/twenty-one/sign-out_h1giko.webp',
    video: undefined,
  },
  himymScene: {
    name: 'youre all alone ted',
    keyword: 'scene',
    image: undefined,
    video:
      'https://res.cloudinary.com/dnw9fplsw/video/upload/v1731525030/birthday.joshuaedo.com/year/twenty-one/youre-all-alone-ted_r3qgtp.mp4',
  },
  cve514: {
    name: 'uniuyo civil engineering 018 boys',
    image:
      'https://res.cloudinary.com/dnw9fplsw/image/upload/v1731525050/birthday.joshuaedo.com/year/twenty-one/cve514_yebpps.webp',
    video: undefined,
  },
  passport: {
    name: 'passport',
    image:
      'https://res.cloudinary.com/dnw9fplsw/image/upload/v1731525052/birthday.joshuaedo.com/year/twenty-one/passport_k4chnc.webp',
    video: undefined,
  },
};

// 2026 lookbook: one clip per month, January to November.
// Videos live on Cloudinary at .../video/upload/<folder>/<month>-0.mp4 (see scripts/README.md).
// The poster frame is the first frame of the same clip, which Cloudinary makes on request.
const CLOUD = 'https://res.cloudinary.com/dnw9fplsw/video/upload';
const FOLDER = 'birthday.joshuaedo.com/year/twenty-three';
const clip = (month: string) => ({
  video: `${CLOUD}/${FOLDER}/${month}-0.mp4`,
  image: `${CLOUD}/so_0,w_540,c_limit,q_auto/${FOLDER}/${month}-0.jpg`,
});

const lookbook: FolderSheet[] = [
  {
    ...clip('jan'),
    alt: 'January',
    code: '3.5',
    title: 'January',
    detail:
      'The year started pretty rough, so I went blonde and called it a reset.',
  },
  {
    ...clip('feb'),
    alt: 'February',
    code: '4.0',
    title: 'February',
    detail:
      'Two pairs of custom Birkenstocks showed up from a mystery buyer, and I still have no idea who.',
  },
  {
    ...clip('mar'),
    alt: 'March',
    code: '4.0',
    title: 'March',
    detail: 'My first beach day since I was a kid.',
  },
  {
    ...clip('apr'),
    alt: 'April',
    code: '3.0',
    title: 'April',
    detail: 'Started the month in a matcha ad.',
  },
  {
    ...clip('may'),
    alt: 'May',
    code: '3.5',
    title: 'May',
    detail: 'Realized I absolutely love sunway shows.',
  },
  {
    ...clip('jun'),
    alt: 'June',
    code: '3.0',
    title: 'June',
    detail: 'Learnt a lot about the whoosh effect.',
  },
  {
    ...clip('jul'),
    alt: 'July',
    code: '4.5',
    title: 'July',
    detail: 'The Erryfits pop-up was an absolute vibe.',
  },
  {
    ...clip('aug'),
    alt: 'August',
    code: '2.5',
    title: 'August',
    detail: 'Rode a speedboat for the first time.',
  },
  {
    ...clip('sep'),
    alt: 'September',
    code: '2.5',
    title: 'September',
    detail: 'Watched a live football match at a stadium for the first time.',
  },
  {
    ...clip('oct'),
    alt: 'October',
    code: '2.5',
    title: 'October',
    detail: 'Turning from a lifter who runs into a runner who lifts.',
  },
  {
    ...clip('nov'),
    alt: 'November',
    code: '4.0',
    title: 'November',
    detail:
      "Ran a sub 2:45 half marathon. Probably the hardest thing I've ever done",
  },
];

export { media, lookbook };
