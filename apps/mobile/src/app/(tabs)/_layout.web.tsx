import React from 'react';
import { Slot, usePathname } from 'expo-router';
import { SiteHeader } from '../../components/SiteHeader';

export default function WebNavigation() {
  const path = usePathname();
  return <div className="cf-page-scroll">
    <SiteHeader current={path === '/'} />
    <Slot />
  </div>;
}
