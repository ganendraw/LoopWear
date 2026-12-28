import { auth } from "../src/lib/auth";
import { getEnvironment } from "../src/lib/env";
import { prisma } from "../src/lib/prisma";

const categories = [
  { name: "Dress", slug: "dress" },
  { name: "Outerwear", slug: "outerwear" },
  { name: "Formal", slug: "formal" },
  { name: "Costume", slug: "costume" },
  { name: "Traditional", slug: "traditional" },
  { name: "Set & Co-ord", slug: "set-coord" },
];

const productNames = [
  "Satin Column Dress", "Soft Pleat Midi", "Evening Slip Dress", "Garden Wrap Dress",
  "Cropped Utility Jacket", "Wool Blend Coat", "Lightweight Trench", "Quilted Weekend Jacket",
  "Midnight Tuxedo", "Ivory Occasion Suit", "Classic Dinner Jacket", "Modern Tailored Set",
  "Moonlight Cosplay Set", "Retro Space Suit", "Storybook Cape", "Festival Costume Set",
  "Batik Ceremony Set", "Tenun Evening Wrap", "Kebaya Modern Set", "Songket Occasion Look",
  "Relaxed Linen Co-ord", "Colorblock Two-Piece", "Soft Tailored Set", "Weekend Knit Co-ord",
];

const demoUsers = [
  { name: "Loopwear Owner 01", email: "owner1@example.test", roles: ["RENTER", "OWNER"] },
  { name: "Loopwear Owner 02", email: "owner2@example.test", roles: ["RENTER", "OWNER"] },
  { name: "Loopwear Owner 03", email: "owner3@example.test", roles: ["RENTER", "OWNER"] },
  { name: "Loopwear Renter 01", email: "renter1@example.test", roles: ["RENTER"] },
  { name: "Loopwear Renter 02", email: "renter2@example.test", roles: ["RENTER"] },
  { name: "Loopwear Renter 03", email: "renter3@example.test", roles: ["RENTER"] },
];

async function ensureSeedUser(input: { name: string; email: string; password: string; roles: string[] }) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { name: input.name, roles: input.roles, status: "ACTIVE", emailVerified: true },
    });
    return;
  }

  await auth.api.signUpEmail({ body: { name: input.name, email: input.email, password: input.password } });
  const created = await prisma.user.findUnique({ where: { email: input.email } });
  if (!created) throw new Error(`Better Auth did not create the seed account ${input.email}.`);
  await prisma.user.update({
    where: { id: created.id },
    data: { roles: input.roles, status: "ACTIVE", emailVerified: true },
  });
}

async function seed() {
  process.env.LOOPWEAR_SEED_MODE = "true";
  const env = getEnvironment();
  if (!env.SEED_ADMIN_EMAIL || !env.SEED_ADMIN_PASSWORD || !env.SEED_DEMO_PASSWORD) {
    throw new Error("Set SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, and SEED_DEMO_PASSWORD before running db:seed.");
  }

  await ensureSeedUser({
    name: "Loopwear Administrator",
    email: env.SEED_ADMIN_EMAIL,
    password: env.SEED_ADMIN_PASSWORD,
    roles: ["ADMIN"],
  });
  for (const user of demoUsers) {
    await ensureSeedUser({ ...user, password: env.SEED_DEMO_PASSWORD });
  }

  const savedCategories = await Promise.all(
    categories.map((category, order) =>
      prisma.category.upsert({
        where: { slug: category.slug },
        update: { name: category.name, active: true, order },
        create: { ...category, order },
      }),
    ),
  );
  const owners = await Promise.all(
    demoUsers.slice(0, 3).map((user) => prisma.user.findUniqueOrThrow({ where: { email: user.email } })),
  );

  await Promise.all(
    productNames.map((title, index) => {
      const category = savedCategories[Math.floor(index / 4)];
      const owner = owners[index % owners.length];
      if (!category || !owner) throw new Error("Seed product references are incomplete.");
      const slug = `sample-${String(index + 1).padStart(2, "0")}`;
      return prisma.item.upsert({
        where: { slug },
        update: {
          title,
          categoryId: category.id,
          ownerId: owner.id,
          status: "PUBLISHED",
          placeholder: true,
        },
        create: {
          title,
          slug,
          description: "Placeholder seed item. Ganti dengan detail dan foto asli sebelum digunakan di katalog.",
          size: ["S", "M", "L", "XL"][index % 4] ?? "M",
          condition: "Baik",
          pricePerDay: 75000 + index * 5000,
          deposit: 200000 + index * 10000,
          categoryId: category.id,
          ownerId: owner.id,
          status: "PUBLISHED",
          placeholder: true,
        },
      });
    }),
  );

  await prisma.contentSection.upsert({
    where: { id: "landing-hero-seed" },
    update: {
      data: {
        eyebrow: "Loopwear · Rental wardrobe",
        title: "Wear it. Pass it on.",
        description: "Temukan pakaian untuk momen berikutnya, atau bagikan potongan favorit dari lemari Anda.",
        image: null,
        placeholder: true,
      },
    },
    create: {
      id: "landing-hero-seed",
      page: "/",
      type: "hero",
      order: 0,
      data: {
        eyebrow: "Loopwear · Rental wardrobe",
        title: "Wear it. Pass it on.",
        description: "Temukan pakaian untuk momen berikutnya, atau bagikan potongan favorit dari lemari Anda.",
        image: null,
        placeholder: true,
      },
      visible: true,
      status: "PUBLISHED",
    },
  });

  const howItWorksSteps = [
    "Temukan pakaian untuk tanggal dan momen Anda.",
    "Ajukan tanggal sewa dan tunggu konfirmasi pemilik.",
    "Bayar sewa, deposit, dan ongkir yang disepakati.",
    "Dokumentasikan kondisi saat pakaian diserahterimakan.",
    "Kenakan, lalu kembalikan pakaian sesuai jadwal.",
    "Pemilik mengonfirmasi kondisi dan transaksi diselesaikan.",
  ];
  await Promise.all(
    howItWorksSteps.map((description, index) =>
      prisma.contentSection.upsert({
        where: { id: `landing-how-${index + 1}` },
        update: { data: { number: index + 1, description } },
        create: {
          id: `landing-how-${index + 1}`,
          page: "/",
          type: "how-it-works-step",
          order: index + 1,
          data: { number: index + 1, description },
          visible: true,
          status: "PUBLISHED",
        },
      }),
    ),
  );

  await prisma.themeSetting.upsert({
    where: { id: "default" },
    update: {
      tokens: {
        accent: "#4579F5", ink: "#27252C", paper: "#F3F1EB", line: "#D8D4CA",
        displayFont: "Space Grotesk", bodyFont: "Manrope",
      },
    },
    create: {
      id: "default",
      tokens: {
        accent: "#4579F5", ink: "#27252C", paper: "#F3F1EB", line: "#D8D4CA",
        displayFont: "Space Grotesk", bodyFont: "Manrope",
      },
    },
  });

  await prisma.appSetting.upsert({
    where: { key: "marketplace-defaults" },
    update: { value: { commissionRate: 15, lateFeeMultiplier: 1, cleaningGapDays: 1, minimumRentalDays: 1 } },
    create: {
      key: "marketplace-defaults",
      value: { commissionRate: 15, lateFeeMultiplier: 1, cleaningGapDays: 1, minimumRentalDays: 1 },
    },
  });
}

seed()
  .then(async () => prisma.$disconnect())
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exitCode = 1;
  });
