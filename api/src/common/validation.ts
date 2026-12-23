import { Transform } from 'class-transformer';
import { ValidateIf } from 'class-validator';
// Omissão é permitida; null deve passar pela validação de tipo.
export const OptionalField = () => ValidateIf((_, value) => value !== undefined);
export const Trim = () => Transform(({ value }) => typeof value === 'string' ? value.trim() : value);
export const MONEY_PATTERN = /^\d{1,12}(\.\d{1,2})?$/;
export const MAX_QUANTITY = 1_000_000;
