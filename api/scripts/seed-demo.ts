if (process.env.ALLOW_DEMO_SEED !== 'true') {
  console.error(
    'Refusing to run demo seed: set ALLOW_DEMO_SEED=true to opt in. This script only runs from api/scripts/seed-demo.ts.',
  );
  process.exit(1);
}

import('../prisma/seed.ts')
  .then(() => {
    console.log('Demo seed complete');
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
