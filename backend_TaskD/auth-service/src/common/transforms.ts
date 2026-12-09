import { Transform } from 'class-transformer';

// Ces transformations ne touchent pas aux valeurs qui ne sont pas des chaînes.
export const TrimString = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

export const NormalizeEmail = () =>
  Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
