export const bookingBodySchema = {
  type: 'object', additionalProperties: false, required: ['cabinIds'], properties: {
    cabinIds: { type: 'array',minItems: 0,maxItems: 4,uniqueItems: true,items: { type: 'string',pattern: '^[456][0-9]{3}$' } },
    journey: { type: 'object',additionalProperties: false,required: ['sailingId','search'],properties: {
      sailingId: { type: 'string',maxLength: 160 },
      search: { type: 'object',additionalProperties: false,required: ['departure','arrival','date','adults','children','babies','pets','vehicle','vehicleLength','vehicleHeight','wantsCabin','accessible'],properties: {
        departure: { enum: ['Toulon','Nice','Bastia','Ajaccio','L’Île-Rousse'] },arrival: { enum: ['Toulon','Nice','Bastia','Ajaccio','L’Île-Rousse'] },
        date: { type: 'string',pattern: '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' },
        adults: { type: 'integer',minimum: 1,maximum: 9 },children: { type: 'integer',minimum: 0,maximum: 8 },babies: { type: 'integer',minimum: 0,maximum: 8 },pets: { type: 'integer',minimum: 0,maximum: 4 },
        vehicle: { enum: ['none','car','motorcycle','van','bicycle'] },vehicleLength: { type: 'string',maxLength: 80 },vehicleHeight: { type: 'string',maxLength: 80 },
        wantsCabin: { type: 'boolean' },accessible: { type: 'boolean' },
      } },
    } },
  },
};
export const selectionBodySchema = { ...bookingBodySchema,required: ['cabinIds','journey','reservationId'],properties: {
  ...bookingBodySchema.properties,reservationId: { type: 'string',minLength: 1,maxLength: 80,pattern: '^[a-zA-Z0-9_-]+$' },
} };
