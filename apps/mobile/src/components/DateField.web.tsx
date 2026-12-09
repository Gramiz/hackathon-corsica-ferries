import React from 'react';
import type DateTimePicker from '@react-native-community/datetimepicker';
import { localDate } from '@corsica/shared';
import { useColors } from '../theme';

export default function DateField(props: React.ComponentProps<typeof DateTimePicker>) {
  const c=useColors();
  return <input type="date" aria-label="Date du départ" value={localDate(props.value)} min={props.minimumDate ? localDate(props.minimumDate) : undefined} onChange={event => {
    if (!event.target.value) return;
    const date=new Date(`${event.target.value}T12:00:00`);
    props.onChange?.({ type: 'set',nativeEvent: { timestamp: date.getTime(),utcOffset: -date.getTimezoneOffset() } },date);
  }} style={{ minHeight: 52,width: '100%',border: `1px solid ${c.line}`,borderRadius: 12,padding: 14,fontSize: 17,fontFamily: 'inherit',background: c.surface,color: c.ink,colorScheme: 'dark' }} />;
}
