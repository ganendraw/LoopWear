import { auth } from "../src/lib/auth";
import { getEnvironment } from "../src/lib/env";
import { prisma } from "../src/lib/prisma";

const categories = [
  { name: "Dress", slug: "dress", image: "/placeholders/dress.svg" },
  { name: "Outerwear", slug: "outerwear", image: "/placeholders/outerwear.svg" },
  { name: "Formal", slug: "formal", image: "/placeholders/formal.svg" },
  { name: "Costume", slug: "costume", image: "/placeholders/costume.svg" },
  { name: "Traditional", slug: "traditional", image: "/placeholders/traditional.svg" },
  { name: "Set & Co-ord", slug: "set-coord", image: "/placeholders/set-coord.svg" },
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
  { name: "Loopwear Owner 01", email: "owner1@example.test", city: "Jakarta", roles: ["RENTER", "OWNER"] },
  { name: "Loopwear Owner 02", email: "owner2@example.test", city: "Bandung", roles: ["RENTER", "OWNER"] },
  { name: "Loopwear Owner 03", email: "owner3@example.test", city: "Yogyakarta", roles: ["RENTER", "OWNER"] },
  { name: "Loopwear Renter 01", email: "renter1@example.test", roles: ["RENTER"] },
  { name: "Loopwear Renter 02", email: "renter2@example.test", roles: ["RENTER"] },
  { name: "Loopwear Renter 03", email: "renter3@example.test", roles: ["RENTER"] },
];

async function ensureSeedUser(input: { name: string; email: string; password: string; roles: string[]; city?: string }) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { name: input.name, roles: input.roles, status: "ACTIVE", emailVerified: true, city: input.city },
    });
    return;
  }

  await auth.api.signUpEmail({ body: { name: input.name, email: input.email, password: input.password } });
  const created = await prisma.user.findUnique({ where: { email: input.email } });
  if (!created) throw new Error(`Better Auth did not create the seed account ${input.email}.`);
  await prisma.user.update({
    where: { id: created.id },
    data: { roles: input.roles, status: "ACTIVE", emailVerified: true, city: input.city },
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
        update: { name: category.name, image: category.image, active: true, order },
        create: { ...category, order },
      }),
    ),
  );
  const owners = await Promise.all(
    demoUsers.slice(0, 3).map((user) => prisma.user.findUniqueOrThrow({ where: { email: user.email } })),
  );

  await Promise.all(
    productNames.map(async (title, index) => {
      const category = savedCategories[Math.floor(index / 4)];
      const owner = owners[index % owners.length];
      if (!category || !owner) throw new Error("Seed product references are incomplete.");
      const slug = `sample-${String(index + 1).padStart(2, "0")}`;
      const item = await prisma.item.upsert({
        where: { slug },
        update: {
          title,
          categoryId: category.id,
          ownerId: owner.id,
          status: "PUBLISHED",
          placeholder: true,
          color: ["Navy", "Ivory", "Rose", "Forest"][index % 4] ?? "Multi",
          measurements: { chest: 92 + (index % 5) * 4, length: 108 + (index % 4) * 3 },
        },
        create: {
          title,
          slug,
          description: "Placeholder seed item. Ganti dengan detail dan foto asli sebelum digunakan di katalog.",
          size: ["S", "M", "L", "XL"][index % 4] ?? "M",
          condition: "Baik",
          pricePerDay: 75000 + index * 5000,
          deposit: 200000 + index * 10000,
          color: ["Navy", "Ivory", "Rose", "Forest"][index % 4] ?? "Multi",
          measurements: { chest: 92 + (index % 5) * 4, length: 108 + (index % 4) * 3 },
          categoryId: category.id,
          ownerId: owner.id,
          status: "PUBLISHED",
          placeholder: true,
        },
      });
      const views = ["ANGLE", "FRONT", "BACK"];
      await Promise.all(views.map((view, order) => prisma.itemImage.upsert({
        where: { itemId_view: { itemId: item.id, view } },
        update: { url: category.image ?? "/placeholders/dress.svg", order, placeholder: true },
        create: {
          itemId: item.id,
          url: category.image ?? "/placeholders/dress.svg",
          view,
          order,
          placeholder: true,
        },
      })));
      return item;
    }),
  );

  await prisma.contentSection.upsert({
    where: { id: "landing-hero-seed" },
    update: {
      data: {
        eyebrow: "Loopwear · Rental wardrobe",
        title: "Satu pakaian,\nbanyak cerita",
        description: "Sewa outfit pilihan dari lemari komunitas untuk momenmu berikutnya. Setelah dipakai, teruskan ceritanya.",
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
        title: "Satu pakaian,\nbanyak cerita",
        description: "Sewa outfit pilihan dari lemari komunitas untuk momenmu berikutnya. Setelah dipakai, teruskan ceritanya.",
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

  const faqEntries = [
    { question: "Bagaimana cara menyewa pakaian?", answer: "Pilih pakaian dan tanggal yang tersedia, ajukan permintaan, lalu bayar setelah pemilik menyetujui." },
    { question: "Kapan kontak pemilik ditampilkan?", answer: "Kontak kedua pihak ditampilkan setelah pembayaran terkonfirmasi." },
    { question: "Apa yang terjadi dengan deposit?", answer: "Deposit dicatat terpisah dari biaya sewa dan dikembalikan setelah pakaian selesai diperiksa." },
    { question: "Bisa menjadi penyewa dan pemilik?", answer: "Bisa. Satu akun Loopwear dapat menyewa sekaligus mendaftarkan pakaian." },
  ];
  await Promise.all(
    faqEntries.map((data, index) =>
      prisma.contentSection.upsert({
        where: { id: `landing-faq-${index + 1}` },
        update: { data },
        create: {
          id: `landing-faq-${index + 1}`,
          page: "/",
          type: "faq",
          order: index,
          data,
          visible: true,
          status: "PUBLISHED",
        },
      }),
    ),
  );

  await prisma.contentSection.upsert({
    where: { id: "landing-testimonial-example" },
    update: { data: { label: "Konten contoh", quote: "Pakaian favorit bisa punya lebih banyak cerita saat dipakai bersama komunitas.", author: "Contoh anggota Loopwear", placeholder: true } },
    create: {
      id: "landing-testimonial-example",
      page: "/",
      type: "testimonial",
      order: 0,
      data: { label: "Konten contoh", quote: "Pakaian favorit bisa punya lebih banyak cerita saat dipakai bersama komunitas.", author: "Contoh anggota Loopwear", placeholder: true },
      visible: true,
      status: "PUBLISHED",
    },
  });

  await prisma.contentSection.upsert({
    where: { id: "landing-owner-cta" },
    update: { data: { eyebrow: "Untuk pemilik lemari", title: "Beri pakaianmu putaran berikutnya.", description: "Daftarkan pakaian, tentukan harga, dan kelola tanggal sewanya.", action: "Mulai jadi pemilik" } },
    create: {
      id: "landing-owner-cta",
      page: "/",
      type: "owner-cta",
      order: 0,
      data: { eyebrow: "Untuk pemilik lemari", title: "Beri pakaianmu putaran berikutnya.", description: "Daftarkan pakaian, tentukan harga, dan kelola tanggal sewanya.", action: "Mulai jadi pemilik" },
      visible: true,
      status: "PUBLISHED",
    },
  });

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
