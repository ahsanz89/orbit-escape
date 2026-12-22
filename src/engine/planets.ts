/** The 24 planets of the garden galaxy. Looks only: difficulty depends on how far into a trip you are. */
export type Flower = 'daisy' | 'tulip' | 'bell' | 'lotus' | 'sun' | 'puff' | 'toadstool' | 'star';
export interface Planet {
  id: string; name: string; plant: string; flower: Flower;
  petal: string; heart: string; leaf: string;
  /** Bare soil and the green it turns into. */
  soil: string; soilDark: string; lush: string; lushDark: string;
}
const p = (id: string, name: string, plant: string, flower: Flower, petal: string, heart: string, leaf: string, soil: string, soilDark: string, lush: string, lushDark: string): Planet =>
  ({ id, name, plant, flower, petal, heart, leaf, soil, soilDark, lush, lushDark });

export const PLANETS: Planet[] = [
  p('pip', 'Pip', 'moon daisies', 'daisy', '#FFF3DC', '#FFC94D', '#5FE3A1', '#8A6FA8', '#6A5190', '#3FBF87', '#1F8F6E'),
  p('tansy', 'Tansy', 'ember tulips', 'tulip', '#FF8A6B', '#FFD27A', '#86E37A', '#9C6B8E', '#784F78', '#5DB865', '#358A55'),
  p('hush', 'Hush', 'sleepy bells', 'bell', '#A9B8FF', '#FFF3DC', '#5AD6B4', '#7C74AE', '#5C5592', '#3AAE9B', '#1E7F80'),
  p('marigold', 'Mari', 'noon suns', 'sun', '#FFC53D', '#A8562B', '#A5DD5B', '#A07A7C', '#7B5A68', '#86B84A', '#5A8C3D'),
  p('lull', 'Lull', 'glow lotus', 'lotus', '#FF9CCB', '#FFE68A', '#4FDCC0', '#7D6AAE', '#5B4A90', '#2FB3A6', '#18808A'),
  p('button', 'Button', 'dot toadstools', 'toadstool', '#FF6F7D', '#FFF3DC', '#79DB86', '#8C7399', '#6B567E', '#4CAE6C', '#2C7F58'),
  p('wisp', 'Wisp', 'wish puffs', 'puff', '#E9F4FF', '#8BE0FF', '#7FE0B8', '#7680A8', '#58618C', '#52B79B', '#2F8881'),
  p('nib', 'Nib', 'star lilies', 'star', '#D49BFF', '#FFE27A', '#62DFA0', '#866BA0', '#644D82', '#3DB283', '#218264'),
  p('juniper', 'June', 'blue daisies', 'daisy', '#8FD2FF', '#FFE27A', '#74E08E', '#8C77A4', '#6B5887', '#49B673', '#2A8660'),
  p('coral', 'Coral', 'shell tulips', 'tulip', '#FFB3C7', '#FF7A9A', '#5EDDB4', '#A3748F', '#7E5575', '#3FB291', '#227F74'),
  p('dusk', 'Dusk', 'plum bells', 'bell', '#D58BE8', '#FFD27A', '#8ADA7B', '#75689F', '#554A80', '#5BA95E', '#397A4D'),
  p('honey', 'Honey', 'amber suns', 'sun', '#FF9F45', '#7A3B2E', '#C2DD62', '#A98272', '#83605E', '#97B34B', '#67863C'),
  p('mist', 'Mist', 'pearl lotus', 'lotus', '#F3EDFF', '#FFB3C7', '#66D9D2', '#7A7DA6', '#5A5D88', '#3FAFB0', '#257B8B'),
  p('truffle', 'Truffle', 'gold toadstools', 'toadstool', '#FFC46B', '#FFF7E2', '#8FD97C', '#8B6F78', '#69525F', '#66A85B', '#437C4B'),
  p('breeze', 'Breeze', 'rose puffs', 'puff', '#FFC1D8', '#FF7FB0', '#6FE0A8', '#8A7BAE', '#685A8D', '#46B688', '#288669'),
  p('spark', 'Spark', 'comet lilies', 'star', '#FFD95A', '#FF7F50', '#5CDCAE', '#836C98', '#61507A', '#36AC8B', '#1D7C6D'),
  p('clover', 'Clover', 'mint daisies', 'daisy', '#B5F5CF', '#FFB648', '#4FD08A', '#90789E', '#6E5980', '#3AA96F', '#1F7A57'),
  p('velvet', 'Velvet', 'wine tulips', 'tulip', '#E05A8A', '#FFC0D6', '#7BD98F', '#836390', '#614772', '#4BA86E', '#2D7A57'),
  p('chime', 'Chime', 'silver bells', 'bell', '#DDF1FF', '#7FB7FF', '#6ADBC4', '#7278A2', '#525882', '#3DAFA3', '#237D82'),
  p('ember', 'Ember', 'fire suns', 'sun', '#FF6F4E', '#5C2A3A', '#B4DC66', '#9A6C78', '#754E60', '#84B04F', '#58833F'),
  p('pond', 'Pond', 'sky lotus', 'lotus', '#8EDCFF', '#FFF0A8', '#5FD6A8', '#6F78A8', '#4F5888', '#35AA95', '#1C7879'),
  p('mochi', 'Mochi', 'berry toadstools', 'toadstool', '#B58BFF', '#FFF3DC', '#7ED9A0', '#8F7AA0', '#6D5A80', '#4AAE80', '#2C7F64'),
  p('feather', 'Feather', 'sun puffs', 'puff', '#FFEBA6', '#FFB648', '#92DB84', '#97809C', '#735F7C', '#67B069', '#428155'),
  p('aurora', 'Aurora', 'rainbow lilies', 'star', '#7CF2D0', '#FF8FD0', '#7BE39A', '#7A6CB0', '#594C90', '#3CB495', '#207F7A'),
];
/** Where each planet sits on the galaxy map, packed like seeds in a sunflower. Shares of the map's half-width. */
export const GALAXY = PLANETS.map((_, i) => {
  const turn = i * 2.39996 - 1.2;
  const r = Math.sqrt((i + 0.5) / PLANETS.length) * 0.88;
  return { x: Math.cos(turn) * r, y: Math.sin(turn) * r };
});
