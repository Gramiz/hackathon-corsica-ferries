import React, { useEffect } from 'react';
import { Linking } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Action, Body } from './ui';

/** Caméra qui lit les QR codes, avec la demande d'autorisation. La saisie du code reste à côté. */
export function QrCamera({ onRead, onError, autoRequest = false }: { onRead: (raw: string) => void; onError: () => void; autoRequest?: boolean }) {
  const [permission, requestPermission] = useCameraPermissions();
  useEffect(() => {
    if (autoRequest && permission && !permission.granted && permission.canAskAgain) void requestPermission();
  }, [autoRequest, permission?.granted]);
  if (permission?.granted) return <CameraView style={{ height: 280, borderRadius: 16, overflow: 'hidden' }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={event => onRead(event.data)} onMountError={onError} />;
  const blocked = permission?.canAskAgain === false;
  return <>
    <Body muted>La caméra est utilisée uniquement pour lire le QR code. Vous pouvez aussi saisir le code.</Body>
    <Action title={blocked ? 'Ouvrir les réglages de la caméra' : 'Autoriser la caméra'} onPress={() => { void (blocked ? Linking.openSettings() : requestPermission()); }} />
  </>;
}
