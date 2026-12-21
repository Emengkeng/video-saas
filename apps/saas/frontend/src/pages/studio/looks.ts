export const skin = {
  porcelain: '#f4c6ad',
  sand: '#e7ad83',
  golden: '#cd9062',
  bronze: '#a86646',
  umber: '#80452e',
  'deep brown': '#573229',
};
export const colors = {
  black: '#231d28',
  chestnut: '#57342b',
  honey: '#c89252',
  silver: '#c5c5d3',
  auburn: '#8a3d30',
};
export const clothes = {
  indigo: '#6258ad',
  teal: '#168687',
  rose: '#b65465',
  amber: '#cf8237',
  sage: '#63805d',
  slate: '#465474',
  plum: '#874778',
  sky: '#4687af',
};
export const styles = [
  'cropped',
  'curls',
  'bob',
  'bun',
  'waves',
  'coils',
  'shaved',
  'fringe',
] as const;
export const ages = ['child', 'teen', 'adult', 'senior'] as const;
export type Look = {
  skin: keyof typeof skin;
  color: keyof typeof colors;
  outfit: keyof typeof clothes;
  age: (typeof ages)[number];
  hair: (typeof styles)[number];
  glasses: boolean;
};
const keys = <T extends object>(v: T) => Object.keys(v) as (keyof T)[];
export const options = {
  age: ages,
  skin: keys(skin),
  hair: styles,
  color: keys(colors),
  outfit: keys(clothes),
};
export const portraits: Look[] = Array.from({ length: 64 }, (_, i) => {
  const page = Math.floor(i / 8);
  return {
    skin: options.skin[(i * 5 + page) % 6],
    age: ages[((i % 8) + page) % 4],
    hair: styles[i % 8],
    glasses: (i + page) % 5 === 1,
    color: options.color[(i * 3 + 2 * page) % 5],
    outfit: options.outfit[(i + 3 * page) % 8],
  };
});
export const roleNames = {
  main: 'Main character',
  supporting: 'Supporting',
  recurring: 'Recurring',
  extra: 'Background',
  crowd: 'Group or crowd',
};
