import { z } from 'zod';

const parsePrice = (price: string) => {
    const isLakh = price.includes("L");
    const isCrore = price.includes("Cr");

    if (isLakh) {
        return parseFloat(price.replace("L", "")) * 100000;
    }

    if (isCrore) {
        return parseFloat(price.replace("Cr", "")) * 10000000;
    }

    return NaN;
};

const priceField = z
    .string()
    .transform((value, ctx) => {
        const num = parsePrice(value);

        if (Number.isNaN(num)) {
            ctx.addIssue({
                code: 'custom',
                message: `Invalid price format: ${value}`,
            });
            return z.NEVER;
        }

        return num;
    });


export const csvRowSchema = z.object({
    project_name: z.string().min(1),
    builder_name: z.string().min(1),
    city: z.string().min(1),
    latitude: z.coerce.number(),
    longitude: z.coerce.number(),
    pricing_min: priceField,
    pricing_max: priceField,
    tower_name: z.string().min(1),
    unit_number: z.string().min(1),
    bhk: z.coerce.number(),
    size_sqft: z.coerce.number(),
    price: priceField,
    facing: z.string(),
    floor: z.coerce.number(),
    availability: z.string(),
});


export type CsvRow = z.infer<typeof csvRowSchema>;
