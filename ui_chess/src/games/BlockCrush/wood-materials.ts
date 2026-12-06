const root='/blockcrush/materials-v2/';
// Theme only: numeric colors in existing saves keep their IDs.
export const WOOD_MATERIALS=[
  {name:'walnut',face:'#7b350e',edge:'#361706',tint:.16},
  {name:'vermilion',face:'#ed520c',edge:'#8b2905',tint:.22},
  {name:'blue',face:'#087fbd',edge:'#034363',tint:.2},
  {name:'purple',face:'#ac79b0',edge:'#573050',tint:.3},
  {name:'olive',face:'#84943a',edge:'#39490c',tint:.2},
  {name:'orange',face:'#f48709',edge:'#9d4300',tint:.18},
  {name:'gold',face:'#f9c540',edge:'#ac6a09',tint:.16},
] as const;
export const woodTexture=(name:string)=>`${root}${name}.webp`;
