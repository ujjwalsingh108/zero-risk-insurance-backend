import { PrismaClient } from '@prisma/client';
import countries = require('world-countries');

type WorldCountry = {
  name: {
    common: string;
  };
  cca2?: string;
  independent?: boolean | null;
  unMember?: boolean;
  idd?: {
    root?: string;
    suffixes?: string[];
  };
  status?: string;
};

const prisma = new PrismaClient();
const countriesData = countries as unknown as WorldCountry[];

function isSovereignCountry(country: WorldCountry): boolean {
  return country.status === 'officially-assigned'
    && country.independent === true
    && country.unMember === true
    && country.name.common !== 'Vatican City';
}

function normalizeCallingCode(country: WorldCountry): string | null {
  const root = country.idd?.root;
  const suffixes = country.idd?.suffixes ?? [];

  if (!root || suffixes.length === 0) {
    return null;
  }

  if (root === '+1' || root === '+7') {
    return root;
  }

  return `${root}${suffixes[0]}`;
}

function buildCountryCodeRows() {
  const rows = countriesData
    .filter((country) => {
      return isSovereignCountry(country)
        && Boolean(normalizeCallingCode(country));
    })
    .map((country) => {
      const value = normalizeCallingCode(country);

      return {
        label: `${country.name.common} (${value})`,
        value: value as string,
      };
    })
    .sort((left, right) => left.label.localeCompare(right.label));

  return rows.filter((row, index) => {
    return rows.findIndex((candidate) => candidate.label === row.label) === index;
  });
}

async function main(): Promise<void> {
  const rows = buildCountryCodeRows();

  await prisma.countryCode.deleteMany();

  if (rows.length > 0) {
    await prisma.countryCode.createMany({
      data: rows,
    });
  }

  console.log(`Seeded ${rows.length} country code rows`);
}

main()
  .catch(async (error) => {
    console.error('Failed to seed country codes', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });