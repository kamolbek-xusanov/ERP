export default async function teardown() {
  await globalThis.__EDUVIA_PG__?.stop();
}
