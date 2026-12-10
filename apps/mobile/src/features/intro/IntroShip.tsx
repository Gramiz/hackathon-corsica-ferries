import React from 'react';
import Svg, { Rect, Path, Image as SvgImage, Text as SvgText } from 'react-native-svg';

// Artwork reused from the web welcome animation, with bundled native assets.
const navy = '#1F2A6B'; const yellow = '#FFCB05'; const white = '#F4F7FB'; const shade = '#D7DEE7';
const glass = '#2E3B66'; const orange = '#EE5A2F';
export function IntroShip() {
  const windows = (x0: number, x1: number, y: number, step: number, w: number, h: number) =>
    Array.from({ length: Math.floor((x1 - x0) / step) }, (_, i) => <Rect key={`${y}-${i}`} x={x0 + i * step} y={y} width={w} height={h} rx={.6} fill={glass} />);
  return <Svg width="100%" height="100%" viewBox="0 -12 420 144" accessible={false}>
    {/* Coque jaune et filet bleu marine à la flottaison */}
    <Path d="M 10 58 L 352 58 Q 404 60 414 64 L 394 104 L 22 104 L 10 94 Z" fill={yellow} />
    <Path d="M 20 100 L 396 100 L 394 104 L 22 104 Z" fill={navy} />
    {/* Hublots de la coque sous le pont */}
    {windows(30, 350, 62, 9, 2.6, 2.2)}
    {/* Pavois blanc de l'avant et rebord de pont */}
    <Path d="M 300 50 L 352 50 Q 398 52 414 64 L 352 62 L 300 62 Z" fill={white} />
    <Rect x={10} y={56} width={344} height={4} fill={shade} />
    {/* Ponts 7 et 8 : superstructure blanche et deux bandeaux vitrés bleu marine */}
    <Path d="M 18 34 L 318 34 Q 330 34 334 40 L 340 56 L 18 56 Z" fill={white} />
    <Rect x={18} y={38} width={316} height={4.4} fill={navy} />
    <Rect x={18} y={47} width={320} height={4.4} fill={navy} />
    {/* Ponts 9 et 10 et passerelle (vitrage incliné vers l'avant) */}
    <Path d="M 40 20 L 300 20 L 314 34 L 40 34 Z" fill={white} />
    {windows(46, 296, 25, 6, 3.6, 3)}
    <Path d="M 120 10 L 286 10 L 298 20 L 120 20 Z" fill={white} />
    <Path d="M 250 12 L 286 12 L 294 19 L 250 19 Z" fill={glass} />
    <Rect x={40} y={33} width={272} height={1.4} fill={shade} />
    {/* Canots de sauvetage orange sous le pont 9 */}
    {[78, 104, 214, 240].map(x => <Rect key={x} x={x} y={29} width={20} height={6} rx={3} fill={orange} stroke="#B9431F" strokeWidth={.6} />)}
    {/* Mât et cheminée au tiers arrière : bleu marine, bande jaune à la tête de Maure */}
    <Rect x={270} y={0} width={1.6} height={10} fill={navy} />
    <Path d="M 139 -8 L 171 -8 L 175 20 L 135 20 Z" fill={navy} />
    <Path d="M 138 -1 L 172 -1 L 173.4 11 L 136.6 11 Z" fill={yellow} />
    <SvgImage href={require('../../../public/images/tete-de-maure.png')} x={150} y={-.4} width={10.4} height={11.6} preserveAspectRatio="xMidYMid meet" />
    <Path d="M 139 -10 L 171 -10 L 171 -7 L 139 -7 Z" fill="#15171D" />
    {/* Le vrai logo peint sur la coque, et le nom du navire à l'avant */}
    <SvgImage href={require('../../../public/images/logo-coque.png')} x={52} y={70} width={276} height={30.4} preserveAspectRatio="xMidYMid meet" />
    <SvgText x={392} y={72} textAnchor="end" fontSize={5.5} fontWeight="800" fill={navy}>MEGA SERENA</SvgText>
  </Svg>;
}
