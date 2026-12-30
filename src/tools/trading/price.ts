import { object, type output as SchemaOutput, string } from 'zod';

export const priceSchema = object({
  amount: string().min(1).describe('The price, such as 19.99.'),
  currency: string().min(1).describe('The currency code, such as USD.'),
});

type Price = SchemaOutput<typeof priceSchema>;

/** A price the way the Trading XML writes it, with the currency as an attribute. */
export function createPriceElement(price: Price | undefined) {
  if (price == null) {
    return;
  }

  return { '#text': price.amount, '@_currencyID': price.currency };
}
