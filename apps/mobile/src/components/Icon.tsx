import React from 'react';
import { Platform, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SymbolView } from 'expo-symbols';

const icons = {
  arrow: ['arrow.right', 'arrow-forward'], back: ['chevron.left', 'chevron-back'],
  chevron: ['chevron.right', 'chevron-forward'], down: ['chevron.down', 'chevron-down'], up: ['chevron.up', 'chevron-up'],
  swap: ['arrow.up.arrow.down', 'swap-vertical'], calendar: ['calendar', 'calendar-outline'],
  people: ['person.2', 'people-outline'], person: ['person.crop.circle', 'person-circle-outline'],
  car: ['car.side', 'car-outline'], ferry: ['ferry', 'boat-outline'],
  bed: ['bed.double', 'bed-outline'], access: ['figure.roll', 'accessibility-outline'],
  close: ['xmark', 'close'], check: ['checkmark', 'checkmark'], plus: ['plus', 'add'], minus: ['minus', 'remove'],
  layers: ['square.3.layers.3d', 'layers-outline'], list: ['list.bullet', 'list-outline'],
  reset: ['arrow.counterclockwise', 'refresh-outline'], filter: ['slider.horizontal.3', 'options-outline'],
  window: ['sun.max', 'sunny-outline'], info: ['info.circle', 'information-circle-outline'],
  clock: ['clock', 'time-outline'], pin: ['mappin', 'location-outline'], shield: ['checkmark.shield', 'shield-checkmark-outline'],
  mail: ['envelope', 'mail-outline'], wallet: ['wallet.pass', 'wallet-outline'], lock: ['lock', 'lock-closed-outline'], ticket: ['ticket', 'ticket-outline'],
  pets: ['pawprint', 'paw-outline'], qr: ['qrcode.viewfinder', 'qr-code-outline'], home: ['house', 'home-outline'], key: ['key', 'key-outline'],
  food: ['fork.knife', 'restaurant-outline'], wifi: ['wifi', 'wifi-outline'], sun: ['sun.max', 'sunny-outline'], moon: ['moon.stars', 'moon-outline'], cloudMoon: ['cloud.moon', 'cloudy-night-outline'], cloudSun: ['cloud.sun', 'partly-sunny-outline'], cloud: ['cloud', 'cloudy-outline'], rain: ['cloud.rain', 'rainy-outline'], storm: ['cloud.bolt', 'thunderstorm-outline'], snow: ['snowflake', 'snow-outline'], water: ['drop', 'water-outline'], thermometer: ['thermometer', 'thermometer-outline'], wind: ['wind', 'flag-outline'], waves: ['water.waves', 'boat-outline'], lounge: ['cup.and.saucer', 'cafe-outline'],
  exit: ['rectangle.portrait.and.arrow.right', 'exit-outline'], compass: ['location.north', 'compass-outline'], play: ['play.fill', 'play'], pause: ['pause.fill', 'pause'],
} as const;
export type IconName = keyof typeof icons;
export function Icon({ name, size = 22, color = '#252B6A' }: { name: IconName; size?: number; color?: string }) {
  const [sf, android] = icons[name];
  return <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    {Platform.OS === 'ios' ? <SymbolView name={sf} tintColor={color} size={size} style={{ width: size, height: size }} /> : <Ionicons name={android} size={size} color={color} />}
  </View>;
}
