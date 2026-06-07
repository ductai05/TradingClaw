import { createVitest } from 'vitest/node'

async function main() {
  const vitest = await createVitest('test', {
    watch: false,
    run: true,
  })
  try {
    await vitest.start(['src/features/dashboard/dashboard-summary.test.ts'])
  } catch (err) {
    console.error("CAUGHT ERROR:", err)
    if (err.stack) {
      console.error(err.stack)
    }
  }
}
main()
